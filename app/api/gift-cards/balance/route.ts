import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/customer-auth";
import { getSession } from "@/lib/auth";
import { getGiftBalance } from "@/lib/gift-cards";
import { readCart } from "@/lib/cart";
import { getStoreSettings } from "@/lib/store-settings";
import { validateDiscount } from "@/lib/discounts";
import { giftTender } from "@/lib/gift-card-rules";
import { z } from "zod";
const schema=z.object({code:z.string().trim().min(1).max(100),source:z.enum(["POS","ONLINE"]),method:z.enum(["PICKUP","DELIVERY"]).optional(),discountCode:z.string().max(100).optional()});
export async function POST(req:Request){
 const p=schema.safeParse(await req.json().catch(()=>null));
 if(!p.success)return NextResponse.json({error:"Controleer de cadeauboncode."},{status:400});
 const input=p.data;
 try{
  if(input.source==="POS"?!await getSession():!await getCustomerSession())return NextResponse.json({error:"Log eerst in."},{status:401});
  const gift=await getGiftBalance(input.code);
  if(input.source==="POS")return NextResponse.json({availableCents:gift.available,expiresAt:gift.expiresAt});
  const [cart,settings]=await Promise.all([readCart(),getStoreSettings()]);
  if(!cart?.items.length)throw new Error("Je winkelmand is leeg.");
  const subtotal=cart.items.reduce((s,i)=>s+Math.round(Number(i.variant.price)*100)*i.quantity,0);
  const discount=await validateDiscount(input.discountCode,subtotal);
  const after=subtotal-(discount?.amountCents||0);
  const delivery=input.method==="DELIVERY" && !(settings.freeDeliveryFrom!=null&&after>=Math.round(Number(settings.freeDeliveryFrom)*100))?Math.round(Number(settings.deliveryFee)*100):0;
  const total=after+delivery;
  return NextResponse.json({availableCents:gift.available,appliedCents:giftTender(gift.available,total),totalCents:total,expiresAt:gift.expiresAt});
 }catch(e){return NextResponse.json({error:e instanceof Error?e.message:"Cadeaubon is niet beschikbaar."},{status:400});}
}
