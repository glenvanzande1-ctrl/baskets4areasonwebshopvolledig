import StoreFooter from "@/components/StoreFooter";
import {notFound} from "next/navigation";
import {getCustomerSession} from "@/lib/customer-auth";
import {prisma} from "@/lib/db";
import ResumePayment from "@/components/ResumePayment";
import StoreHeader from "@/components/StoreHeader";
import {getMolliePayment} from "@/lib/mollie";
import {applyGiftPayment} from "@/lib/gift-payment";
import {formatGiftCents} from "@/lib/gift-card-rules";
export default async function Page({params}:{params:Promise<{id:string}>}){
 const session=await getCustomerSession(),{id}=await params;
 if(!session)notFound();
 let card=await prisma.giftCard.findUnique({where:{id}});
 if(!card||card.customerId!==session.customerId||card.source!=="ONLINE")notFound();
 if(!card.paidAt&&card.providerPaymentId){try{card=await applyGiftPayment(await getMolliePayment(card.providerPaymentId));}catch{}}
 return <><StoreHeader/><main className="store-main narrow"><h1>Cadeaubon {card.paidAt?"betaald":card.status==="FAILED"?"niet betaald":"in afwachting"}</h1><p>{formatGiftCents(card.amountCents)}</p>{card.paidAt?<p className="success-box">{card.emailSentAt?"De code is per e-mail verstuurd.":"De betaling is ontvangen. Als je geen mail ontvangt, neem contact op met de winkel."}</p>:card.status==="FAILED"?<p>De betaling is niet voltooid. Je cadeaubon is niet geactiveerd.</p>:<><p>Je cadeaubon wordt pas na bevestigde betaling actief.</p><a className="btn secondary" href={`/cadeaubon/${id}`}>Status vernieuwen</a></>}{!card.paidAt&&card.status==="PENDING"&&<ResumePayment gift={{requestKey:card.requestKey,amountCents:card.amountCents,recipientEmail:card.recipientEmail,recipientName:card.recipientName}}/>}<p><a className="link" href="/cadeaubon">← Cadeaubonnen</a></p></main><StoreFooter/></>;
}
