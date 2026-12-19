import type { Prisma } from "@prisma/client";

/** Run inside a serializable Prisma transaction. No external storage calls here. */
export async function deleteProductRecord(tx: Prisma.TransactionClient, id: string, userId: string) {
  const product = await tx.product.findUnique({
    where: { id },
    select: { name: true, slug: true, images: { select: { storagePath: true } } },
  });
  if (!product) throw new Error("NOT_FOUND");
  // Even an unlimited article can be part of an unpaid/unfulfilled order.
  const [reservation, reservedStock, openOrder] = await Promise.all([
    tx.inventoryReservation.findFirst({ where: { status:"ACTIVE", variant:{ productId:id } }, select:{ id:true } }),
    tx.inventoryStock.findFirst({ where: { reserved:{ gt:0 }, variant:{ productId:id } }, select:{ id:true } }),
    tx.orderItem.findFirst({
      where: { variant:{ productId:id }, order:{ status:{ in:["PENDING_PAYMENT","PAID","PROCESSING","READY_FOR_PICKUP","SHIPPED"] } } },
      select: { id:true },
    }),
  ]);
  if (reservation || reservedStock || openOrder) throw new Error("PRODUCT_IN_USE");

  // ProductImage.storagePath records owned files; never delete externally linked images
  // or a stored file still associated with a different product.
  const candidates = [...new Set(product.images.flatMap(image => image.storagePath ? [image.storagePath] : []))];
  const shared = candidates.length ? await tx.productImage.findMany({
    where: { productId:{ not:id }, storagePath:{ in:candidates } },
    select:{ storagePath:true },
  }) : [];
  const sharedPaths = new Set(shared.map(image=>image.storagePath));
  const paths = candidates.filter(path=>!sharedPaths.has(path));

  // DB cascades remove variants, inventory, movements, cart items and photos.
  // SET NULL preserves previous order, sale and return items with their snapshots.
  await tx.product.delete({ where:{ id } });
  await tx.auditLog.create({ data:{
    userId, action:"PRODUCT_DELETED", entityType:"Product", entityId:id,
    metadata:{ name:product.name, storagePaths:paths },
  } });
  return { name:product.name, slug:product.slug, paths };
}
