import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
type Db = Pick<Prisma.TransactionClient,"discountCode">;
export async function validateDiscount(code:string|undefined, subtotalCents:number, db:Db=prisma){
 if(!code)return null; const normalized=code.trim().toUpperCase(); if(!normalized)return null;
 const d=await db.discountCode.findUnique({where:{code:normalized}}); if(!d||!d.active)throw new Error("Kortingscode is ongeldig.");
 const now=new Date(); if(d.startsAt&&d.startsAt>now)throw new Error("Deze kortingscode is nog niet geldig."); if(d.endsAt&&d.endsAt<now)throw new Error("Deze kortingscode is verlopen.");
 if(d.maxUses!=null&&d.usedCount+(d.reservedCount??0)>=d.maxUses)throw new Error("Deze kortingscode is gebruikt of gereserveerd voor een lopende betaling.");
 if(d.minOrderAmount!=null&&subtotalCents<Math.round(Number(d.minOrderAmount)*100))throw new Error(`Minimum bestelbedrag voor deze code is € ${Number(d.minOrderAmount).toFixed(2).replace(".",",")}.`);
 let amount=0; if(d.type==="PERCENT") amount=Math.round(subtotalCents*Math.min(Number(d.value),100)/100); else amount=Math.round(Number(d.value)*100); amount=Math.max(0,Math.min(amount,subtotalCents));
 if(amount<=0)throw new Error("Deze kortingscode geeft geen korting op deze verkoop.");
 return {id:d.id,code:d.code,amountCents:amount,usedCount:d.usedCount,reservedCount:d.reservedCount??0};
}
export type DiscountQuote=NonNullable<Awaited<ReturnType<typeof validateDiscount>>>;
/** All callers run in the same serializable transaction as the purchase. */
export async function reserveDiscount(db:Db,d:DiscountQuote|null|undefined){
 if(!d)return;
 const r=await db.discountCode.updateMany({where:{id:d.id,active:true,usedCount:d.usedCount,reservedCount:d.reservedCount},data:{reservedCount:{increment:1}}});
 if(r.count!==1)throw new Error("Kortingscode is intussen gewijzigd of gebruikt. Controleer opnieuw.");
}
export async function settleDiscount(db:Db,id:string|null|undefined,paid:boolean){
 if(!id)return;
 const r=await db.discountCode.updateMany({where:{id,reservedCount:{gt:0}},data:{reservedCount:{decrement:1},...(paid?{usedCount:{increment:1}}:{})}});
 if(r.count!==1)throw new Error("Kortingsreservering inconsistent. Laat de betaling controleren.");
}
