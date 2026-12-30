import type { Prisma } from "@prisma/client";

export async function hasPendingSumupVariants(tx: Prisma.TransactionClient, ids:string[]) {
  if (!ids.length) return false;
  return !!await tx.posSumUpAttempt.findFirst({where:{activeReader:{not:null},OR:ids.map(variantId=>({quote:{path:["lines"],array_contains:[{variantId}]}}))},select:{id:true}});
}

/** Run inside a serializable Prisma transaction. No external storage calls here. */
export async function deleteProductRecord(tx: Prisma.TransactionClient, id: string, userId: string) {
  const product = await tx.product.findUnique({
    where: { id },
    select: { name: true, slug: true, images: { select: { storagePath: true, originalStoragePath: true } }, variants:{select:{id:true}} },
  });
  if (!product) throw new Error("NOT_FOUND");
  // Even an unlimited article can be part of an unpaid/unfulfilled order.
  const [reservation, reservedStock, openOrder, pendingSumup] = await Promise.all([
    tx.inventoryReservation.findFirst({ where: { status:"ACTIVE", variant:{ productId:id } }, select:{ id:true } }),
    tx.inventoryStock.findFirst({ where: { reserved:{ gt:0 }, variant:{ productId:id } }, select:{ id:true } }),
    tx.orderItem.findFirst({
      where: { variant:{ productId:id }, order:{ status:{ in:["PENDING_PAYMENT","PAID","PROCESSING","READY_FOR_PICKUP","SHIPPED"] } } },
      select: { id:true },
    }),
    hasPendingSumupVariants(tx,product.variants.map(v=>v.id)),
  ]);
  if (reservation || reservedStock || openOrder || pendingSumup) throw new Error("PRODUCT_IN_USE");

  // ProductImage.storagePath records owned files; never delete externally linked images
  // or a stored file still associated with a different product.
  const candidates = [...new Set(product.images.flatMap(image => [image.storagePath, image.originalStoragePath].filter((path): path is string => !!path)))];
  const shared = candidates.length ? await tx.productImage.findMany({
    where: { productId:{ not:id }, OR:[{ storagePath:{ in:candidates } }, { originalStoragePath:{ in:candidates } }] },
    select:{ storagePath:true, originalStoragePath:true },
  }) : [];
  const sharedPaths = new Set(shared.flatMap(image=>[image.storagePath,image.originalStoragePath]));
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
