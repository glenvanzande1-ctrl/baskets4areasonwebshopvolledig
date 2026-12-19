import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireManager } from "@/lib/admin";
import { prisma } from "@/lib/db";
import { toSlug } from "@/lib/slug";
import { quickCreateSchema, quickSku } from "@/lib/quick-products";

export async function POST(req: Request) {
  const session = await requireManager();
  if (!session) return NextResponse.json({ error: "Geen toegang." }, { status: 403 });
  const result = quickCreateSchema.safeParse(await req.json().catch(() => null));
  if (!result.success) return NextResponse.json({ error: result.error.issues[0]?.message || "Controleer je invoer." }, { status: 400 });
  const d = result.data;
  try {
    const product = await prisma.$transaction(async tx => {
      // Een retry na een verbroken verbinding mag geen tweede product of voorraadmutatie maken.
      const existing = await tx.product.findUnique({ where: { id: d.requestId }, select: { id: true } });
      if (existing) return existing;
      if (d.categoryId && !await tx.category.findFirst({ where: { id: d.categoryId, active: true } })) throw new Error("CATEGORY");
      if (!await tx.taxRate.findFirst({ where: { id: d.taxRateId, active: true } })) throw new Error("TAX");
      const location = d.trackInventory ? await tx.inventoryLocation.findFirst({ where: { active: true }, orderBy: [{ isDefault: "desc" }, { name: "asc" }] }) : null;
      if (d.trackInventory && !location) throw new Error("LOCATION");
      const base = toSlug(d.name) || "product";
      const slug = await tx.product.findUnique({ where: { slug: base } }) ? `${base}-${d.requestId}` : base;
      const created = await tx.product.create({
        data: { id: d.requestId, name: d.name, slug, description: d.description || null, categoryId: d.categoryId, active: d.active,
          variants: { create: { sku: quickSku(d.requestId), barcode: d.barcode, price: d.price, taxRateId: d.taxRateId, active: true, trackInventory: d.trackInventory } } },
        include: { variants: true },
      });
      if (location) {
        const variantId = created.variants[0].id;
        await tx.inventoryStock.create({ data: { locationId: location.id, variantId, onHand: d.quantity } });
        if (d.quantity > 0) await tx.inventoryMovement.create({ data: { variantId, locationId: location.id, userId: session.userId, type: "ADJUSTMENT_IN", quantity: d.quantity, stockAfter: d.quantity, note: "Beginvoorraad via snel productbeheer" } });
      }
      await tx.auditLog.create({ data: { userId: session.userId, action: "PRODUCT_CREATED", entityType: "Product", entityId: created.id, metadata: { name: d.name, source: "quick-products", initialStock: d.quantity } } });
      return { id: created.id };
    });
    for (const path of ["/admin", "/admin/products", "/admin/snel-productbeheer", "/admin/inventory", "/producten", "/"]) revalidatePath(path);
    return NextResponse.json({ id: product.id });
  } catch (e: any) {
    // Bij twee gelijktijdige requests met dezelfde sleutel kan de tweede een unieke fout krijgen.
    if (e?.code === "P2002") {
      const existing = await prisma.product.findUnique({ where: { id: d.requestId }, select: { id: true } }).catch(() => null);
      if (existing) return NextResponse.json(existing);
    }
    const error = e?.message === "CATEGORY" ? "Kies een bestaande categorie." : e?.message === "TAX" ? "Kies een actief BTW-tarief." : e?.message === "LOCATION" ? "Geen actieve voorraadlocatie. Contacteer de beheerder." : e?.code === "P2002" ? "Deze barcode of productcode bestaat al." : "Product opslaan mislukt. Probeer opnieuw.";
    return NextResponse.json({ error }, { status: 400 });
  }
}
