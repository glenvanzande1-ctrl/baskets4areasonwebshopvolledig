import {businessCustomerSchema} from "@/lib/business-customer";
import { z } from "zod";
import { MAX_MANUAL_CENTS, MAX_QUANTITY, MAX_SALE_CENTS } from "@/lib/pos-amounts";

export const posSaleSchema = z.object({
  businessDetails:businessCustomerSchema.nullable().optional(),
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
  discountCode:z.string().max(100).optional(),
  expectedDiscountCents:z.number().int().positive().max(MAX_SALE_CENTS).optional(),
  giftCode:z.string().max(100).optional(),
  expectedGiftCents:z.number().int().nonnegative().optional(),
  cashReceived: z.number().finite().nonnegative().max(MAX_SALE_CENTS / 100).optional().nullable(),
  note: z.string().max(300).optional().nullable(),
});

