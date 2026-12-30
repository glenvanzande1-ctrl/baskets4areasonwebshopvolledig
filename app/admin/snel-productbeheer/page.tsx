import { redirect } from "next/navigation";
import { requireManager } from "@/lib/admin";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/db";
import QuickProductPortal from "@/components/QuickProductPortal";
import type { QuickProduct } from "@/components/QuickProductPortal";

export const dynamic = "force-dynamic";

export default async function QuickProductsPage() {
  const session = await requireManager();
  if (!session) {
    if (await getSession()) redirect("/pos");
    redirect("/login?next=/admin/snel-productbeheer");
  }
  const location = await prisma.inventoryLocation.findFirst({ where: { active: true }, orderBy: [{ isDefault: "desc" }, { name: "asc" }] });
  const [products, categories, taxRates] = await Promise.all([
    prisma.product.findMany({ orderBy: { name: "asc" }, include: { category: true, images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: { createdAt: "asc" }, include: { inventoryStocks: { where: { locationId: location?.id ?? "__none__" } }, taxRate: true } } } }),
    prisma.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, active:true } }),
    prisma.taxRate.findMany({ where: { active: true }, orderBy: { percentage: "asc" }, select: { id: true, name: true, percentage: true } }),
  ]);
  const data: QuickProduct[] = products.map(p => ({
    id: p.id, name: p.name, description: p.description ?? "", active: p.active, categoryId: p.categoryId, categoryName: p.category?.name ?? "",categoryActive:p.category?.active??true,
    slug: p.slug, images: p.images.map(({ id, url, sortOrder, altText, originalUrl }) => ({ id, url, sortOrder, altText, originalUrl })),
    variants: p.variants.map(v => ({
      id: v.id, sku: v.sku, barcode: v.barcode ?? "", name: [v.color, v.size, v.weightGrams ? `${v.weightGrams} g` : ""].filter(Boolean).join(" · ") || "Standaard",
      price: v.price.toFixed(2), taxRateId: v.taxRateId, taxName: `${v.taxRate.name} (${v.taxRate.percentage}%)`, active: v.active, trackInventory: v.trackInventory,
      onHand: v.inventoryStocks[0]?.onHand ?? 0, reserved: v.inventoryStocks[0]?.reserved ?? 0, minStock: v.inventoryStocks[0]?.minStock ?? 0,
    })),
  }));
  return <QuickProductPortal products={data} categories={categories.map(c=>({id:c.id,name:c.name+(c.active?"":" (verborgen webshop)")}))} taxRates={taxRates.map(t => ({ ...t, percentage: t.percentage.toString() }))} location={location ? { id: location.id, name: location.name } : null} />;
}
