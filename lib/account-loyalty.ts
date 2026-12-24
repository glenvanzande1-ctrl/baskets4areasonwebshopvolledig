import {prisma} from "@/lib/db";
import type {Prisma} from "@prisma/client";

type AccountCard =
 | {status:"unlinked"}
 | {status:"unavailable"}
 | {status:"active";code:string;points:number;webToken:string};

/** Never look up or link a card by email alone: webshop registration does not verify email.
 * The customer ID must come from the server-validated customer session and existing account.
 */
export async function accountLoyalty(customerId:string,db:Pick<Prisma.TransactionClient,"loyaltyCard">=prisma):Promise<AccountCard>{
 if(!customerId)return {status:"unlinked"};
 const card=await db.loyaltyCard.findUnique({
  where:{customerId},
  select:{customerId:true,active:true,verifiedAt:true,cardCode:true,points:true,webToken:true}
 });
 if(!card||card.customerId!==customerId)return {status:"unlinked"};
 if(!card.active||!card.verifiedAt||!/^B4L-[A-F0-9]{16}$/.test(card.cardCode)||!(/^[a-f0-9]{64}$/.test(card.webToken)))return {status:"unavailable"};
 return {status:"active",code:card.cardCode,points:Math.max(0,card.points),webToken:card.webToken};
}
