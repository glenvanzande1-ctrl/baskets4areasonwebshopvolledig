import StoreFooter from "@/components/StoreFooter";
import CustomerProfileForm from "@/components/CustomerProfileForm";
import {businessDetails} from "@/lib/business-customer";
import {redirect} from "next/navigation";
import StoreHeader from "@/components/StoreHeader";
import LoyaltyScanCodes from "@/components/LoyaltyScanCodes";
import {getCustomerSession} from "@/lib/customer-auth";
import {prisma} from "@/lib/db";
import {loyaltyRules} from "@/lib/loyalty";
import {accountLoyalty} from "@/lib/account-loyalty";

export const dynamic="force-dynamic";
export const metadata={title:"Mijn account – Baskets4areason",robots:{index:false,follow:false},referrer:"no-referrer" as const};

export default async function Account(){
 const session=await getCustomerSession();
 if(!session)redirect("/account/login");
 const c=await prisma.customer.findUnique({where:{id:session.customerId},select:{id:true,firstName:true,lastName:true,email:true,phone:true,businessDetails:true,active:true}});
 if(!c||c.active===false)redirect("/account/login");
 const [card,rules]=await Promise.all([accountLoyalty(c.id),loyaltyRules()]);
 const active=card.status==="active"&&rules.enabled;
 return <><StoreHeader/><main className="store-main narrow">
  <span className="eyebrow">Mijn account</span><h1>Welkom, {c.firstName}</h1>
  {active&&card.status==="active"?
   <section className="loyalty-digital" aria-labelledby="account-loyalty-title" style={{gridTemplateColumns:"repeat(auto-fit,minmax(min(100%,260px),1fr))",alignItems:"center",gap:24,margin:"24px 0"}}>
    <div style={{display:"grid",gap:12,minWidth:0}}>
     <span className="loyalty-brand">BASKETS4AREASON</span>
     <h2 id="account-loyalty-title">Mijn klantenkaart</h2>
     <div className="loyalty-points">{card.points}<small> spaarpunten</small></div>
     <div className="loyalty-progress" role="progressbar" aria-label="Voortgang naar beloning" aria-valuemin={0} aria-valuemax={Math.max(1,rules.rewardPoints)} aria-valuenow={Math.min(card.points,Math.max(1,rules.rewardPoints))}><div style={{width:Math.min(100,card.points/Math.max(1,rules.rewardPoints)*100)+"%"}}/></div>
     <p>{card.points>=rules.rewardPoints?"Je beloning is beschikbaar!":"Nog "+(rules.rewardPoints-card.points)+" punten tot je beloning."}</p>
     <p>{rules.rewardPoints} punten = € {(rules.rewardCents/100).toFixed(2).replace(".",",")} korting</p>
     <a className="btn secondary" href={"/klantenkaart/"+card.webToken} style={{justifySelf:"start",maxWidth:"100%",whiteSpace:"normal"}}>Bekijk kaart en puntenhistoriek</a>
    </div>
    <LoyaltyScanCodes code={card.code}/>
   </section>
  :<section className="tile" style={{margin:"24px 0"}} aria-labelledby="account-loyalty-title">
    <h2 id="account-loyalty-title" style={{marginTop:0}}>Mijn klantenkaart</h2>
    {!rules.enabled?<p>Het spaarprogramma is tijdelijk gepauzeerd.</p>:card.status==="unavailable"?<p>Je gekoppelde klantenkaart is niet beschikbaar. Neem contact op met de winkel.</p>:<>
     <p>Vraag een kaart aan of koppel je bestaande klantenkaart om je QR-code en puntensaldo hier te zien.</p>
     <p className="muted small">Gebruik hetzelfde e-mailadres als je webshopaccount en open de bevestigingslink terwijl je ingelogd bent.</p>
     <a className="btn" href="/klantenkaart">Klantenkaart aanvragen of koppelen</a>
    </>}
   </section>}
  <CustomerProfileForm profile={{firstName:c.firstName,lastName:c.lastName,email:c.email,phone:c.phone,businessDetails:businessDetails(c.businessDetails)}}/>
  <div className="account-grid">
   <a className="tile" href="/account/bestellingen"><strong>Bestellingen</strong><p>Bekijk je bestellingen en betaalstatus →</p></a>
  </div>
  <form action="/api/customer/logout" method="post"><button className="btn secondary">Uitloggen</button></form>
 </main><StoreFooter/></>;
}
