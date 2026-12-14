import StoreHeader from "@/components/StoreHeader";
import StoreFooter from "@/components/StoreFooter";
import LoyaltySignup from "@/components/LoyaltySignup";
import {loyaltyRules} from "@/lib/loyalty";
export default async function Page(){
 const r=await loyaltyRules();
 return <><StoreHeader/><main className="store-main loyalty-join"><section className="loyalty-intro"><span className="eyebrow">Baskets4areason</span><h1>Jouw digitale klantenkaart</h1><p>Spaar bij je aankopen, in onze winkel en online. Geen aparte app nodig.</p><div className="loyalty-demo"><strong>BASKETS4AREASON</strong><h2>{r.pointsPerEuro} {r.pointsPerEuro===1?"punt":"punten"} per € 1</h2><p>{r.rewardPoints} punten = € {(r.rewardCents/100).toFixed(2).replace(".",",")} korting</p><p>Bewaar je kaart op je telefoon.</p></div></section><section className="auth-card"><h2>Vraag je kaart aan of vind je kaart terug</h2>{r.enabled?<LoyaltySignup/>:<p>Het spaarprogramma is tijdelijk gepauzeerd.</p>}</section></main><StoreFooter/></>
}
