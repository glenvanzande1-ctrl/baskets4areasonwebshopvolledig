import {NextResponse} from "next/server";
import {requireManager} from "@/lib/admin";
import {prisma} from "@/lib/db";
import {campaignSchema,emailSchema,parseSubscribers} from "@/lib/newsletter-rules";
import {importSubscribers,unsubscribe,sendTest,startCampaign,sendNext} from "@/lib/newsletter";
export const maxDuration=60;
export async function POST(req:Request){
 const staff=await requireManager();if(!staff)return NextResponse.json({error:"Geen toegang."},{status:403});
 if(req.headers.get("origin")&&req.headers.get("origin")!==new URL(req.url).origin&&req.headers.get("origin")!==process.env.APP_URL?.replace(/\/$/,""))return NextResponse.json({error:"Ongeldige herkomst."},{status:403});
 try{
  const b=await req.json();
  if(b.action==="import"){
   if(b.consent!==true||typeof b.note!=="string"||b.note.trim().length<5||b.note.length>500)throw new Error("Bevestig de toestemming en beschrijf de herkomst (min. 5 tekens).");
   const p=b.manual?{valid:[{email:emailSchema.parse(b.email),name:typeof b.name==="string"?b.name.trim().slice(0,120)||null:null}],invalid:0,duplicates:0}:parseSubscribers(typeof b.raw==="string"?b.raw:"");
   if(!p.valid.length)throw new Error("Geen geldige e-mailadressen gevonden.");
   const result=await importSubscribers(p.valid,b.manual?"HANDMATIG":"IMPORT",b.note.trim(),staff.userId);
   return NextResponse.json({...result,invalid:p.invalid,duplicates:p.duplicates});
  }
  if(b.action==="unsubscribe"){await unsubscribe({id:String(b.id)});return NextResponse.json({ok:true})}
  if(b.action==="save"||b.action==="test"){
   const c=campaignSchema.parse(b.content);
   if(b.action==="test"){await sendTest(c,staff.email);return NextResponse.json({ok:true})}
   if(b.id){
    const r=await prisma.newsletterCampaign.updateMany({where:{id:String(b.id),status:"DRAFT"},data:c});
    if(!r.count)throw new Error("Dit concept kan niet meer worden gewijzigd.");
    return NextResponse.json({id:b.id});
   }
   const r=await prisma.newsletterCampaign.create({data:{...c,createdBy:staff.userId},select:{id:true}});return NextResponse.json(r);
  }
  if(b.action==="start"){if(!Number.isInteger(b.expected)||b.expected<1)throw new Error("Bevestig het aantal ontvangers.");await startCampaign(String(b.id),b.expected);return NextResponse.json({ok:true})}
  if(b.action==="next")return NextResponse.json(await sendNext(String(b.id)));
  return NextResponse.json({error:"Onbekende actie."},{status:400});
 }catch(e){if(e instanceof Error&&e.name==="ZodError")return NextResponse.json({error:"Controleer de verplichte velden, e-mailadressen en HTTPS-links."},{status:400});
 const msg=e instanceof Error&&e.name==="Error"?e.message:"Actie mislukt. Vernieuw het overzicht.";
 return NextResponse.json({error:msg.includes("prisma.")||msg.includes("Invalid `")||msg.includes("fetch failed")?"Databaseactie mislukt. Vernieuw het overzicht.":msg.slice(0,250)},{status:400});}
}
