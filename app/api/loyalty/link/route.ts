import {NextResponse} from "next/server";
import {linkCard,validSecret} from "@/lib/loyalty";
import {getCustomerSession} from "@/lib/customer-auth";
export async function POST(req:Request){
 const customer=await getCustomerSession();if(!customer)return NextResponse.json({error:"Log eerst in op je webshopaccount."},{status:401});
 try{const b=await req.json();if(typeof b.token!=="string"||!validSecret(b.token))throw new Error("Ongeldige kaart.");await linkCard(b.token,customer);return NextResponse.json({ok:true})}
 catch{return NextResponse.json({error:"Koppelen lukt niet. Gebruik hetzelfde e-mailadres als op je klantenkaart."},{status:400})}
}
