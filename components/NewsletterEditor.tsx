"use client";
import {useEffect,useRef,useState} from "react";
import {AlignCenter,AlignLeft,AlignRight,Bold,Italic,Underline,Strikethrough,List,ListOrdered,ImagePlus,Link2,Smile,Undo2,Redo2,RemoveFormatting,Trash2} from "lucide-react";
import {encodeDocument,renderRichBody,safeHttps,type RichNode,type RichTag,BODY_LIMIT} from "@/lib/newsletter-document";
const emoji=["😊","❤️","🎁","🍫","☕","🥐","🎉","✨","🎄","🐣","🌷","🌸","🥰","😍","👏","💝","⭐","🛍️","📦","📣","📅","📍","✅","👉","💌","🎂","🍬","🥂","🌞","❄️","🎀","💐"];
const elementTags:Record<string,RichTag>={P:"p",DIV:"div",B:"strong",STRONG:"strong",I:"em",EM:"em",U:"u",S:"s",STRIKE:"s",H2:"h2",H3:"h3",UL:"ul",OL:"ol",LI:"li",BLOCKQUOTE:"blockquote",SPAN:"span",A:"a"};
function readNodes(root:Node):RichNode[]{
 return Array.from(root.childNodes).flatMap((node):RichNode[]=>{
  if(node.nodeType===Node.TEXT_NODE)return [{type:"text",text:node.textContent||""}];
  if(!(node instanceof HTMLElement))return [];
  if(node.tagName==="BR")return [{type:"br"}];
  if(node.tagName==="IMG"){
   const url=node.getAttribute("src");
   return safeHttps(url)?[{type:"img",url,alt:(node.getAttribute("alt")||"").slice(0,160)}]:[];
  }
  if(["SCRIPT","STYLE","IFRAME","OBJECT","SVG"].includes(node.tagName))return [];
  let children=readNodes(node);
  const tag=elementTags[node.tagName]||"span";
  const align=node.style.textAlign||node.getAttribute("align");
  const url=node.getAttribute("href");
  if(tag==="a"&&!safeHttps(url))return children;
  const wrap=(t:RichTag)=>{children=[{type:"element",tag:t,children}]};
  if(tag!=="strong"&&(/bold/i.test(node.style.fontWeight)||Number(node.style.fontWeight)>=600))wrap("strong");
  if(tag!=="em"&&node.style.fontStyle==="italic")wrap("em");
  if(tag!=="u"&&node.style.textDecoration.includes("underline"))wrap("u");
  if(tag!=="s"&&node.style.textDecoration.includes("line-through"))wrap("s");
  return [{type:"element",tag,children,...(align==="left"||align==="center"||align==="right"?{align}:{}),...(tag==="a"&&safeHttps(url)?{url}:{})}];
 });
}
async function prepareImage(file:File):Promise<Blob>{
 // Keep the original aspect ratio and support large phone photos without a large API request.
 if(!file.type.startsWith("image/"))throw new Error("Kies een afbeelding.");
 const bitmap=await createImageBitmap(file);
 try{
  const scale=Math.min(1,1200/bitmap.width,1600/bitmap.height);
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext("2d");if(!ctx)throw new Error("Foto kan niet worden geopend.");
  ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Foto kan niet worden verkleind.")),"image/jpeg",.85));
 }finally{bitmap.close()}
}
export default function NewsletterEditor({initial,onChange,disabled,onUploading}:{initial:string;onChange:(body:string)=>void;disabled:boolean;onUploading:(value:boolean)=>void}){
 const ref=useRef<HTMLDivElement>(null),fileRef=useRef<HTMLInputElement>(null),range=useRef<Range|null>(null),initialRef=useRef(initial);
 const [showEmoji,setShowEmoji]=useState(false),[error,setError]=useState(""),[uploading,setUploading]=useState(false),[selectedImage,setSelectedImage]=useState<HTMLImageElement|null>(null),[active,setActive]=useState<string[]>([]);
 useEffect(()=>{if(ref.current){try{ref.current.innerHTML=renderRichBody(initialRef.current,true)}catch{ref.current.textContent="";setError("Dit concept bevat ongeldige opmaak.")}}},[]);
 function remember(){
  const sel=window.getSelection();
  if(sel?.rangeCount&&ref.current?.contains(sel.getRangeAt(0).commonAncestorContainer)){
   range.current=sel.getRangeAt(0).cloneRange();
   setActive(["bold","italic","underline","strikeThrough","insertUnorderedList","insertOrderedList"].filter(cmd=>document.queryCommandState(cmd)));
  }
 }
 useEffect(()=>{document.addEventListener("selectionchange",remember);return()=>document.removeEventListener("selectionchange",remember)},[]);
 function restore(){
  const el=ref.current;if(!el)return;
  el.focus();const sel=window.getSelection();if(!sel)return;
  sel.removeAllRanges();
  if(range.current&&el.contains(range.current.commonAncestorContainer))sel.addRange(range.current);
  else{const r=document.createRange();r.selectNodeContents(el);r.collapse(false);sel.addRange(r)}
 }
 function sync(){
  if(!ref.current)return;
  const body=encodeDocument(readNodes(ref.current));
  setError(body.length>BODY_LIMIT?"De nieuwsbrief is te lang. Verwijder wat inhoud.":"");
  onChange(body);remember();
 }
 function command(cmd:string,value?:string){if(disabled||uploading)return;restore();document.execCommand(cmd,false,value);setSelectedImage(null);sync()}
 function addLink(){
  remember();const url=window.prompt("HTTPS-link naar je webshop of website:");
  if(!url)return;
  if(!safeHttps(url)){setError("Gebruik een geldige HTTPS-link.");return}
  restore();const selection=window.getSelection();
  if(selection?.isCollapsed){document.execCommand("insertText",false,url);const r=selection.getRangeAt(0);if(r.startContainer.nodeType===Node.TEXT_NODE&&r.startOffset>=url.length){r.setStart(r.startContainer,r.startOffset-url.length);selection.removeAllRanges();selection.addRange(r)}}
  document.execCommand("createLink",false,url);sync();
 }
 function insertImage(url:string,alt:string){
  if(!safeHttps(url)){setError("Gebruik een geldige HTTPS-afbeeldingslink.");return}
  if((ref.current?.querySelectorAll("img").length||0)>=20){setError("Maximaal 20 afbeeldingen per nieuwsbrief.");return}
  restore();
  const img=document.createElement("img");img.src=url;img.alt=alt.slice(0,160);img.draggable=false;
  // insertHTML is fed only DOM-created markup; no raw user-provided HTML.
  document.execCommand("insertHTML",false,img.outerHTML+"<br>");
  sync();
 }
 async function upload(file:File){
  if((ref.current?.querySelectorAll("img").length||0)>=20){setError("Maximaal 20 afbeeldingen per nieuwsbrief.");return}
  setUploading(true);onUploading(true);setError("");
  try{
   const blob=await prepareImage(file),form=new FormData();form.append("file",blob,"nieuwsbrief.jpg");
   const r=await fetch("/api/admin/newsletter/images",{method:"POST",body:form});
   const d=await r.json();if(!r.ok||!safeHttps(d.url))throw new Error(d.error||"Upload mislukt.");
   // Editor remains mounted during upload. Restore the insertion point.
   if(ref.current)ref.current.contentEditable="true";
   insertImage(d.url,file.name.replace(/\.[^.]+$/,""));
  }catch(e){setError(e instanceof Error?e.message:"Upload mislukt.")}
  finally{setUploading(false);onUploading(false);if(fileRef.current)fileRef.current.value=""}
 }
 const toolbar=(label:string,cmd:string,icon:React.ReactNode,value?:string)=><button type="button" className={active.includes(cmd)?"nl-tool active":"nl-tool"} aria-label={label} title={label} aria-pressed={["bold","italic","underline","strikeThrough","insertUnorderedList","insertOrderedList"].includes(cmd)?active.includes(cmd):undefined} disabled={disabled||uploading} onMouseDown={e=>e.preventDefault()} onClick={()=>command(cmd,value)}>{icon}</button>;
 return <div className="nl-editor">
  <div className="nl-editor-toolbar" role="toolbar" aria-label="Tekstopmaak">
   <div className="nl-tool-group">{toolbar("Ongedaan maken","undo",<Undo2/>)}{toolbar("Opnieuw","redo",<Redo2/>)}</div>
   <div className="nl-tool-group"><select aria-label="Tekststijl" defaultValue="p" disabled={disabled||uploading} onMouseDown={remember} onChange={e=>command("formatBlock",e.target.value)}><option value="p">Normale tekst</option><option value="h2">Kop 1</option><option value="h3">Kop 2</option><option value="blockquote">Citaat</option></select></div>
   <div className="nl-tool-group">{toolbar("Vet (Ctrl+B)","bold",<Bold/>)}{toolbar("Cursief (Ctrl+I)","italic",<Italic/>)}{toolbar("Onderstrepen (Ctrl+U)","underline",<Underline/>)}{toolbar("Doorhalen","strikeThrough",<Strikethrough/>)}{toolbar("Opmaak wissen","removeFormat",<RemoveFormatting/>)}</div>
   <div className="nl-tool-group">{toolbar("Links uitlijnen","justifyLeft",<AlignLeft/>)}{toolbar("Centreren","justifyCenter",<AlignCenter/>)}{toolbar("Rechts uitlijnen","justifyRight",<AlignRight/>)}{toolbar("Opsomming","insertUnorderedList",<List/>)}{toolbar("Nummering","insertOrderedList",<ListOrdered/>)}</div>
   <div className="nl-tool-group"><button type="button" className="nl-tool nl-tool-text" title="Afbeelding uploaden" disabled={disabled||uploading} onMouseDown={e=>{e.preventDefault();remember()}} onClick={()=>fileRef.current?.click()}><ImagePlus/> Afbeelding</button><input ref={fileRef} hidden type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f)void upload(f)}}/><button type="button" className="nl-tool" title="Afbeeldingslink toevoegen" aria-label="Afbeeldingslink toevoegen" disabled={disabled||uploading} onMouseDown={e=>e.preventDefault()} onClick={()=>{const url=window.prompt("HTTPS-link naar een afbeelding:");if(url)insertImage(url,"Afbeelding nieuwsbrief")}}><ImagePlus/><span className="nl-link-plus">URL</span></button><button type="button" className="nl-tool" title="Link toevoegen" aria-label="Link toevoegen" disabled={disabled||uploading} onMouseDown={e=>e.preventDefault()} onClick={addLink}><Link2/></button>
   <div className="nl-emoji-wrap"><button type="button" className="nl-tool" title="Emoji toevoegen" aria-label="Emoji toevoegen" aria-expanded={showEmoji} disabled={disabled||uploading} onMouseDown={e=>e.preventDefault()} onClick={()=>setShowEmoji(v=>!v)}><Smile/></button>{showEmoji&&<div className="nl-emoji-picker">{emoji.map(e=><button type="button" title={e} aria-label={"Emoji "+e} key={e} onMouseDown={ev=>ev.preventDefault()} onClick={()=>{command("insertText",e);setShowEmoji(false)}}>{e}</button>)}</div>}</div></div>
   {selectedImage&&<button type="button" className="nl-tool nl-tool-text" disabled={disabled||uploading} onMouseDown={e=>e.preventDefault()} onClick={()=>{selectedImage.remove();setSelectedImage(null);sync()}}><Trash2/> Afbeelding verwijderen</button>}
  </div>
  <div className="nl-paper-wrap"><div ref={ref} className="nl-editor-paper" contentEditable={!disabled&&!uploading} suppressContentEditableWarning role="textbox" aria-label="Bericht nieuwsbrief" aria-multiline="true" data-placeholder="Schrijf hier je nieuwsbrief…" onInput={sync} onBlur={remember} onPaste={e=>{e.preventDefault();command("insertText",e.clipboardData.getData("text/plain"))}} onDrop={e=>e.preventDefault()} onClick={e=>{if(e.target instanceof HTMLImageElement)setSelectedImage(e.target);else setSelectedImage(null);if((e.target as HTMLElement).closest("a"))e.preventDefault()}}/></div>
  <div className="nl-editor-status">{uploading?"Afbeelding uploaden…":"Selecteer tekst om deze op te maken. Klik op een afbeelding om die te verwijderen."}</div>
  {error&&<p className="nl-error" role="alert">{error}</p>}
 </div>
}
