import { NextResponse } from "next/server";
import { requireManager } from "@/lib/admin";
import { prisma } from "@/lib/db";

export async function GET() {
  const session = await requireManager();
  if (!session) return NextResponse.json({ error: "Geen toegang" }, { status: 403 });
  const products = await prisma.product.findMany({
    select: { id: true, name: true, active: true, categoryId: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(products);
}
