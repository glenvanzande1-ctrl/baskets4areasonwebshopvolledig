import {NextResponse,after} from "next/server";
import {confirmCard,sendPermanentCardLink} from "@/lib/loyalty";
import {getCustomerSession} from "@/lib/customer-auth";
export async function POST(req:Request){
 try{const b=await req.json();const token=await confirmCard(typeof b.token==="string"?b.token:"",await getCustomerSession());if(!token)return NextResponse.json({error:"Deze link is verlopen, gebruikt of de kaart is geblokkeerd. Vraag een nieuwe link aan."},{status:400});after(()=>sendPermanentCardLink(token,b.token));return NextResponse.json({url:"/klantenkaart/"+token})}
 catch{return NextResponse.json({error:"Bevestigen lukt niet. Probeer opnieuw."},{status:503})}
}
