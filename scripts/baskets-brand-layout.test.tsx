import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {renderToStaticMarkup} from "react-dom/server";
import StoreProductCard from "../components/StoreProductCard";
import ProductGallery from "../components/ProductGallery";

const css=readFileSync("app/baskets-brand.css","utf8");
const root=require("postcss").parse(css);
function hasDeclaration(selector:string,prop:string,value:string){
 let found=false;
 root.walkRules((rule:any)=>{
  if(rule.selectors.includes(selector))rule.walkDecls(prop,(d:any)=>{if(d.value===value)found=true});
 });
 return found;
}
test("product photos have white backgrounds and preserve the original aspect ratio",()=>{
 const selectors=[
  ".shop-product-media img",
  ".shop-category-image img",
  "body:has(.shop-header) .product-page .detail-image img",
  "body:has(.shop-header) .product-page .gallery-thumbs img"
 ];
 for(const s of selectors){
  assert.ok(hasDeclaration(s,"background","#fff"),s);
  assert.ok(hasDeclaration(s,"object-fit","contain"),s);
 }
 assert.ok(hasDeclaration(".shop-product-card:hover .shop-product-media img","transform","none"));
 assert.ok(hasDeclaration(".shop-product-card .shop-product-media","background","#fff"));
});
test("brand style is loaded after existing styles; staff screens are untouched",()=>{
 const layout=readFileSync("app/layout.tsx","utf8");
 assert.ok(layout.indexOf('import "./globals.css"')>=0);
 assert.ok(layout.indexOf('import "./baskets-brand.css"')>layout.indexOf('import "./globals.css"'));
 assert.ok(hasDeclaration(".shop-header","background","#0d171a"));
 assert.doesNotMatch(css,/\.(admin-|pos-|receipt-page)/);
});
test("product card uses actual image and price, with the original detail link",()=>{
 const html=renderToStaticMarkup(<StoreProductCard slug="ontbijtmand" name="Ontbijtmand" image="/test.jpg" price="24,00"/>);
 assert.match(html,/href="\/product\/ontbijtmand"/);
 assert.match(html,/src="\/test.jpg"/);
 assert.match(html,/€ 24,00/);
 assert.doesNotMatch(html,/★★★★★|shop-favorite/);
});
test("product gallery still renders all original images",()=>{
 const html=renderToStaticMarkup(<ProductGallery productName="Ontbijtmand" images={[{id:"1",url:"/a.jpg",altText:null},{id:"2",url:"/b.jpg",altText:null}]}/>);
 assert.match(html,/class="detail-image"/);
 assert.match(html,/class="gallery-thumbs"/);
 assert.match(html,/src="\/a.jpg"/);
 assert.match(html,/src="\/b.jpg"/);
});
