import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { getCustomerSession } from "@/lib/customer-auth";
import { makeGiftCard } from "@/lib/gift-cards";
import { createGiftCardPayment, getMolliePayment } from "@/lib/mollie";
import { applyGiftPayment } from "@/lib/gift-payment";
import { sendGiftCardEmail } from "@/lib/email";
import { GIFT_MIN_CENTS,GIFT_MAX_CENTS } from "@/lib/gift-card-rules";
const schema=z.object({
 requestKey:z.string().uuid(),source:z.enum(["POS","ONLINE"]),amountCents:z.number().int().min(GIFT_MIN_CENTS).max(GIFT_MAX_CENTS),
 recipientEmail:z.string().trim().email().max(254),recipientName:z.string().trim().max(120).optional(),
 paymentMethod:z.enum(["CASH","CARD"]).optional(),paymentConfirmed:z.literal(true).optional()
});
export async function POST(req:Request){
 const data=schema.safeParse(await req.json().catch(()=>null));
 if(!data.success)return NextResponse.json({error:"Controleer het bedrag en e-mailadres."},{status:400});
 const p=data.data;
 try{
  if(p.source==="POS"){
   const session=await getSession();
   if(!session)return NextResponse.json({error:"Niet ingelogd."},{status:401});
   if(!p.paymentMethod||!p.paymentConfirmed)throw new Error("Bevestig eerst dat de betaling is ontvangen.");
   const card=await makeGiftCard({...p,source:"POS",staffId:session.userId});
   if(card.status!=="ACTIVE")throw new Error("Deze cadeaubon is niet actief.");
   const emailSent=await sendGiftCardEmail(card.id).catch(()=>false);
   return NextResponse.json({ok:true,id:card.id,emailSent});
  }
  const customer=await getCustomerSession();
  if(!customer)return NextResponse.json({error:"Log eerst in."},{status:401});
  const card=await makeGiftCard({source:"ONLINE",requestKey:p.requestKey,amountCents:p.amountCents,recipientEmail:p.recipientEmail,recipientName:p.recipientName,customerId:customer.customerId});
  if(card.paidAt)return NextResponse.json({checkoutUrl:`/cadeaubon/${card.id}`});
  if(card.status==="FAILED")throw new Error("Deze betaling is beëindigd. Start een nieuwe aankoop.");
  const payment=card.providerPaymentId?await getMolliePayment(card.providerPaymentId):await createGiftCardPayment({id:card.id,amount:(card.amountCents/100).toFixed(2)});
  const updated=await applyGiftPayment(payment);
  if(updated.paidAt)return NextResponse.json({checkoutUrl:`/cadeaubon/${card.id}`});
  const checkoutUrl=payment._links?.checkout?.href||updated.checkoutUrl;
  if(!checkoutUrl||updated.status==="FAILED")throw new Error("Betaling is niet beschikbaar.");
  return NextResponse.json({checkoutUrl});
 }catch(e){console.error("Gift purchase failed",e instanceof Error?e.name:"unknown");return NextResponse.json({error:"Cadeaubon kon niet worden verwerkt. Probeer dezelfde aanvraag opnieuw of neem contact op met de winkel."},{status:400});}
}
