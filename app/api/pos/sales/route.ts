import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Prisma } from "@prisma/client";
import { createPosSale } from "@/lib/pos";
import { MAX_MANUAL_CENTS, MAX_QUANTITY, MAX_SALE_CENTS } from "@/lib/pos-amounts";

const schema = z.object({
  requestKey:z.string().uuid().optional(),
  items: z.array(z.union([
    z.object({ variantId: z.string().min(1), quantity: z.number().int().positive().max(MAX_QUANTITY) }).strict(),
    z.object({
      manual: z.literal(true),
      priceCents: z.number().int().positive().max(MAX_MANUAL_CENTS),
      taxRateId: z.string().min(1),
      description: z.string().trim().max(160).optional(),
      quantity: z.number().int().positive().max(MAX_QUANTITY),
    }).strict(),
  ])).min(1).max(500),
  paymentMethod: z.enum(["CASH", "CARD", "GIFT_CARD"]),
  loyaltyCode:z.string().max(40).optional(),
  redeemLoyalty:z.boolean().optional(),
  expectedLoyaltyCents:z.number().int().positive().optional(),
  giftCode:z.string().max(100).optional(),
  expectedGiftCents:z.number().int().nonnegative().optional(),
  cashReceived: z.number().finite().nonnegative().max(MAX_SALE_CENTS / 100).optional().nullable(),
  note: z.string().max(300).optional().nullable(),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Niet ingelogd." }, { status: 401 });
  let key:string|undefined;
  try {
    const body = schema.parse(await request.json());key=body.requestKey;
    const sale = await createPosSale({ userId: session.userId, ...body });
    return NextResponse.json({ ok: true, saleNumber: sale.saleNumber, saleId: sale.id });
  } catch (error) {
    if(key){
      try{const existing=await prisma.posSale.findUnique({where:{requestKey:key},select:{id:true,saleNumber:true,userId:true}});if(existing&&existing.userId===session.userId)return NextResponse.json({ok:true,saleNumber:existing.saleNumber,saleId:existing.id});}
      catch{return NextResponse.json({error:"Verkoopstatus onzeker. Probeer dezelfde verkoop opnieuw."},{status:503})}
    }
    const unknown=error instanceof Prisma.PrismaClientKnownRequestError||error instanceof Prisma.PrismaClientUnknownRequestError||error instanceof Prisma.PrismaClientInitializationError;
    return NextResponse.json({error:unknown?"Databasebewerking niet bevestigd. Probeer dezelfde verkoop opnieuw.":error instanceof Error?error.message:"Verkoop opslaan mislukt."},{status:unknown?503:400});
  }
}
