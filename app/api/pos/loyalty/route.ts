import {NextResponse} from "next/server";
import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/db";
import {loyaltyRules,normalizeCard,validCardCode} from "@/lib/loyalty";
export async function POST(req:Request){
 if(!await getSession())return NextResponse.json({error:"Geen toegang."},{status:403});
 try{const b=await req.json();const code=normalizeCard(typeof b.code==="string"?b.code:"");if(!validCardCode(code))throw new Error();
 const [c,rules]=await Promise.all([prisma.loyaltyCard.findUnique({where:{cardCode:code},select:{name:true,points:true,active:true,verifiedAt:true}}),loyaltyRules()]);
 if(!c?.active||!c.verifiedAt||!rules.enabled)throw new Error();return NextResponse.json({code,name:c.name,points:c.points,rewardPoints:rules.rewardPoints,rewardCents:rules.rewardCents,pointsPerEuro:rules.pointsPerEuro})
 }catch{return NextResponse.json({error:"Geen actieve klantenkaart gevonden."},{status:404})}
}
