import { NextResponse } from "next/server";
import { z } from "zod";
import { requireManager } from "@/lib/admin";
import { prisma } from "@/lib/db";

const schema = z.object({ productIds: z.array(z.string()).default([]) });

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireManager();
  if (!session) return NextResponse.json({ error: "Geen toegang" }, { status: 403 });
  const { id } = await params;
  const category = await prisma.category.findUnique({ where: { id }, select: { id: true, name: true } });
  if (!category) return NextResponse.json({ error: "Categorie niet gevonden." }, { status: 404 });

  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: "Ongeldige productselectie." }, { status: 400 });
  const productIds = [...new Set(parsed.data.productIds)];

  await prisma.$transaction(async (tx) => {
    await tx.product.updateMany({ where: { categoryId: id, id: { notIn: productIds } }, data: { categoryId: null } });
    if (productIds.length) {
      await tx.product.updateMany({ where: { id: { in: productIds } }, data: { categoryId: id } });
    }
    await tx.auditLog.create({
      data: {
        userId: session.userId,
        action: "CATEGORY_PRODUCTS_UPDATED",
        entityType: "Category",
        entityId: id,
        metadata: { category: category.name, productCount: productIds.length },
      },
    });
  });

  return NextResponse.json({ ok: true, productCount: productIds.length });
}
