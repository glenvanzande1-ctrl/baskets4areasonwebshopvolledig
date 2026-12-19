import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireManager } from "@/lib/admin";
import { toSlug } from "@/lib/slug";
import { deleteProductRecord, hasPendingSumupVariants } from "@/lib/product-deletion";
import { getStorageAdmin, PRODUCT_IMAGE_BUCKET } from "@/lib/supabase-storage";

const variant = z.object({ id:z.string().optional(), sku:z.string().min(1), barcode:z.string().optional(), color:z.string().optional(), size:z.string().optional(), weightGrams:z.union([z.string(),z.number()]).optional(), price:z.union([z.string(),z.number()]), taxRateId:z.string().min(1), active:z.boolean(), trackInventory:z.boolean().default(false) });
const schema = z.object({ name:z.string().min(2), description:z.string().optional(), categoryId:z.string().nullable().optional(), active:z.boolean(), variants:z.array(variant).min(1) });

export async function PUT(req: Request, { params }: { params: Promise<{ id:string }> }) {
  const session = await requireManager(); if (!session) return NextResponse.json({ error:"Geen toegang." }, { status:403 });
  const { id } = await params; const parsed = schema.safeParse(await req.json()); if (!parsed.success) return NextResponse.json({ error:"Controleer de productgegevens." }, { status:400 });
  const d = parsed.data;
  try {
    await prisma.$transaction(async tx => {
      const current = await tx.product.findUnique({ where:{ id }, include:{ variants:true } }); if (!current) throw new Error("NOT_FOUND");
      let slug = current.name === d.name.trim() ? current.slug : toSlug(d.name); const existing = await tx.product.findFirst({ where:{ slug, NOT:{ id } } }); if (existing) slug += `-${Date.now().toString().slice(-5)}`;
      await tx.product.update({ where:{ id }, data:{ name:d.name.trim(), slug, description:d.description?.trim() || null, categoryId:d.categoryId || null, active:d.active } });
      const incomingIds = d.variants.map(v => v.id).filter(Boolean) as string[];
      const removedIds=current.variants.filter(v=>!incomingIds.includes(v.id)).map(v=>v.id);
      if(removedIds.length && (await hasPendingSumupVariants(tx,removedIds) || await tx.inventoryReservation.findFirst({where:{variantId:{in:removedIds},status:"ACTIVE"}})))throw new Error("PRODUCT_IN_USE");
      await tx.productVariant.deleteMany({ where:{ productId:id, id:{ notIn:incomingIds } } });
      for (const v of d.variants) {
        const data = { sku:v.sku.trim(), barcode:v.barcode?.trim() || null, color:v.color?.trim() || null, size:v.size?.trim() || null, weightGrams:v.weightGrams ? Number(v.weightGrams) : null, price:String(v.price), taxRateId:v.taxRateId, active:v.active, trackInventory:v.trackInventory };
        if (v.id) await tx.productVariant.update({ where:{ id:v.id }, data }); else await tx.productVariant.create({ data:{ ...data, productId:id } });
      }
      await tx.auditLog.create({ data:{ userId:session.userId, action:"PRODUCT_UPDATED", entityType:"Product", entityId:id, metadata:{ name:d.name } } });
    },{isolationLevel:Prisma.TransactionIsolationLevel.Serializable});
    revalidatePath("/admin/products");
    revalidatePath("/admin/inventory");
    revalidatePath("/admin");
    revalidatePath("/producten");
    revalidatePath("/");
    return NextResponse.json({ ok:true });
  } catch (e:any) { return NextResponse.json({ error:e?.message==="PRODUCT_IN_USE"?"Een variant heeft een openstaande betaling of reservering. Rond die eerst af.":e?.code === "P2002" ? "SKU of barcode bestaat al." : "Wijzigen mislukt." }, { status:400 }); }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id:string }> }) {
  const session = await requireManager();
  if (!session) return NextResponse.json({ error:"Geen toegang." }, { status:403 });
  const { id } = await params;
  let deleted: { name: string; slug: string; paths: string[] };
  try {
    deleted = await prisma.$transaction(
      tx => deleteProductRecord(tx, id, session.userId),
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    );
  } catch (e: any) {
    if (e?.message === "NOT_FOUND") return NextResponse.json({ error:"Product niet gevonden. Vernieuw het overzicht." }, { status:404 });
    if (e?.message === "PRODUCT_IN_USE") return NextResponse.json({ error:"Dit product heeft nog een openstaande bestelling, betaling of voorraadreservering. Rond die eerst af of verberg het product tijdelijk." }, { status:409 });
    if (e?.code === "P2034" || e?.code === "P2003") return NextResponse.json({ error:"Het product is intussen gewijzigd of in gebruik. Vernieuw het overzicht en probeer opnieuw." }, { status:409 });
    console.error("Product verwijderen mislukt", e);
    return NextResponse.json({ error:"Product verwijderen mislukt. Er zijn geen foto's uit Storage verwijderd." }, { status:500 });
  }
  // Wis afbeeldingen pas nadat de transactie is geslaagd. Bij een blokkering
  // of databasefout blijven alle productfoto's dus intact.
  let warning: string | undefined;
  if (deleted.paths.length) {
    try {
      const supabase = getStorageAdmin();
      const { error } = await supabase.storage.from(PRODUCT_IMAGE_BUCKET).remove(deleted.paths);
      if (error) throw error;
    } catch (e) {
      console.error("Product verwijderd; foto-opruiming mislukt", id, e);
      warning = "Het product is verwijderd, maar niet alle fotobestanden konden uit de opslag worden gewist. Contacteer de beheerder.";
    }
  }
  for (const path of ["/admin/products","/admin/snel-productbeheer","/admin/inventory","/admin","/producten","/",`/product/${deleted.slug}`]) revalidatePath(path);
  return NextResponse.json({ ok:true, warning });
}
