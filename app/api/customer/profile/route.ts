import {NextResponse} from "next/server";
import {Prisma} from "@prisma/client";
import bcrypt from "bcryptjs";
import {z} from "zod";
import {prisma} from "@/lib/db";
import {getCustomerSession,createCustomerSessionToken,CUSTOMER_SESSION_COOKIE} from "@/lib/customer-auth";
import {businessCustomerSchema} from "@/lib/business-customer";
const schema=z.object({
 firstName:z.string().trim().min(1).max(100),lastName:z.string().trim().min(1).max(100),
 email:z.string().trim().toLowerCase().email().max(254),phone:z.string().trim().max(50),
 currentPassword:z.string().max(256).optional(),businessDetails:businessCustomerSchema.nullable()
});
export async function POST(req:Request){
 const origin=req.headers.get("origin");
 if(req.headers.get("sec-fetch-site")==="cross-site"||(origin&&origin!==new URL(req.url).origin&&origin!==process.env.APP_URL?.replace(/\/$/,"")))return NextResponse.json({error:"Ongeldige herkomst."},{status:403});
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return NextResponse.json({error:"Ongeldige aanvraag."},{status:415});
 const session=await getCustomerSession();if(!session)return NextResponse.json({error:"Log eerst in."},{status:401});
 const p=schema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return NextResponse.json({error:p.error.issues[0]?.message||"Controleer je gegevens."},{status:400});
 const data=p.data;
 const customer=await prisma.customer.findUnique({where:{id:session.customerId}});
 if(!customer?.active)return NextResponse.json({error:"Account niet beschikbaar."},{status:403});
 if(customer.email!==data.email&&(!data.currentPassword||!await bcrypt.compare(data.currentPassword,customer.passwordHash)))return NextResponse.json({error:"Bevestig je huidige wachtwoord om je e-mailadres te wijzigen."},{status:400});
 try{
  const result=await prisma.customer.updateMany({where:{id:customer.id,active:true,email:customer.email,passwordHash:customer.passwordHash},data:{firstName:data.firstName,lastName:data.lastName,email:data.email,phone:data.phone||null,businessDetails:data.businessDetails??Prisma.DbNull}});
  if(result.count!==1)return NextResponse.json({error:"Account intussen gewijzigd. Vernieuw de pagina."},{status:409});
  const token=await createCustomerSessionToken({sub:customer.id,email:data.email});
  const res=NextResponse.json({ok:true});
  res.cookies.set(CUSTOMER_SESSION_COOKIE,token,{httpOnly:true,sameSite:"lax",secure:process.env.NODE_ENV==="production",path:"/",maxAge:60*60*24*30});
  return res;
 }catch(e){
  if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2002")return NextResponse.json({error:"Dit e-mailadres is al in gebruik."},{status:409});
  return NextResponse.json({error:"Gegevens konden niet worden opgeslagen. Probeer opnieuw."},{status:500});
 }
}
