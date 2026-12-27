import {NextResponse} from "next/server";
import {getSession} from "@/lib/auth";
import {canAccessPos} from "@/lib/permissions";
import {prisma} from "@/lib/db";
import {loyaltyRules,normalizeCard,validCardCode} from "@/lib/loyalty";
import {businessCustomerSchema} from "@/lib/business-customer";

const reply=(body:object,status=200)=>NextResponse.json(body,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(req:Request){
 const session=await getSession();
 if(!session||!canAccessPos(session.role))return reply({error:"Geen toegang."},403);
 // Company billing data is only returned to the authenticated staff interface.
 const origin=req.headers.get("origin");
 if(req.headers.get("sec-fetch-site")==="cross-site"||
   (origin&&origin!==new URL(req.url).origin&&origin!==process.env.APP_URL?.replace(/\/$/,"")))return reply({error:"Geen toegang."},403);
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply({error:"Ongeldige aanvraag."},415);
 try{
  const b=await req.json();
  const code=normalizeCard(typeof b?.code==="string"?b.code:"");
  if(!validCardCode(code))return reply({error:"Geen actieve klantenkaart gevonden."},404);
  const [c,rules]=await Promise.all([
    prisma.loyaltyCard.findUnique({where:{cardCode:code},select:{name:true,points:true,active:true,verifiedAt:true,customerId:true}}),
    loyaltyRules()
  ]);
  if(!c?.active||!c.verifiedAt||!rules.enabled)return reply({error:"Geen actieve klantenkaart gevonden."},404);
  // An email match alone is not proof of account ownership. Follow only the
  // explicit, previously verified loyalty link; do not expose account IDs.
  const customer=c.customerId?await prisma.customer.findUnique({where:{id:c.customerId},select:{active:true,businessDetails:true}}):null;
  const billing=businessCustomerSchema.safeParse(customer?.active?customer.businessDetails:null);
  return reply({code,name:c.name,points:c.points,rewardPoints:rules.rewardPoints,rewardCents:rules.rewardCents,pointsPerEuro:rules.pointsPerEuro,businessDetails:billing.success?billing.data:null});
 }catch{return reply({error:"Klantenkaart kon niet worden gecontroleerd. Probeer opnieuw."},503)}
}
