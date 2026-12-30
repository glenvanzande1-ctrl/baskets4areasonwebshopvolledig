import { prisma } from "@/lib/db";
import { getStorageAdmin, PRODUCT_IMAGE_BUCKET } from "@/lib/supabase-storage";

/** Best-effort cleanup after database commit; never remove a referenced image. */
export async function removeUnusedPhotoPaths(paths: (string | null | undefined)[]) {
  for (const path of new Set(paths.filter((p): p is string => !!p))) {
    try {
      const used = await prisma.productImage.findFirst({
        where: { OR: [{ storagePath: path }, { originalStoragePath: path }] },
        select: { id: true },
      });
      if (!used) {
        const { error } = await getStorageAdmin().storage.from(PRODUCT_IMAGE_BUCKET).remove([path]);
        if (error) console.error("Productfoto opruimen mislukt", error);
      }
    } catch (error) { console.error("Productfoto opruimen mislukt", error); }
  }
}
