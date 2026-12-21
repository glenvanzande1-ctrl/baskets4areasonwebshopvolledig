import { test } from "node:test";
import assert from "node:assert/strict";
import { makeReader, isScannedBarcode } from "../lib/barcode-reader";
import { BinaryBitmap, HybridBinarizer, RGBLuminanceSource, BarcodeFormat } from "@zxing/library";

// Render independent black/white module patterns at 4px/module with quiet zones.
function bitmap(bits: string) {
  const pattern="0".repeat(12)+bits+"0".repeat(12), width=pattern.length*4, height=100;
  const pixels=new Uint8ClampedArray(width*height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)pixels[y*width+x]=pattern[Math.floor(x/4)]==="1"?0:255;
  return new BinaryBitmap(new HybridBinarizer(new RGBLuminanceSource(pixels,width,height)));
}
test("reads six digit Code128C barcode, retaining leading zeros",async()=>{
  // Start C, pairs 00 12 34, checksum (105+0+24+102)%103=25, stop.
  const patterns=["211232","212222","112232","131123","321122","2331112"];
  const bits=patterns.map(p=>[...p].map((n,i)=>(i%2?"0":"1").repeat(Number(n))).join("")).join("");
  const reader=await makeReader();
  const result=reader.decodeBitmap(bitmap(bits));
  assert.equal(result.getText(),"001234");
  assert.equal(result.getBarcodeFormat(),BarcodeFormat.CODE_128);
});
test("reads a valid EAN-13 retail barcode",async()=>{
  const number="4006381333931";
  const l=["0001101","0011001","0010011","0111101","0100011","0110001","0101111","0111011","0110111","0001011"];
  const flip=(s:string)=>s.replace(/[01]/g,d=>d==="0"?"1":"0");
  const parity="LGLLGG";
  const left=[...number.slice(1,7)].map((d,i)=>parity[i]==="L"?l[Number(d)]:[...flip(l[Number(d)])].reverse().join("")).join("");
  const right=[...number.slice(7)].map(d=>flip(l[Number(d)])).join("");
  const reader=await makeReader();
  const parsed=reader.decodeBitmap(bitmap("101"+left+"01010"+right+"101"));
  assert.equal(parsed.getText(),number);
  assert.equal(parsed.getBarcodeFormat(),BarcodeFormat.EAN_13);
});
test("rejects empty, long and control-character scans without coercing valid text",()=>{
  assert.equal(isScannedBarcode("001234"),true);
  assert.equal(isScannedBarcode("SKU-ABC"),true);
  assert.equal(isScannedBarcode(""),false);
  assert.equal(isScannedBarcode("  "),false);
  assert.equal(isScannedBarcode("123\n"),false);
  assert.equal(isScannedBarcode("1".repeat(129)),false);
});
