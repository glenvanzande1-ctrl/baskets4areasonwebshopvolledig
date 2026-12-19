import { test } from "node:test";
import assert from "node:assert/strict";
import { quickCreateSchema, quickUpdateSchema, quickSku } from "../lib/quick-products";

const standard = {
  requestId: "03b2f6d3-68e9-4edd-b4e2-d207c37f696e",
  name: "  Geschenkmand  ", categoryId: null, description: "", price: "29,95",
  barcode: " 00123 ", taxRateId: "tax", trackInventory: true, quantity: 5, active: true,
};

test("create trims names and preserves barcode zeros; normalizes Belgian prices", () => {
  const d = quickCreateSchema.parse(standard);
  assert.equal(d.name, "Geschenkmand");
  assert.equal(d.price, "29.95");
  assert.equal(d.barcode, "00123");
  assert.equal(d.quantity, 5);
  assert.equal(quickSku(d.requestId), "B4A-03B2F6D368E94EDDB4E2D207C37F696E");
  assert.notEqual(quickSku(d.requestId), quickSku("13b2f6d3-68e9-4edd-b4e2-d207c37f696e"));
});
test("rejects illegal quantities, tax, IDs and prices", () => {
  for (const patch of [{quantity:-1},{quantity:1.5},{quantity:1000001},{price:"-1"},{price:"1,234"},{price:"1e3"},{price:""},{price:"999999999"},{taxRateId:""},{name:" "},{requestId:"invalid"},{trackInventory:false}])
    assert.equal(quickCreateSchema.safeParse({...standard,...patch}).success,false, JSON.stringify(patch));
});
test("unlimited products accept no tracked quantity; blank barcode becomes null", () => {
  const d = quickCreateSchema.parse({...standard,trackInventory:false,quantity:0,barcode:""});
  assert.equal(d.barcode,null);
  assert.equal(d.quantity,0);
});
test("updates are partial, explicit and cannot change SKU or remove other variants", () => {
  assert.deepEqual(quickUpdateSchema.parse({active:false}),{active:false});
  assert.equal(quickUpdateSchema.safeParse({}).success,false);
  const d = quickUpdateSchema.parse({variant:{id:"variant-1",price:"10,50",taxRateId:"tax",barcode:"",sku:"overwrite"},variants:[]});
  assert.deepEqual(d,{variant:{id:"variant-1",price:"10.50",taxRateId:"tax",barcode:null}});
});
