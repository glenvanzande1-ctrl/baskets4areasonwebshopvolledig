import {getSession} from "@/lib/auth";
import {prisma} from "@/lib/db";
export async function GET(){
 const s=await getSession();if(!s||s.role==="CASHIER")return new Response("Geen toegang",{status:403});
 const cards=await prisma.giftCard.findMany({orderBy:{createdAt:"asc"},select:{codeLast4:true,source:true,paymentMethod:true,status:true,amountCents:true,balanceCents:true,reservedCents:true,paidAt:true,expiresAt:true}});
 const rows=[["Code (laatste 4)","Kanaal","Betaalwijze","Status","Uitgegeven EUR","Saldo EUR","Gereserveerd EUR","Betaald op","Vervalt op"],...cards.map(c=>[c.codeLast4,c.source,c.paymentMethod||"",c.status,(c.amountCents/100).toFixed(2),(c.balanceCents/100).toFixed(2),(c.reservedCents/100).toFixed(2),c.paidAt?.toISOString()||"",c.expiresAt?.toISOString()||""])];
 const csv=rows.map(row=>row.map(v=>'"'+v.replace(/"/g,'""')+'"').join(";")).join("\r\n");
 return new Response("\uFEFF"+csv,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":"attachment; filename=cadeaubonnen.csv","Cache-Control":"no-store"}});
}
