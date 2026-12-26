import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import sharp from "sharp";
import {whitenLegacyPadding} from "../lib/product-photo-padding";

async function fixture(vertical:boolean,background:string){
  return sharp({create:{width:vertical?900:1400,height:vertical?1400:900,channels:3,background:"#ab342b"}})
    .resize(1400,1400,{fit:"contain",background}).webp({quality:88}).toBuffer();
}
for(const vertical of [false,true]){
  test("whitens only the old symmetrical "+(vertical?"side":"top/bottom")+" padding",async()=>{
    const old=await fixture(vertical,"#f6f3ee");
    const repaired=await whitenLegacyPadding(old);
    assert.ok(repaired);
    const a=await sharp(old).raw().toBuffer();
    const b=await sharp(repaired!).raw().toBuffer();
    assert.deepEqual([...b.subarray(0,3)],[255,255,255]);
    assert.deepEqual([...b.subarray(b.length-3)],[255,255,255]);
    const center=(700*1400+700)*3;
    assert.deepEqual(b.subarray(center,center+3),a.subarray(center,center+3));
    assert.equal(await whitenLegacyPadding(repaired!),null);
  });
}
test("does not touch white, non-matte or entirely beige photos",async()=>{
  for(const background of ["#ffffff","#d4b68b"]) assert.equal(await whitenLegacyPadding(await fixture(false,background)),null);
  const all=await sharp({create:{width:1400,height:1400,channels:3,background:"#f6f3ee"}}).webp().toBuffer();
  assert.equal(await whitenLegacyPadding(all),null);
});
test("all three upload paths now use white",()=>{
  for(const file of ["components/ProductForm.tsx","components/ProductImageManager.tsx"]){
    const text=readFileSync(file,"utf8");
    assert.doesNotMatch(text,/#f6f3ee/i);
    assert.equal((text.match(/fillStyle = "#ffffff"/g)||[]).length,2);
  }
  const route=readFileSync("app/api/admin/products/[id]/images/route.ts","utf8");
  assert.match(route,/background: \{ r: 255, g: 255, b: 255, alpha: 1 \}/);
});
