import {redirect} from "next/navigation";
import {getSession} from "@/lib/auth";
import GiftCardPurchase from "@/components/GiftCardPurchase";
export default async function Page(){
 if(!await getSession())redirect("/login?next=/pos/cadeaubon");
 return <main className="pos"><section className="pos-panel gift-purchase-panel"><a className="back" href="/pos">← Terug naar kassa</a><h1>Cadeaubon verkopen</h1><p className="muted">Een aparte verkoop van een digitale cadeaubon. Activeer pas nadat de klant heeft betaald.</p><GiftCardPurchase source="POS"/></section></main>;
}
