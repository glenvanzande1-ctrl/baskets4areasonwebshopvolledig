import StoreFooter from "@/components/StoreFooter";
import StoreHeader from "@/components/StoreHeader";
import GiftCardPurchase from "@/components/GiftCardPurchase";
import {getCustomerSession} from "@/lib/customer-auth";
import {formatGiftCents} from "@/lib/gift-card-rules";
import {prisma} from "@/lib/db";
export default async function Page(){
 const session=await getCustomerSession();const customer=session?await prisma.customer.findUnique({where:{id:session.customerId},select:{email:true}}):null;
 const purchases=customer&&session?await prisma.giftCard.findMany({where:{customerId:session.customerId,source:"ONLINE"},select:{id:true,amountCents:true,status:true,paidAt:true,createdAt:true},orderBy:{createdAt:"desc"},take:20}):[];
 return <><StoreHeader/><main className="store-main gift-shop-layout"><section className="gift-visual"><span>BASKETS4AREASON</span><h1>Cadeaubon</h1><p>Een cadeau naar keuze.</p><div className="gift-visual-card"><small>BASKETS4AREASON</small><strong>Cadeaubon</strong><span>Vrij bedrag · 1 jaar geldig</span></div></section><section className="gift-purchase-panel"><h2>Stel je cadeaubon samen</h2><p className="muted">De code wordt na betaling per e-mail verstuurd en is online en in onze winkel in Zele te gebruiken.</p>{customer?<GiftCardPurchase source="ONLINE" email={customer.email}/>:<><p>Log in om je cadeaubon te kopen.</p><a className="btn" href="/account/login?next=/cadeaubon">Inloggen</a> <a className="link" href="/account/registreren?next=/cadeaubon">Account aanmaken</a></>}</section>{purchases.length>0&&<section className="gift-purchase-history"><h2>Mijn cadeaubonaankopen</h2>{purchases.map(c=><div className="summary-line" key={c.id}><span>{formatGiftCents(c.amountCents)}<small>{c.createdAt.toLocaleDateString("nl-BE")} · {c.paidAt?"Betaald":c.status==="FAILED"?"Betaling beëindigd":"In afwachting"}</small></span><a className="link" href={`/cadeaubon/${c.id}`}>Bekijk aankoop</a></div>)}</section>}</main><StoreFooter/></>;
}
