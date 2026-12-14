import { test } from "node:test";
import assert from "node:assert/strict";

// No live services are used by these tests.
process.env.DATABASE_URL = "postgresql://test:test@127.0.0.1:1/test";
process.env.DIRECT_URL = process.env.DATABASE_URL;
const { prisma } = require("../lib/db") as typeof import("../lib/db");
const Module = require("node:module");
const originalLoad = Module._load;
Module._load = function (request: string, ...args: any[]) {
  if (request === "@/lib/billit") return { syncPosSaleToBillit: async () => ({ status: "SENT" }) };
  return originalLoad.call(this, request, ...args);
};
const { createPosSale } = require("../lib/pos") as typeof import("../lib/pos");
Module._load = originalLoad;

let saved: any;
let inventoryUpdates: any[];
let movements: any[];
const tx = {
  inventoryLocation: { findFirst: async () => ({ id: "store" }) },
  productVariant: { findUnique: async ({ where }: any) => where.id === "known" ? {
    id: "known", sku: "SKU", barcode:"123456789", price: "12.50", trackInventory: true,
    active: true, product: { active: true, name: "Testproduct" }, taxRate: { percentage: 21 },
    option1Value: null, option2Value: null,
  } : null },
  inventoryStock: { upsert: async () => ({ id: "stock", onHand: 5, reserved: 0 }), update: async (v: any) => {inventoryUpdates.push(v);} },
  taxRate: { findMany: async ({where}: any) => [{id:"vat6",percentage:6},{id:"vat21",percentage:21}].filter(r=>where.id.in.includes(r.id)) },
  posSale: { create: async ({data}: any) => { saved = data; return { id:"sale", saleNumber:data.saleNumber }; } },
  inventoryMovement: { create: async (v: any) => { movements.push(v); } },
  auditLog: { create: async () => ({}) },
};
(prisma as any).$transaction = async (fn: any) => {
  saved = undefined; inventoryUpdates = []; movements = [];
  return fn(tx);
};


const manual = { manual: true as const, priceCents:785, taxRateId:"vat6", description:"Los artikel", quantity:1 };
test("manual-only sale writes a snapshot with no catalog or stock changes", async () => {
  await createPosSale({userId:"cashier",items:[manual],paymentMethod:"CARD"});
  assert.equal(String(saved.total),"7.85");
  assert.equal(String(saved.taxTotal),"0.44");
  assert.equal(saved.items.create[0].variantId,null);
  assert.equal(saved.items.create[0].productName,"Los artikel");
  assert.equal(inventoryUpdates.length,0);
  assert.equal(movements.length,0);
});
test("mixed sale calculates cash/change and updates only catalog stock", async () => {
  await createPosSale({userId:"cashier",items:[{variantId:"known",quantity:2},manual],paymentMethod:"CASH",cashReceived:40});
  assert.equal(String(saved.total),"32.85");
  assert.equal(String(saved.taxTotal),"4.78");
  assert.equal(String(saved.changeDue),"7.15");
  assert.equal(saved.items.create.length,2);
  assert.equal(inventoryUpdates.length,1);
  assert.equal(inventoryUpdates[0].data.onHand,3);
  assert.equal(movements.length,1);
});
test("invalid free prices, unknown VAT and insufficient cash are rejected", async () => {
  await assert.rejects(createPosSale({userId:"cashier",items:[{...manual,priceCents:0}],paymentMethod:"CARD"}),/Ongeldig vrij artikel/);
  await assert.rejects(createPosSale({userId:"cashier",items:[{...manual,taxRateId:"invalid"}],paymentMethod:"CARD"}),/BTW-tarief/);
  assert.equal(saved,undefined);
  await assert.rejects(createPosSale({userId:"cashier",items:[manual],paymentMethod:"CASH",cashReceived:1}),/cashbedrag/);
  assert.equal(saved,undefined);
});
