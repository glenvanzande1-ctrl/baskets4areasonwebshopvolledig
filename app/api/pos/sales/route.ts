import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { createPosSale } from "@/lib/pos";
import { MAX_MANUAL_CENTS, MAX_QUANTITY, MAX_SALE_CENTS } from "@/lib/pos-amounts";

const schema = z.object({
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
  giftCode:z.string().max(100).optional(),
  expectedGiftCents:z.number().int().nonnegative().optional(),
  cashReceived: z.number().finite().nonnegative().max(MAX_SALE_CENTS / 100).optional().nullable(),
  note: z.string().max(300).optional().nullable(),
});

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Niet ingelogd." }, { status: 401 });
  try {
    const body = schema.parse(await request.json());
    const sale = await createPosSale({ userId: session.userId, ...body });
    return NextResponse.json({ ok: true, saleNumber: sale.saleNumber, saleId: sale.id });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Verkoop opslaan mislukt." }, { status: 400 });
  }
}
