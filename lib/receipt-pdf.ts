import {businessDetails} from "./business-customer";
import {isTestMode} from "./environment";
/** A small, dependency-free PDF renderer for the persisted POS receipt.
 * Standard PDF Courier fonts (WinAnsi) keep layout deterministic on serverless hosts.
 */
type Amount = number | string | {toString():string};
export type ReceiptSale = {
  businessDetails?:unknown;
  discountTotal?:Amount;
  saleNumber:string; createdAt:Date; status:string; paymentMethod:string;
  total:Amount; loyaltyDiscountCents:number; giftPaidCents:number;
  cashReceived:Amount|null; changeDue:Amount|null; loyaltyCardId:string|null;
  loyaltyEarnPoints:number; loyaltySpendPoints:number;
  user:{firstName:string|null}; items: {productName:string;variantLabel:string;quantity:number;unitPrice:Amount;taxPercentage:Amount;taxAmount:Amount;lineTotal:Amount}[];
};
type Row = {text:string;bold?:boolean};
const WIDTH=36, PAGE_WIDTH=226.77, MARGIN=15, LINE=13, MAX_ROWS=49;
const money=(value:Amount)=>"EUR "+Number(value).toFixed(2).replace(".",",");
const date=(value:Date)=>new Intl.DateTimeFormat("nl-BE",{dateStyle:"short",timeStyle:"short",timeZone:"Europe/Brussels"}).format(value);
const rule="-".repeat(WIDTH);
const extra:Record<string,number>={"€":128,"‚":130,"ƒ":131,"„":132,"…":133,"†":134,"‡":135,"ˆ":136,"‰":137,"Š":138,"‹":139,"Œ":140,"Ž":142,"‘":145,"’":146,"“":147,"”":148,"•":149,"–":150,"—":151,"˜":152,"™":153,"š":154,"›":155,"œ":156,"ž":158,"Ÿ":159};
// Encode PDF strings as hex; names and descriptions cannot inject PDF commands.
function winAnsi(s:string):string {
  return [...s.normalize("NFC")].map(c=>{
    const n=c.codePointAt(0)!;
    if(n>=32&&n<=126||n>=160&&n<=255||c in extra)return c;
    if(/\s/u.test(c))return " ";
    const simple=c.normalize("NFKD").replace(/\p{M}/gu,"");
    return /^[\x20-\x7e]$/.test(simple)?simple:"?";
  }).join("");
}
function hex(s:string){return [...winAnsi(s)].map(c=>(extra[c]??c.charCodeAt(0)).toString(16).padStart(2,"0")).join("");}
function wrap(s:string,width=WIDTH){
  let rest=winAnsi(s).replace(/\s+/gu," ").trim();
  const lines:string[]=[];
  while(rest.length>width){
    const space=rest.lastIndexOf(" ",width);
    const end=space>0?space:width;
    lines.push(rest.slice(0,end));rest=rest.slice(end).trimStart();
  }
  if(rest)lines.push(rest);
  return lines;
}
function pair(label:string,value:string,bold=false):Row[]{
  const l=winAnsi(label),r=winAnsi(value);
  if(l.length+r.length+1>WIDTH)return [...wrap(l).map(text=>({text,bold})),...wrap(r).map(text=>({text:text.padStart(WIDTH),bold}))];
  return [{text:l+" ".repeat(WIDTH-l.length-r.length)+r,bold}];
}
function center(s:string){return s.padStart(Math.floor((WIDTH+s.length)/2));}
function rowsFor(sale:ReceiptSale){
  const groups:Row[][]=[];
  const billing=businessDetails(sale.businessDetails);
  groups.push([
    ...(billing?[...wrap(billing.companyName).map(text=>({text,bold:true})),...wrap("BTW: "+billing.vatNumber).map(text=>({text}))]:[]),
    ...wrap("Datum: "+date(sale.createdAt)).map(text=>({text})),
    ...wrap("Kassier: "+(sale.user.firstName||"Winkel")).map(text=>({text})),
    ...(sale.status!=="COMPLETED"?wrap("Oorspronkelijke verkoop ("+(sale.status==="REFUNDED"?"terugbetaald":"gedeeltelijk terugbetaald")+")").map(text=>({text})):[]),
    {text:rule}
  ]);
  const vat=new Map<number,number>();
  for(const item of sale.items){
    const rate=Number(item.taxPercentage);
    vat.set(rate,(vat.get(rate)??0)+Math.round(Number(item.taxAmount)*100));
    groups.push([
      ...wrap(item.productName).map(text=>({text,bold:true})),
      ...wrap(item.variantLabel).map(text=>({text})),
      ...wrap(item.quantity+" × "+money(item.unitPrice)+" · BTW "+rate+"%").map(text=>({text})),
      ...pair("Artikeltotaal",money(item.lineTotal)),{text:""}
    ]);
  }
  const totals:Row[]=[{text:rule}];
  if(Number(sale.discountTotal??0)>0)totals.push(...pair("Kortingscode (inbegrepen)","- "+money(sale.discountTotal!)));
  if(sale.loyaltyDiscountCents>0)totals.push(...pair("Puntenkorting (inbegrepen)","- "+money(sale.loyaltyDiscountCents/100)));
  totals.push(...pair("TOTAAL",money(sale.total),true));
  for(const [rate,cents] of [...vat].sort((a,b)=>a[0]-b[0]))totals.push(...pair("BTW "+rate+"%",money(cents/100)));
  if(sale.giftPaidCents>0)totals.push(...pair("Cadeaubon",money(sale.giftPaidCents/100)));
  if(sale.paymentMethod!=="GIFT_CARD")totals.push(...pair(sale.paymentMethod==="CASH"?"Cash":"Kaart",money((Math.round(Number(sale.total)*100)-sale.giftPaidCents)/100)));
  if(sale.paymentMethod==="CASH")totals.push(...pair("Ontvangen",money(sale.cashReceived??0)),...pair("Terug",money(sale.changeDue??0)));
  if(sale.loyaltyCardId){
    totals.push(...pair("Gespaarde punten","+"+sale.loyaltyEarnPoints));
    if(sale.loyaltySpendPoints>0)totals.push(...pair("Ingewisseld","-"+sale.loyaltySpendPoints));
  }
  totals.push({text:rule},{text:center("Bedankt voor je aankoop!")});
  groups.push(totals);
  return groups;
}
export function renderReceiptPdf(sale:ReceiptSale,test=false):Buffer{
  // Preserve item groups and final amounts together when possible. Repeat the header on every page.
  const pages:Row[][]=[[]];
  for(const group of rowsFor(sale)){
    if(group.length>MAX_ROWS){
      for(const row of group){
        if(pages.at(-1)!.length>=MAX_ROWS)pages.push([]);
        pages.at(-1)!.push(row);
      }
    }else{
      if(pages.at(-1)!.length+group.length>MAX_ROWS)pages.push([]);
      pages.at(-1)!.push(...group);
    }
  }
  const objs:string[]=["<< /Type /Catalog /Pages 2 0 R >>","", 
    "<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Courier-Bold /Encoding /WinAnsiEncoding >>"];
  const kids:number[]=[];
  for(const [index,body] of pages.entries()){
    const rows:Row[]=[
      {text:center("BASKETS4AREASON"),bold:true},
      {text:center("Zandberg 10 · 9240 Zele")},
      {text:center("KASSATICKET"),bold:true},
      ...((test||isTestMode())?[{text:center("TESTTICKET - NIET GELDIG"),bold:true}]:[]),
      ...wrap("Bon: "+sale.saleNumber).map(text=>({text,bold:true})),
      {text:center("Blad "+(index+1)+"/"+pages.length)},{text:rule},...body];
    const height=Math.max(210,MARGIN*2+rows.length*LINE+8);
    const stream=rows.map(({text,bold},i)=>`BT /F${bold?2:1} 9 Tf 1 0 0 1 ${MARGIN} ${height-MARGIN-9-i*LINE} Tm <${hex(text)}> Tj ET\n`).join("");
    const pageId=objs.length+1,contentId=pageId+1;
    kids.push(pageId);
    objs.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${height}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`);
    objs.push(`<< /Length ${Buffer.byteLength(stream,"ascii")} >>\nstream\n${stream}endstream`);
  }
  objs[1]=`<< /Type /Pages /Count ${kids.length} /Kids [${kids.map(id=>id+" 0 R").join(" ")}] >>`;
  let pdf="%PDF-1.4\n";
  const offsets=[0];
  for(const [i,obj] of objs.entries()){offsets.push(Buffer.byteLength(pdf,"ascii"));pdf+=`${i+1} 0 obj\n${obj}\nendobj\n`;}
  const xref=Buffer.byteLength(pdf,"ascii");
  pdf+=`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(offset=>String(offset).padStart(10,"0")+" 00000 n \n").join("");
  pdf+=`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf,"ascii");
}
