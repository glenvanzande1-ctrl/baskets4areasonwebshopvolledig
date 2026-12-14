import {NextResponse} from "next/server";
import {confirm} from "@/lib/newsletter";
export async function POST(req:Request){
 try{const b=await req.json();return NextResponse.json({ok:await confirm(b.token)})}
 catch{return NextResponse.json({error:"Probeer het later opnieuw."},{status:503})}
}
