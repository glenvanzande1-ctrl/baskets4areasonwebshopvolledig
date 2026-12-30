import { NextResponse } from "next/server";
import sharp from "sharp";
import { prisma } from "@/lib/db";
import { requireManager } from "@/lib/admin";
import { ensureProductImageBucket, PRODUCT_IMAGE_BUCKET } from "@/lib/supabase-storage";
import { removeUnusedPhotoPaths } from "@/lib/product-photo-storage";

type Context = { params: Promise<{ id: string; imageId: string }> };
const reply = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request, { params }: Context) {
  const session = await requireManager();
  if (!session) return reply("Geen toegang.", 403);
  const { id, imageId } = await params;
  let newPath: string | null = null;
  try {
    const form = await req.formData();
    const file = form.get("file");
    const expectedUrl = form.get("expectedUrl");
    if (!(file instanceof File) || file.type !== "image/webp" || file.size > 2 * 1024 * 1024 || typeof expectedUrl !== "string") return reply("Ongeldige foto.", 400);
    const image = await prisma.productImage.findFirst({ where: { id: imageId, productId: id } });
    if (!image) return reply("Foto niet gevonden.", 404);
    if (image.url !== expectedUrl) return reply("De foto is intussen gewijzigd. Vernieuw de pagina.", 409);
    const buffer = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 4000000 })
      .rotate().flatten({ background: "#ffffff" })
      .resize(1400, 1400, { fit: "contain", background: "#ffffff" }).webp({ quality: 88 }).toBuffer();
    const storage = (await ensureProductImageBucket()).storage.from(PRODUCT_IMAGE_BUCKET);
    const path = id + "/" + crypto.randomUUID() + ".webp";
    const upload = await storage.upload(path, buffer, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
    if (upload.error) throw upload.error;
    newPath = path;
    const url = storage.getPublicUrl(path).data.publicUrl;
    const updated = await prisma.$transaction(async tx => {
      const result = await tx.productImage.updateMany({
        where: { id: imageId, productId: id, url: expectedUrl },
        data: { url, storagePath: path, originalUrl: image.originalUrl ?? image.url,
          originalStoragePath: image.originalUrl ? image.originalStoragePath : image.storagePath },
      });
      if (result.count !== 1) throw new Error("CONFLICT");
      await tx.auditLog.create({ data: { userId: session.userId, action: "PRODUCT_IMAGE_BACKGROUND_EDITED", entityType: "Product", entityId: id, metadata: { imageId } } });
      return tx.productImage.findUniqueOrThrow({ where: { id: imageId } });
    });
    newPath = null;
    if (image.originalUrl) await removeUnusedPhotoPaths([image.storagePath]);
    return NextResponse.json({ image: updated });
  } catch (e) {
    await removeUnusedPhotoPaths([newPath]);
    if (e instanceof Error && e.message === "CONFLICT") return reply("De foto is intussen gewijzigd. Vernieuw de pagina.", 409);
    console.error(e);
    return reply("Witte foto opslaan mislukt. De oorspronkelijke foto blijft behouden.", 500);
  }
}

export async function DELETE(req: Request, { params }: Context) {
  const session = await requireManager();
  if (!session) return reply("Geen toegang.", 403);
  const { id, imageId } = await params;
  try {
    const { expectedUrl } = await req.json();
    if (typeof expectedUrl !== "string") return reply("Ongeldige aanvraag.", 400);
    const image = await prisma.productImage.findFirst({ where: { id: imageId, productId: id } });
    if (!image?.originalUrl) return reply("Geen originele foto beschikbaar.", 404);
    const updated = await prisma.$transaction(async tx => {
      const result = await tx.productImage.updateMany({
        where: { id: imageId, productId: id, url: expectedUrl },
        data: { url: image.originalUrl!, storagePath: image.originalStoragePath, originalUrl: null, originalStoragePath: null },
      });
      if (result.count !== 1) throw new Error("CONFLICT");
      await tx.auditLog.create({ data: { userId: session.userId, action: "PRODUCT_IMAGE_BACKGROUND_RESTORED", entityType: "Product", entityId: id, metadata: { imageId } } });
      return tx.productImage.findUniqueOrThrow({ where: { id: imageId } });
    });
    await removeUnusedPhotoPaths([image.storagePath]);
    return NextResponse.json({ image: updated });
  } catch (e) {
    if (e instanceof Error && e.message === "CONFLICT") return reply("De foto is intussen gewijzigd. Vernieuw de pagina.", 409);
    console.error(e);
    return reply("Origineel herstellen mislukt.", 500);
  }
}
