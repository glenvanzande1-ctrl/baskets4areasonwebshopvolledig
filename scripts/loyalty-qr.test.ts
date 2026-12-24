import test from "node:test";
import assert from "node:assert/strict";
import {loyaltyQr} from "../lib/loyalty-qr";
import {makeReader,scannedLoyaltyCode} from "../lib/barcode-reader";
import {BinaryBitmap,HybridBinarizer,RGBLuminanceSource,BarcodeFormat} from "@zxing/library";
const examples=["B4L-00112233AABBCCDD","B4L-0000000000000000","B4L-FFFFFFFFFFFFFFFF"];
test("the QR drawing decodes exactly to the existing B4L value, with four-module quiet zone",async()=>{
 const reader=await makeReader("loyalty");
 for(const code of examples){
  const qr=loyaltyQr(code),scale=6,w=qr.size*scale,pixels=new Uint8ClampedArray(w*w).fill(255);
  const runs=[...qr.path.matchAll(/M(\d+) (\d+)h(\d+)v1h-(\d+)z/g)];
  assert.ok(runs.length>0);
  assert.equal(runs.map(r=>r[0]).join(""),qr.path);
  for(const [,sx,sy,sw,rev] of runs){
   const x=Number(sx),y=Number(sy),span=Number(sw);
   assert.equal(sw,rev);assert.ok(x>=4&&y>=4&&x+span<=qr.size-4&&y<qr.size-4);
   for(let py=y*scale;py<(y+1)*scale;py++)pixels.fill(0,py*w+x*scale,py*w+(x+span)*scale);
  }
  const image=new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(pixels,w,w)));
  const decoded=reader.decodeBitmap(image);assert.equal(decoded.getBarcodeFormat(),BarcodeFormat.QR_CODE);
  assert.equal(scannedLoyaltyCode(decoded.getText()),code);
  assert.throws(()=>reader.decodeBitmap(new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(new Uint8ClampedArray(w*w).fill(255),w,w)))));
 }
});
test("no private card URLs or arbitrary strings are rendered as loyalty QR",()=>{
 for(const bad of ["https://example.test/klantenkaart/private","B4L-INVALID","100001"])assert.throws(()=>loyaltyQr(bad));
});
