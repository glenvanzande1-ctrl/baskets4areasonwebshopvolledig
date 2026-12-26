// Versioned structured body, stored in the existing NewsletterCampaign.body text column.
// The server never trusts editor HTML. All markup and URLs are rendered from a fixed allowlist.
export const DOCUMENT_PREFIX="B4A-RICH-1:";
export const BODY_LIMIT=60000;
const tags=["p","div","strong","em","u","s","h2","h3","ul","ol","li","blockquote","span","a"] as const;
export type RichTag=typeof tags[number];
export type RichNode={type:"text";text:string}|{type:"br"}|{type:"img";url:string;alt:string;widthPercent?:number}|{type:"element";tag:RichTag;children:RichNode[];align?:"left"|"center"|"right";url?:string};
export const escapeHtml=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export function safeHttps(v:unknown):v is string{
 if(typeof v!=="string"||v.length>2000||/[\u0000-\u0020\u007f]/.test(v))return false;
 try{const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password&&!!u.hostname}catch{return false}
}
export const IMAGE_WIDTH_MIN=10;
export const IMAGE_WIDTH_MAX=100;
export function validImageWidth(value:unknown):value is number{
 return typeof value==="number"&&Number.isInteger(value)&&value>=IMAGE_WIDTH_MIN&&value<=IMAGE_WIDTH_MAX;
}
export function imageWidthAttributes(value:unknown){
 const percent=validImageWidth(value)?value:100;
 const pixels=Math.round(560*percent/100);
 return {percent,pixels,style:`display:block;width:${percent}%;max-width:${pixels}px;height:auto;margin:12px auto;border:0`};
}
export function encodeDocument(nodes:RichNode[]){return DOCUMENT_PREFIX+JSON.stringify(nodes)}
export function decodeDocument(body:string):RichNode[]|null{
 if(!body.startsWith(DOCUMENT_PREFIX))return null;
 if(body.length>BODY_LIMIT)throw new Error("Nieuwsbrief is te lang.");
 const raw:unknown=JSON.parse(body.slice(DOCUMENT_PREFIX.length));let count=0,images=0;
 function check(list:unknown,depth:number):RichNode[]{
  if(!Array.isArray(list)||depth>16)throw new Error("Ongeldige nieuwsbriefopmaak.");
  return list.map((item:unknown)=>{
   if(++count>3000||!item||typeof item!=="object")throw new Error("Ongeldige nieuwsbriefopmaak.");
   const n=item as Record<string,unknown>;
   if(n.type==="text"&&typeof n.text==="string")return {type:"text",text:n.text};
   if(n.type==="br")return {type:"br"};
   if(n.type==="img"&&safeHttps(n.url)&&typeof n.alt==="string"&&n.alt.length<=160&&++images<=20){
    if(n.widthPercent!==undefined&&!validImageWidth(n.widthPercent))throw new Error("Ongeldige afbeeldingsbreedte.");
    return {type:"img",url:n.url,alt:n.alt,...(validImageWidth(n.widthPercent)?{widthPercent:n.widthPercent}:{})};
   }
   if(n.type==="element"&&typeof n.tag==="string"&&tags.includes(n.tag as RichTag)){
    const tag=n.tag as RichTag;
    if(tag==="a"&&!safeHttps(n.url))throw new Error("Ongeldige link.");
    const align=n.align==="left"||n.align==="center"||n.align==="right"?n.align:undefined;
    return {type:"element",tag,children:check(n.children,depth+1),...(align?{align}:{}),...(tag==="a"?{url:n.url as string}:{})};
   }
   throw new Error("Ongeldige nieuwsbriefopmaak.");
  });
 }
 return check(raw,0);
}
export function validBody(body:string){
 try{
  const nodes=decodeDocument(body);
  if(!nodes)return !!body.trim()&&body.length<=18000;
  const content=(list:RichNode[]):boolean=>list.some(n=>n.type==="img"||(n.type==="text"&&!!n.text.trim())||(n.type==="element"&&content(n.children)));
  return content(nodes);
 }catch{return false}
}
export function renderRichBody(body:string,editor=false){
 const nodes=decodeDocument(body);
 if(!nodes)return escapeHtml(body).replace(/\r?\n/g,"<br>");
 const render=(list:RichNode[]):string=>list.map(n=>{
  if(n.type==="text")return escapeHtml(n.text);
  if(n.type==="br")return "<br>";
  if(n.type==="img"){
   const width=imageWidthAttributes(n.widthPercent);
   // Numeric fallback for mail clients; relative width and automatic height for responsive clients.
   return '<img src="'+escapeHtml(n.url)+'" alt="'+escapeHtml(n.alt)+'" width="'+width.pixels+'" style="'+width.style+'"'+(editor?' data-nl-width="'+width.percent+'" draggable="false"':'')+'>';
  }
  let style=n.align?"text-align:"+n.align+";":"";
  if(n.tag==="p"||n.tag==="div")style+="margin:0 0 10px;line-height:1.6;";
  if(n.tag==="h2")style+="font-size:24px;line-height:1.3;margin:16px 0 10px;";
  if(n.tag==="h3")style+="font-size:20px;line-height:1.4;margin:12px 0 8px;";
  if(n.tag==="ul"||n.tag==="ol")style+="margin:10px 0;padding-left:28px;";
  if(n.tag==="blockquote")style+="border-left:3px solid #bd9b65;padding-left:12px;margin:12px 0;";
  const attrs=(style?' style="'+style+'"':'')+(n.tag==="a"?' href="'+escapeHtml(n.url!)+'"':'');
  return "<"+n.tag+attrs+">"+render(n.children)+"</"+n.tag+">";
 }).join("");
 return render(nodes);
}
