import {redirect} from "next/navigation";
import {requireManager} from "@/lib/admin";
import {prisma} from "@/lib/db";
import {loyaltyRules} from "@/lib/loyalty";
import {googleConfig} from "@/lib/google-wallet";
import LoyaltyAdmin from "@/components/LoyaltyAdmin";
export default async function Page(){
 if(!await requireManager())redirect("/login?next=/admin/klantenkaarten");
 const [rules,cards]=await Promise.all([loyaltyRules(),prisma.loyaltyCard.findMany({orderBy:{createdAt:"desc"},select:{id:true,email:true,name:true,cardCode:true,points:true,active:true,verifiedAt:true,customerId:true,walletCreatedAt:true,walletSyncPending:true,activities:{take:12,orderBy:{createdAt:"desc"},select:{delta:true,reason:true,sourceId:true,createdAt:true}}}})]);
 return <main className="admin-shell"><section className="admin-card"><div className="topbar"><div><a className="back" href="/admin">← Beheer</a><h1>Klantenkaarten</h1></div><a className="btn secondary" href="/klantenkaart">Inschrijfpagina openen</a></div><LoyaltyAdmin rules={{enabled:rules.enabled,pointsPerEuro:rules.pointsPerEuro,rewardPoints:rules.rewardPoints,rewardCents:rules.rewardCents}} google={!!googleConfig()} cards={cards.map(c=>({...c,verifiedAt:c.verifiedAt?.toISOString()||null,walletCreatedAt:c.walletCreatedAt?.toISOString()||null,activities:c.activities.map(a=>({...a,createdAt:a.createdAt.toISOString()}))}))}/></section></main>
}
