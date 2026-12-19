import { z } from "zod";

const name = z.string().trim().min(2, "Geef een productnaam op.").max(160);
const categoryId = z.string().trim().min(1).nullable();
const description = z.string().trim().max(12000);
const price = z.string().trim().transform(v => v.replace(",", ".")).pipe(
  z.string().regex(/^\d{1,8}(\.\d{1,2})?$/, "Vul een geldige prijs in (maximaal twee decimalen).")
);
const barcode = z.string().trim().max(128).transform(v => v || null);
const taxRateId = z.string().min(1, "Kies een BTW-tarief.");

export const quickCreateSchema = z.object({
  requestId: z.string().uuid(),
  name, categoryId, description, price, barcode, taxRateId,
  trackInventory: z.boolean(),
  quantity: z.number().int().min(0).max(1000000),
  active: z.boolean(),
}).refine(v => v.trackInventory || v.quantity === 0, "Een onbeperkt product heeft geen beginvoorraad.");

export const quickUpdateSchema = z.object({
  name: name.optional(), categoryId: categoryId.optional(), description: description.optional(),
  active: z.boolean().optional(),
  variant: z.object({ id: z.string().min(1), price, barcode, taxRateId }).optional(),
}).refine(v => Object.keys(v).length > 0, "Geen wijzigingen ontvangen.");

export function quickSku(requestId: string) {
  return `B4A-${requestId.replace(/-/g, "").toUpperCase()}`;
}
