import test from "node:test";
import assert from "node:assert/strict";
import {parseProductSearch,productSearchHref,weightSearch,matchingProductVariants} from "../lib/admin-product-search";
import {readFileSync} from "node:fs";

test("searches product, slug, category and variant fields",()=>{
 const f=parseProductSearch({q:" Ballotin "});
 assert.equal(f.q,"Ballotin");
 const condition=(f.where.AND as any[])[0].OR;
 assert.deepEqual(condition[0],{name:{contains:"Ballotin",mode:"insensitive"}});
 assert.deepEqual(condition[1],{slug:{contains:"Ballotin",mode:"insensitive"}});
 assert.deepEqual(condition[2],{category:{is:{name:{contains:"Ballotin",mode:"insensitive"}}}});
 const variants=condition[3].variants.some.OR;
 for(const k of ["sku","barcode","color","size"])assert.ok(variants.some((v:any)=>v[k]?.contains==="Ballotin"));
});
test("weight units, barcode and multiple words are supported",()=>{
 const f=parseProductSearch({q:"Ballotin 935 g"});
 assert.equal((f.where.AND as any[]).length,2);
 assert.ok((f.where.AND as any[])[1].OR[3].variants.some.OR.some((v:any)=>v.weightGrams===935));
 assert.equal(weightSearch("0,935kg"),935);
 assert.equal(weightSearch("1234567890123"),null);
 assert.ok((parseProductSearch({q:"1234567890123"}).where.AND as any[])[0].OR[3].variants.some.OR.some((v:any)=>v.barcode?.contains==="1234567890123"));
});
test("category and status can be combined with text, hidden items included by default",()=>{
 const f=parseProductSearch({q:"chocolade",category:"cat1",status:"hidden"});
 assert.equal(f.where.categoryId,"cat1");assert.equal(f.where.active,false);assert.ok(f.where.AND);
 assert.equal(parseProductSearch({status:"active"}).where.active,true);
 assert.deepEqual(parseProductSearch({}).where,{});
 assert.deepEqual(parseProductSearch({status:"invalid"}).where,{});
});
test("matching variant details show SKU, barcode and weight",()=>{
 const variants=[{sku:"ABC",barcode:"001234",color:"Rood",size:null,weightGrams:935},{sku:"XYZ",barcode:"9999",color:"Wit",size:"XL",weightGrams:500}];
 assert.deepEqual(matchingProductVariants(variants,"001234"),[variants[0]]);
 assert.deepEqual(matchingProductVariants(variants,"935 g"),[variants[0]]);
 assert.deepEqual(matchingProductVariants(variants,"wit"),[variants[1]]);
 assert.deepEqual(matchingProductVariants(variants,""),[]);
});
test("wildcards escaped and back-link parameters encoded",()=>{
 const f=parseProductSearch({q:["a_b%","ignored"],category:"cat&1",status:"active"});
 assert.equal((f.where.AND as any[])[0].OR[0].name.contains,"a\\_b\\%");
 assert.equal(productSearchHref(f),"/admin/products?q=a_b%25&category=cat%261&status=active");
 assert.equal(productSearchHref(parseProductSearch({})),"/admin/products");
});
test("overview queries the full catalogue and preserves existing management links",()=>{
 const src=readFileSync("app/admin/products/page.tsx","utf8");
 assert.match(src,/where: filters.where/);
 assert.match(src,/include: \{ category: true, variants:/);
 assert.match(src,/productSearchHref\(filters,/);
 assert.match(src,/\/admin\/products\/new/);
 assert.match(src,/\/admin\/snel-productbeheer/);
 assert.match(src,/query.photoCleanup/);
});
