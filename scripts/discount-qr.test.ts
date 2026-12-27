import test from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import {BinaryBitmap,HybridBinarizer,RGBLuminanceSource,BarcodeFormat} from "@zxing/library";
import {newsletterPromoMail} from "../lib/email-templates";
import {discountQrPng} from "../lib/discount-qr";
import {discountQrPayload,scannedDiscountCode,DISCOUNT_TEST_QR} from "../lib/discount-qr-format";
import {makeReader,scannedLoyaltyCode} from "../lib/barcode-reader";
const code="NIEUWS-0123456789ABCDEF01234567";
async function decode(png:Buffer){
 const {data,info}=await sharp(png).greyscale().raw().toBuffer({resolveWithObject:true});
 const source=new RGBLuminanceSource(new Uint8ClampedArray(data),info.width,info.height);
 const result=(await makeReader("discount")).decodeBitmap(new BinaryBitmap(new HybridBinarizer(source)));
 assert.equal(result.getBarcodeFormat(),BarcodeFormat.QR_CODE);
 return result.getText();
}
test("actual email attachment decodes to the exact coupon, with readable fallback and CID",async()=>{
 const m=await newsletterPromoMail(code,"https://example.test/unsubscribe");
 assert.match(m.html,/cid:discount-qr/);assert.ok(m.html.includes(code));
 const a=m.attachments![0];assert.equal(a.content_id,"discount-qr");assert.equal(a.filename,"Kortingsbon-QR.png");
 const raw=await decode(Buffer.from(a.content,"base64"));
 assert.equal(scannedDiscountCode(raw),code);assert.equal(scannedLoyaltyCode(raw),null);
});
test("manual coupons including punctuation and leading zeros generate readable QR codes",async()=>{
 for(const manual of ["001234","KERST 10%","ÉÉN-KEER"]){
  const raw=await decode(await discountQrPng(manual));assert.equal(scannedDiscountCode(raw),manual);
 }
});
test("test QR and unrelated scans never become live coupons",async()=>{
 const mail=await newsletterPromoMail("TEST-NIET-GELDIG",null,true);
 const raw=await decode(Buffer.from(mail.attachments![0].content,"base64"));
 assert.equal(raw,DISCOUNT_TEST_QR);assert.equal(scannedDiscountCode(raw),null);
 for(const wrong of ["100001","B4L-00112233AABBCCDD","B4A-GC-TEST","https://example.test","B4A-DISCOUNT:%ZZ",discountQrPayload(code)+"\n","NIEUWS-123"])assert.equal(scannedDiscountCode(wrong),null);
 assert.equal(scannedDiscountCode(code.toLowerCase()),code);
});
test("varied newsletter QR patterns stay readable by the POS decoder",async()=>{
 for(let i=0;i<12;i++){
  const coupon="NIEUWS-"+i.toString(16).padStart(24,"A").toUpperCase();
  assert.equal(scannedDiscountCode(await decode(await discountQrPng(coupon))),coupon);
 }
});
