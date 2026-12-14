import {redirect} from "next/navigation";
import {requireManager} from "@/lib/admin";
import {prisma} from "@/lib/db";
import NewsletterAdmin from "@/components/NewsletterAdmin";
export default async function Page(){
 const staff=await requireManager();if(!staff)redirect("/login?next=/admin/nieuwsbrief");
 const [subs,campaigns]=await Promise.all([
 prisma.newsletterSubscriber.findMany({orderBy:{createdAt:"desc"},select:{id:true,email:true,name:true,status:true,consentSource:true,consentNote:true,consentedAt:true,createdAt:true}}),
 prisma.newsletterCampaign.findMany({orderBy:{createdAt:"desc"},select:{id:true,subject:true,title:true,body:true,imageUrl:true,actionLabel:true,actionUrl:true,status:true,createdAt:true}})
 ]);
 const counts=await prisma.newsletterDelivery.groupBy({by:["campaignId","status"],_count:{_all:true}});
 return <main className="admin-shell"><section className="admin-card"><div className="topbar"><div><a className="back" href="/admin">← Beheer</a><h1>Nieuwsbrief</h1></div></div><NewsletterAdmin staffEmail={staff.email} subscribers={subs.map(s=>({...s,createdAt:s.createdAt.toISOString(),consentedAt:s.consentedAt?.toISOString()||null}))} campaigns={campaigns.map(c=>({...c,createdAt:c.createdAt.toISOString(),counts:Object.fromEntries(counts.filter(n=>n.campaignId===c.id).map(n=>[n.status,n._count._all]))}))}/></section></main>
}
