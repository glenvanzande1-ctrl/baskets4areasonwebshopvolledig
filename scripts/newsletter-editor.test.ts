import test from "node:test";
import assert from "node:assert/strict";
import {encodeDocument,renderRichBody,validBody,DOCUMENT_PREFIX,type RichNode} from "../lib/newsletter-document";
import {campaignSchema,newsletterHtml} from "../lib/newsletter-rules";
import {readFileSync} from "node:fs";
const base={subject:"Een verrassing",title:"Welkom"};
const rich:RichNode[]=[
 {type:"element",tag:"h2",align:"center",children:[{type:"text",text:"Onze pralines 🍫"}]},
 {type:"element",tag:"p",children:[{type:"element",tag:"strong",children:[{type:"text",text:"Vet & mooi"}]},{type:"element",tag:"em",children:[{type:"text",text:"cursief"}]},{type:"element",tag:"u",children:[{type:"text",text:"onderlijnd"}]}]},
 {type:"img",url:"https://example.com/photo.jpg?a=1&b=2",alt:'Pralines "nieuw"'},
 {type:"element",tag:"ul",children:[{type:"element",tag:"li",children:[{type:"text",text:"Cadeau"}]}]},
 {type:"img",url:"https://example.com/photo2.jpg",alt:"Tweede foto"},
 {type:"element",tag:"a",url:"https://example.com/shop",children:[{type:"text",text:"Bekijk"}]}
];
test("saved structured body renders formatting, multiple images and emoji in mail",()=>{
 const c=campaignSchema.parse({...base,body:encodeDocument(rich)});
 const html=newsletterHtml(c,"https://example.com/uitschrijven");
 assert.match(html,/<h2 style="text-align:center;/);
 assert.match(html,/<strong>Vet &amp; mooi<\/strong>/);
 assert.match(html,/<em>cursief<\/em>/);
 assert.match(html,/<u>onderlijnd<\/u>/);
 assert.match(html,/🍫/);
 assert.equal((html.match(/<img /g)||[]).length,2);
 assert.match(html,/photo.jpg\?a=1&amp;b=2/);
 assert.match(html,/<li>Cadeau<\/li>/);
 assert.match(html,/href="https:\/\/example.com\/shop"/);
 assert.match(html,/Uitschrijven/);
 assert.match(renderRichBody(c.body,true),/draggable="false"/);
 assert.match(newsletterHtml(c,null),/Voorbeeldmail/);
});
test("unsafe elements, links, images and malformed rich data rejected by campaign schema",()=>{
 for(const bad of [
  [{type:"element",tag:"script",children:[{type:"text",text:"bad"}]}],
  [{type:"element",tag:"a",url:"javascript:alert(1)",children:[{type:"text",text:"bad"}]}],
  [{type:"img",url:"data:image/png;base64,abc",alt:"bad"}],
  [{type:"img",url:"https://user:pass@example.com/img.jpg",alt:"bad"}],
  [{type:"element",tag:"iframe",children:[]}],
  Array.from({length:21},()=>({type:"img",url:"https://example.com/a.jpg",alt:""}))
 ])assert.equal(campaignSchema.safeParse({...base,body:DOCUMENT_PREFIX+JSON.stringify(bad)}).success,false);
 assert.equal(validBody(DOCUMENT_PREFIX+"bad"),false);
 assert.equal(validBody(encodeDocument([{type:"br"}])),false);
});
test("escape payloads and ignore arbitrary styles and attributes",()=>{
 const body=DOCUMENT_PREFIX+JSON.stringify([{type:"element",tag:"p",align:"center;position:fixed",onclick:"alert(1)",children:[{type:"text",text:"<script>alert(1)</script>"}]},{type:"img",url:"https://example.com/a.jpg",alt:'" onerror="evil'}]);
 const html=renderRichBody(campaignSchema.parse({...base,body}).body);
 assert.doesNotMatch(html,/<script>|position:fixed|onclick=| onerror="evil/);
 assert.match(html,/&lt;script&gt;/);
 assert.match(html,/&quot; onerror=&quot;evil/);
});
test("old plain newsletters still work without migration",()=>{
 const c=campaignSchema.parse({...base,body:"Hallo\n<em>letterlijk</em>"});
 assert.match(newsletterHtml(c,null),/Hallo<br>&lt;em&gt;letterlijk&lt;\/em&gt;/);
});
test("admin upload is protected, bounded and outputs JPEG",()=>{
 const route=readFileSync("app/api/admin/newsletter/images/route.ts","utf8");
 assert.match(route,/await requireManager\(\)/);
 assert.match(route,/status:403/);
 assert.match(route,/limitInputPixels/);
 assert.match(route,/\.jpeg\(/);
 assert.match(route,/newsletter\//);
});

test("each picture size survives saving/reopening, preview and actual email",()=>{
 const content=encodeDocument([
  {type:"img",url:"https://example.com/small.jpg",alt:"Small",widthPercent:25},
  {type:"img",url:"https://example.com/large.jpg",alt:"Large",widthPercent:75},
  {type:"img",url:"https://example.com/old.jpg",alt:"Old"}
 ]);
 const c=campaignSchema.parse({...base,body:content});
 const html=newsletterHtml(c,null);
 assert.match(html,/small.jpg" alt="Small" width="140" style="display:block;width:25%;max-width:140px;height:auto/);
 assert.match(html,/large.jpg" alt="Large" width="420" style="display:block;width:75%;max-width:420px;height:auto/);
 assert.match(html,/old.jpg" alt="Old" width="560" style="display:block;width:100%;max-width:560px;height:auto/);
 assert.doesNotMatch(html,/data-nl-width/);
 assert.match(renderRichBody(c.body,true),/data-nl-width="25"/);
 assert.match(renderRichBody(c.body,true),/data-nl-width="100"/);
});
test("image width accepts only bounded integers, never arbitrary CSS",()=>{
 for(const bad of [0,9,101,50.5,"50","50%;position:fixed",null]){
  const body=DOCUMENT_PREFIX+JSON.stringify([{type:"img",url:"https://example.com/a.jpg",alt:"",widthPercent:bad}]);
  assert.equal(campaignSchema.safeParse({...base,body}).success,false);
 }
 for(const widthPercent of [10,37,100]){
  const body=encodeDocument([{type:"img",url:"https://example.com/a.jpg",alt:"",widthPercent}]);
  assert.equal(campaignSchema.safeParse({...base,body}).success,true);
 }
});
