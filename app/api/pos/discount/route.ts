import {NextResponse} from "next/server";
import {z} from "zod";
import {getSession} from "@/lib/auth";
import {canAccessPos} from "@/lib/permissions";
import {validateDiscount} from "@/lib/discounts";
import {MAX_SALE_CENTS} from "@/lib/pos-amounts";
const schema=z.object({code:z.string().trim().min(1).max(100),subtotalCents:z.number().int().positive().max(MAX_SALE_CENTS)});
export async function POST(req:Request){
 const session=await getSession();
 if(!session||!canAccessPos(session.role))return NextResponse.json({error:"Geen toegang."},{status:403});
 const p=schema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return NextResponse.json({error:"Vul een kortingscode in en voeg artikelen toe."},{status:400});
 try{const d=await validateDiscount(p.data.code,p.data.subtotalCents);if(d&&d.amountCents>=p.data.subtotalCents)throw new Error("Deze kortingscode kan niet het volledige kassabedrag dekken.");return NextResponse.json({code:d?.code,amountCents:d?.amountCents},{headers:{"Cache-Control":"no-store"}});}
 catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Kortingscode is niet beschikbaar."},{status:400});}
}
