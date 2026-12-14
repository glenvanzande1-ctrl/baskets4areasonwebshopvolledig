import {NextResponse} from "next/server";
import {unsubscribe,validToken} from "@/lib/newsletter";
export async function POST(req:Request){
 try{const t=new URL(req.url).searchParams.get("token")||(await req.json()).token;
 if(!validToken(t))return NextResponse.json({error:"Ongeldige link."},{status:400});
 await unsubscribe({unsubscribeToken:t});return NextResponse.json({ok:true});
 }catch{return NextResponse.json({error:"Probeer het later opnieuw."},{status:503})}
}
