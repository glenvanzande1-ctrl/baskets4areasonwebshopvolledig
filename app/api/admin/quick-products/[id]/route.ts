import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireManager } from "@/lib/admin";
import { quickUpdateSchema } from "@/lib/quick-products";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireManager();
  if (!session) return NextResponse.json({ error: "Geen toegang." }, { status: 403 });
  const { id } = await params;
  const parsed = quickUpdateSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Controleer de gegevens." }, { status: 400 });
  const { variant, ...fields } = parsed.data;
  try {
    const slug = await prisma.$transaction(async tx => {
      const product = await tx.product.findUnique({ where: { id }, select: { slug: true, categoryId: true } });
      if (!product) throw new Error("NOT_FOUND");
      if (fields.categoryId && fields.categoryId !== product.categoryId && !await tx.category.findFirst({ where: { id: fields.categoryId, active: true } })) throw new Error("CATEGORY");
      if (variant) {
        const current = await tx.productVariant.findFirst({ where: { id: variant.id, productId: id }, select: { id: true, taxRateId: true } });
        if (!current) throw new Error("VARIANT");
        if (variant.taxRateId !== current.taxRateId && !await tx.taxRate.findFirst({ where: { id: variant.taxRateId, active: true } })) throw new Error("TAX");
        await tx.productVariant.update({ where: { id: variant.id }, data: { price: variant.price, barcode: variant.barcode, taxRateId: variant.taxRateId } });
      }
      // De bestaande URL en overige varianten, SKU's, voorraad en foto's blijven intact.
      if (Object.keys(fields).length) await tx.product.update({ where: { id }, data: fields });
      await tx.auditLog.create({ data: { userId: session.userId, action: "PRODUCT_UPDATED", entityType: "Product", entityId: id, metadata: { source: "quick-products" } } });
      return product.slug;
    });
    for (const path of ["/admin", "/admin/products", "/admin/snel-productbeheer", "/admin/inventory", "/producten", "/", `/product/${slug}`]) revalidatePath(path);
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    const error = e?.message === "NOT_FOUND" ? "Product niet gevonden." : e?.message === "VARIANT" ? "Variant niet gevonden bij dit product." : e?.message === "CATEGORY" ? "Kies een bestaande categorie." : e?.message === "TAX" ? "Kies een actief BTW-tarief." : e?.code === "P2002" ? "Deze barcode bestaat al." : "Wijzigingen opslaan mislukt.";
    return NextResponse.json({ error }, { status: 400 });
  }
}
