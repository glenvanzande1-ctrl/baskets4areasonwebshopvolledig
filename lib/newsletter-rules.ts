import {z} from "zod";
import {BODY_LIMIT,validBody,renderRichBody,escapeHtml} from "./newsletter-document";
export {escapeHtml} from "./newsletter-document";
export const emailSchema=z.string().trim().toLowerCase().max(254).email();
const https=z.string().trim().max(2000).refine(v=>{try {const u=new URL(v);return u.protocol==="https:"&&!u.username&&!u.password}catch{return false}},"Gebruik een https-link.");
export const campaignSchema=z.object({
 subject:z.string().trim().min(1).max(150).regex(/^[^\r\n]+$/),title:z.string().trim().min(1).max(150),
 body:z.string().trim().min(1).max(BODY_LIMIT).refine(validBody,"Voeg geldige nieuwsbriefinhoud toe."),imageUrl:z.union([https,z.literal("")]).default(""),
 actionLabel:z.string().trim().max(80).default(""),actionUrl:z.union([https,z.literal("")]).default("")
}).refine(v=>Boolean(v.actionLabel)===Boolean(v.actionUrl),"Vul zowel de knoptekst als de link in.");
export type CampaignContent=z.infer<typeof campaignSchema>;
export function newsletterHtml(c:CampaignContent,unsubscribe:string|null){
 const link=unsubscribe?'<a href="'+escapeHtml(unsubscribe)+'" style="color:#72542c">Uitschrijven</a>':'Voorbeeldmail – geen echte inschrijving.';
 return '<div style="background:#f8f4ed;padding:24px;font-family:Arial,sans-serif;color:#211e1a"><div style="max-width:620px;margin:auto;background:#fff;padding:30px;border-top:5px solid #c99b60"><p style="font-size:13px;font-weight:bold;letter-spacing:2px;color:#94672f">BASKETS4AREASON</p><h1 style="font-family:Georgia,serif">'+escapeHtml(c.title)+'</h1>'+(c.imageUrl?'<img alt="" src="'+escapeHtml(c.imageUrl)+'" style="width:100%;height:auto;border-radius:8px">':'')+'<div style="line-height:1.7;overflow-wrap:anywhere">'+renderRichBody(c.body)+'</div>'+(c.actionUrl?'<p><a style="display:inline-block;background:#211e1a;color:white;padding:13px 22px;text-decoration:none;border-radius:6px" href="'+escapeHtml(c.actionUrl)+'">'+escapeHtml(c.actionLabel)+'</a></p>':'')+'<hr style="border:0;border-top:1px solid #ddd"><p style="font-size:12px;color:#71695f">Baskets4areason · Zandberg 10 · 9240 Zele, België<br>'+link+'</p></div></div>';
}
export function parseSubscribers(raw:string){
 if(raw.length>500000)throw new Error("Bestand is te groot (max. 500 KB).");
 const first=raw.replace(/^\uFEFF/,"").split(/\r?\n/)[0]||"";
 const delim=first.includes(";")?";":first.includes("\t")?"\t":",";
 const rows:string[][]=[];let row:string[]=[],part="",quoted=false;
 const finish=()=>{row.push(part.trim());if(row.some(Boolean))rows.push(row);row=[];part=""};
 for(let i=0;i<raw.length;i++){const ch=raw[i];if(ch==='"'){if(quoted&&raw[i+1]==='"'){part+='"';i++}else quoted=!quoted}else if(!quoted&&ch===delim){row.push(part.trim());part=""}else if(!quoted&&(ch==="\n"||ch==="\r")){if(ch==="\r"&&raw[i+1]==="\n")i++;finish()}else part+=ch}
 if(quoted)throw new Error("CSV bevat een onafgesloten aanhalingsteken.");finish();
 if(rows.length>2001)throw new Error("Maximaal 2.000 adressen per import.");
 let emailCol=0,nameCol=1;
 const header=rows[0]?.map(v=>v.replace(/^\uFEFF/,"").toLowerCase())||[];
 const h=header.findIndex(v=>["email","e-mail","e-mailadres","emailadres","email address"].includes(v));
 if(h>=0){emailCol=h;nameCol=header.findIndex(v=>["naam","name","voornaam","first name"].includes(v));rows.shift()}
 const valid:{email:string;name:string|null}[]=[];let invalid=0,duplicates=0;const seen=new Set<string>();
 for(const r of rows){const parsed=emailSchema.safeParse((r[emailCol]||"").replace(/^\uFEFF/,""));if(!parsed.success){invalid++;continue}if(seen.has(parsed.data)){duplicates++;continue}seen.add(parsed.data);valid.push({email:parsed.data,name:r[nameCol]?.slice(0,120)||null})}
 return {valid,invalid,duplicates};
}
