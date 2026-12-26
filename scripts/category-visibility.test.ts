import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {shopProductWhere,isShopProductVisible,isShopVariantVisible} from "../lib/shop-visibility";

test("category visibility preserves uncategorized products and independent product and variant flags",()=>{
 assert.equal(isShopProductVisible({active:true,category:null}),true);
 assert.equal(isShopProductVisible({active:true,category:{active:true}}),true);
 assert.equal(isShopProductVisible({active:true,category:{active:false}}),false);
 assert.equal(isShopProductVisible({active:false,category:{active:true}}),false);
 assert.equal(isShopVariantVisible({active:false,product:{active:true,category:{active:true}}}),false);
 assert.equal(isShopVariantVisible({active:true,product:{active:true,category:{active:false}}}),false);
 assert.equal(isShopVariantVisible({active:true,product:{active:true,category:{active:true}}}),true);
 assert.deepEqual(shopProductWhere,{active:true,OR:[{categoryId:null},{category:{is:{active:true}}}]});
});
test("public catalog filtering survives searches and category filters; direct links are checked",()=>{
 const home=readFileSync("app/page.tsx","utf8");
 const listing=readFileSync("app/producten/page.tsx","utf8");
 const detail=readFileSync("app/product/[slug]/page.tsx","utf8");
 assert.match(home,/\.\.\.shopProductWhere/);
 assert.match(listing,/AND:\s*\[\s*shopProductWhere/);
 assert.match(listing,/category: \{ is: \{ slug: categorie \} \}/);
 assert.match(detail,/!isShopProductVisible\(product\)\) notFound/);
});
test("cart add, quantity update and new checkout check effective visibility, removal still works",()=>{
 assert.match(readFileSync("app/api/shop/cart/route.ts","utf8"),/!isShopVariantVisible\(variant\)/);
 const item=readFileSync("app/api/shop/cart/[itemId]/route.ts","utf8");
 assert.match(item,/!isShopVariantVisible\(item.variant\)/);
 const deletion=item.slice(item.indexOf("export async function DELETE"));
 assert.doesNotMatch(deletion,/isShopVariantVisible/);
 assert.match(readFileSync("lib/orders.ts","utf8"),/!isShopVariantVisible\(item.variant\)/);
 assert.match(readFileSync("app/afrekenen/page.tsx","utf8"),/items.some\(i=>!isShopVariantVisible/);
 assert.match(readFileSync("app/winkelmand/page.tsx","utf8"),/unavailable=items.some/);
});
test("admin toggle only updates category visibility and is authenticated and audited",()=>{
 const route=readFileSync("app/api/admin/categories/route.ts","utf8");
 const patch=route.slice(route.indexOf("export async function PATCH"));
 assert.match(patch,/requireManager\(/);
 assert.match(patch,/tx.category.update\(\{where:\{id\},data:\{active\}/);
 assert.match(patch,/CATEGORY_VISIBILITY_UPDATED/);
 assert.match(patch,/revalidatePath\("\/product\/\[slug\]","page"\)/);
 assert.doesNotMatch(patch,/tx.product.update|deleteMany|inventoryStock/);
 assert.match(readFileSync("app/admin/categories/page.tsx","utf8"),/Inactief zetten/);
});
test("POS keeps all categories and normal active products available independently of webshop",()=>{
 const catalog=readFileSync("app/api/pos/catalog/route.ts","utf8");
 assert.match(catalog,/category.findMany\(\{\s*orderBy/);
 assert.match(catalog,/where: \{ active: true, product: \{ active: true \} \}/);
 assert.doesNotMatch(catalog,/shopProductWhere|isShopVariantVisible/);
 assert.doesNotMatch(readFileSync("app/api/pos/search/route.ts","utf8"),/shopProductWhere|isShopVariantVisible/);
});
