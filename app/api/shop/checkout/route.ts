import {businessCustomerSchema} from "@/lib/business-customer";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCustomerSession } from "@/lib/customer-auth";
import { readCart } from "@/lib/cart";
import { createPendingOrder, notifyPaidOrder, applyMollieStatus } from "@/lib/orders";
import { createMolliePayment, getMolliePayment } from "@/lib/mollie";
import { prisma } from "@/lib/db";
import {scheduleWalletSync} from "@/lib/google-wallet";
import { isGiftCode } from "@/lib/gift-cards";
const schema=z.object({
 businessDetails:businessCustomerSchema.nullable().optional(),
 fulfillmentMethod:z.enum(["PICKUP","DELIVERY"]).default("PICKUP"),
 discountCode:z.string().max(100).optional(),giftCode:z.string().max(100).optional(),expectedGiftCents:z.number().int().nonnegative().optional(),checkoutKey:z.string().uuid().optional(),redeemLoyalty:z.boolean().optional(),expectedLoyaltyCents:z.number().int().positive().optional(),
 shipping:z.object({street:z.string(),houseNumber:z.string(),box:z.string().optional(),postalCode:z.string(),city:z.string(),country:z.string().optional()}).optional()
});
export async function POST(req:Request){
 const session=await getCustomerSession();if(!session)return NextResponse.json({error:"Log eerst in."},{status:401});
 const parsed=schema.safeParse(await req.json().catch(()=>({})));if(!parsed.success)return NextResponse.json({error:"Controleer de lever- en facturatiegegevens (inclusief BTW-nummer)."},{status:400});
 const options=parsed.data;
 // A voucher is payment, never a discount.
 if(isGiftCode(options.discountCode)){if(options.giftCode&&options.giftCode!==options.discountCode)return NextResponse.json({error:"Gebruik één cadeaubon."},{status:400});options.giftCode=options.discountCode;options.discountCode=undefined;}
 let order:null|Awaited<ReturnType<typeof createPendingOrder>>=null;
 try{
  const previous=options.checkoutKey?await prisma.order.findUnique({where:{checkoutKey:options.checkoutKey},include:{items:true}}):null;
  if(previous){if(previous.customerId!==session.customerId)throw new Error("Ongeldige afrekenaanvraag.");order=previous;}
  else{
   const cart=await readCart();if(!cart||!cart.items.length)throw new Error("Je winkelmand is leeg.");
   const card=await prisma.loyaltyCard.findUnique({where:{customerId:session.customerId},select:{id:true,active:true}});
   order=await createPendingOrder(session.customerId,cart.id,{...options,loyaltyCardId:card?.active?card.id:undefined});
   if(order.loyaltyCardId)scheduleWalletSync(order.loyaltyCardId);
  }
  const statusUrl=`/bestelling/${encodeURIComponent(order.orderNumber)}`;
  if(order.paidAt){await notifyPaidOrder(order.id);return NextResponse.json({checkoutUrl:statusUrl,orderNumber:order.orderNumber});}
  if(order.status!=="PENDING_PAYMENT")return NextResponse.json({error:"Deze betaling is beëindigd. Vernieuw de checkout."},{status:400});
  const amountCents=Math.round(Number(order.total)*100)-order.giftPaidCents;
  if(amountCents<=0)throw new Error("Ongeldig te betalen bedrag.");
  const payment=await prisma.payment.findFirst({where:{orderId:order.id},orderBy:{createdAt:"desc"}});
  const mp=payment?await getMolliePayment(payment.providerPaymentId):await createMolliePayment({orderId:order.id,orderNumber:order.orderNumber,amount:(amountCents/100).toFixed(2)});
  // applyMollieStatus can safely create the record if a webhook arrived before this response.
  await applyMollieStatus(mp);
  if(["paid","failed","canceled","expired"].includes(mp.status))return NextResponse.json({checkoutUrl:statusUrl,orderNumber:order.orderNumber});
  const checkoutUrl=mp._links?.checkout?.href||payment?.checkoutUrl;if(!checkoutUrl)throw new Error("Mollie gaf geen checkout-URL terug.");
  return NextResponse.json({checkoutUrl,orderNumber:order.orderNumber});
 }catch(e){
  // Do not release money/stock on an ambiguous provider/network failure: retry the
  // same checkoutKey with Mollie's idempotency key or reconcile the provider status.
  if(order)return NextResponse.json({error:"Betaling nog niet bevestigd. Probeer dezelfde aanvraag opnieuw; maak geen tweede betaling.",orderNumber:order.orderNumber},{status:503});
  return NextResponse.json({error:e instanceof Error?e.message:"Betaling kon niet gestart worden."},{status:400});
 }
}
