import {NextResponse} from "next/server";
import {validSecret} from "@/lib/loyalty";
import {prisma} from "@/lib/db";
import {syncWallet} from "@/lib/google-wallet";
export async function POST(req:Request){
 try{const b=await req.json();if(typeof b.token!=="string"||!validSecret(b.token))return NextResponse.json({error:"Ongeldige kaart."},{status:400});
 const c=await prisma.loyaltyCard.findUnique({where:{webToken:b.token}});
 if(!c?.active||!c.verifiedAt)return NextResponse.json({error:"Kaart niet actief."},{status:403});
 const url=await syncWallet(c.id,true);return NextResponse.json({url});
 }catch{return NextResponse.json({error:"Google Wallet is momenteel niet beschikbaar. Je digitale webkaart blijft geldig."},{status:503})}
}
