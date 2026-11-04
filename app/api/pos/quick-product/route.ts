import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toSlug } from "@/lib/slug";

const createSchema = z.object({
  barcode: z.string().trim().min(6).max(64),
  name: z.string().trim().min(2).max(160),
  price: z.union([z.string(), z.number()]),
  taxRateId: z.string().min(1),
  categoryId: z.string().nullable().optional(),
});

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Niet ingelogd." }, { status: 401 });

  const [taxRates, categories] = await Promise.all([
    prisma.taxRate.findMany({ where: { active: true }, orderBy: { percentage: "asc" } }),
    prisma.category.findMany({ where: { active: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ]);

  return NextResponse.json({
    taxRates: taxRates.map((t) => ({ id: t.id, name: t.name, percentage: Number(t.percentage) })),
    categories: categories.map((c) => ({ id: c.id, name: c.name })),
  });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Niet ingelogd." }, { status: 401 });

  const parsed = createSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Controleer de productgegevens." }, { status: 400 });

  const d = parsed.data;
  const price = Number(String(d.price).replace(",", "."));
  if (!Number.isFinite(price) || price <= 0) return NextResponse.json({ error: "Vul een geldige verkoopprijs in." }, { status: 400 });

  const [existingBarcode, taxRate] = await Promise.all([
    prisma.productVariant.findUnique({ where: { barcode: d.barcode } }),
    prisma.taxRate.findFirst({ where: { id: d.taxRateId, active: true } }),
  ]);
  if (existingBarcode) return NextResponse.json({ error: "Deze barcode bestaat intussen al." }, { status: 409 });
  if (!taxRate) return NextResponse.json({ error: "Ongeldig BTW-tarief." }, { status: 400 });

  if (d.categoryId) {
    const category = await prisma.category.findFirst({ where: { id: d.categoryId, active: true }, select: { id: true } });
    if (!category) return NextResponse.json({ error: "Ongeldige categorie." }, { status: 400 });
  }

  let slug = toSlug(d.name) || `kassa-product-${Date.now()}`;
  if (await prisma.product.findUnique({ where: { slug } })) slug += `-${Date.now().toString().slice(-6)}`;

  let sku = `POS-${d.barcode}`.slice(0, 80);
  if (await prisma.productVariant.findUnique({ where: { sku } })) sku = `POS-${Date.now().toString(36).toUpperCase()}`;

  try {
    const product = await prisma.product.create({
      data: {
        name: d.name,
        slug,
        categoryId: d.categoryId || null,
        active: true,
        variants: {
          create: {
            sku,
            barcode: d.barcode,
            price: String(price.toFixed(2)),
            taxRateId: d.taxRateId,
            active: true,
            trackInventory: false,
          },
        },
      },
      include: { variants: { include: { taxRate: true } } },
    });

    const variant = product.variants[0];
    await prisma.auditLog.create({
      data: {
        userId: session.userId,
        action: "POS_QUICK_PRODUCT_CREATED",
        entityType: "Product",
        entityId: product.id,
        metadata: { name: product.name, barcode: d.barcode, sku },
      },
    });

    revalidatePath("/admin/products");
    revalidatePath("/admin/inventory");
    revalidatePath("/producten");
    revalidatePath("/");

    return NextResponse.json({
      item: {
        id: variant.id,
        productName: product.name,
        label: sku,
        sku,
        barcode: variant.barcode,
        price: Number(variant.price),
        tax: Number(variant.taxRate.percentage),
        available: 999999,
        unlimited: true,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.code === "P2002" ? "Barcode of SKU bestaat al." : "Product kon niet snel worden aangemaakt." }, { status: 400 });
  }
}
