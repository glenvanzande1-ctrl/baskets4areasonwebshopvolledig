import { test } from "node:test";
import assert from "node:assert/strict";
import type { Prisma } from "@prisma/client";
import { deleteProductRecord } from "../lib/product-deletion";

function fixture(block: "reservation"|"stock"|"order"|"sumup"|"missing"|null = null) {
  const writes: string[] = [];
  let orderFilter: any, audit: any;
  const tx = {
    product: {
      findUnique: async () => block==="missing" ? null : { name:"Testmand", slug:"testmand", variants:[{id:"v"}], images:[{storagePath:"p/a.webp",originalStoragePath:"p/original.webp"},{storagePath:"p/a.webp",originalStoragePath:"sharedOriginal.webp"},{storagePath:null},{storagePath:"shared.webp"}] },
      delete: async (args:any) => { assert.equal(args.where.id,"p"); writes.push("product.delete"); },
    },
    inventoryReservation: { findFirst: async (args:any) => { assert.deepEqual(args.where,{status:"ACTIVE",variant:{productId:"p"}});return block==="reservation"?{id:"r"}:null; } },
    inventoryStock: { findFirst: async (args:any) => { assert.deepEqual(args.where,{reserved:{gt:0},variant:{productId:"p"}});return block==="stock"?{id:"s"}:null; } },
    orderItem: { findFirst: async (args:any) => { orderFilter=args.where;return block==="order"?{id:"o"}:null; } },
    posSumUpAttempt:{findFirst:async()=>block==="sumup"?{id:"pending"}:null},
    productImage: { findMany: async (args:any) => { assert.equal(args.where.productId.not,"p");return [{storagePath:"shared.webp",originalStoragePath:"sharedOriginal.webp"}]; } },
    auditLog: { create: async (args:any) => { audit=args.data;writes.push("auditLog.create"); } },
  } as unknown as Prisma.TransactionClient;
  return { tx, writes, getOrderFilter:()=>orderFilter, getAudit:()=>audit };
}
test("rejects active reservations, reserved stock, open orders and absent products before writes", async () => {
  for (const block of ["reservation","stock","order","sumup","missing"] as const) {
    const f=fixture(block);
    await assert.rejects(deleteProductRecord(f.tx,"p","admin"),new RegExp(block==="missing"?"NOT_FOUND":"PRODUCT_IN_USE"));
    assert.deepEqual(f.writes,[]);
  }
});
test("deletes only the product, records audit and returns deduplicated non-shared storage paths", async () => {
  const f=fixture();
  const result=await deleteProductRecord(f.tx,"p","admin");
  assert.deepEqual(result,{name:"Testmand",slug:"testmand",paths:["p/a.webp","p/original.webp"]});
  assert.deepEqual(f.writes,["product.delete","auditLog.create"]);
  assert.deepEqual(f.getOrderFilter(),{variant:{productId:"p"},order:{status:{in:["PENDING_PAYMENT","PAID","PROCESSING","READY_FOR_PICKUP","SHIPPED"]}}});
  assert.deepEqual(f.getAudit(),{userId:"admin",action:"PRODUCT_DELETED",entityType:"Product",entityId:"p",metadata:{name:"Testmand",storagePaths:["p/a.webp","p/original.webp"]}});
});
