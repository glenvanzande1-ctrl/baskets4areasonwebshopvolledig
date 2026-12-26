import type {Prisma} from "@prisma/client";

// Category.active is online visibility only. Products without a category remain
// available; individual product and variant flags retain their original meaning.
export const shopProductWhere:Prisma.ProductWhereInput={
 active:true,
 OR:[{categoryId:null},{category:{is:{active:true}}}]
};
export function isShopProductVisible(product:{active:boolean;category:{active:boolean}|null}){
 return product.active&&product.category?.active!==false;
}
export function isShopVariantVisible(variant:{active:boolean;product:Parameters<typeof isShopProductVisible>[0]}){
 return variant.active&&isShopProductVisible(variant.product);
}
