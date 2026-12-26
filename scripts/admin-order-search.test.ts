import test from "node:test";
import assert from "node:assert/strict";
import {brusselsOrderDay,parseOrderSearch,orderSearchHref,ORDER_PAGE_SIZE} from "../lib/admin-order-search";
import {readFileSync} from "node:fs";

test("partial order number and customer full name, case-insensitive",()=>{
 const order=parseOrderSearch({q:" B4A-123 "});
 assert.equal(order.q,"B4A-123");
 assert.deepEqual(order.where.AND,[{OR:[
  {orderNumber:{contains:"B4A-123",mode:"insensitive"}},
  {customerFirstName:{contains:"B4A-123",mode:"insensitive"}},
  {customerLastName:{contains:"B4A-123",mode:"insensitive"}},
  {customerEmail:{contains:"B4A-123",mode:"insensitive"}}
 ]}]);
 const name=parseOrderSearch({q:"Jan  Van den Berg"});
 assert.equal((name.where.AND as unknown[]).length,4);
 assert.deepEqual(parseOrderSearch({q:"Berg Jan"}).where.AND,[
  (parseOrderSearch({q:"Berg"}).where.AND as unknown[])[0],
  (parseOrderSearch({q:"Jan"}).where.AND as unknown[])[0]
 ]);
});
test("date filtering uses Belgian time including DST",()=>{
 assert.deepEqual(brusselsOrderDay("2026-12-26"),{gte:new Date("2026-12-25T23:00:00Z"),lt:new Date("2026-12-26T23:00:00Z")});
 assert.deepEqual(brusselsOrderDay("2026-07-01"),{gte:new Date("2026-06-30T22:00:00Z"),lt:new Date("2026-07-01T22:00:00Z")});
 assert.equal(brusselsOrderDay("2026-03-29")!.lt.getTime()-brusselsOrderDay("2026-03-29")!.gte.getTime(),23*3600000);
 assert.equal(brusselsOrderDay("2026-10-25")!.lt.getTime()-brusselsOrderDay("2026-10-25")!.gte.getTime(),25*3600000);
});
test("invalid dates never silently search every order",()=>{
 for(const date of ["2026-02-30","2026-13-01","25/12/2026","2026-1-1"]){
  assert.equal(brusselsOrderDay(date),null);
  assert.equal(parseOrderSearch({date}).invalidDate,true);
 }
 assert.equal(parseOrderSearch({date:"2028-02-29"}).invalidDate,false);
});
test("name and date combine and filters survive pagination and opening a result",()=>{
 const f=parseOrderSearch({q:"Jan & Piet",date:"2026-12-26",page:"3"});
 assert.ok(f.where.AND);assert.ok(f.where.createdAt);
 assert.equal(f.page,3);
 assert.equal(orderSearchHref(f),"/admin/orders?q=Jan+%26+Piet&date=2026-12-26&page=3");
 assert.equal(orderSearchHref(f,"/admin/orders/abc"),"/admin/orders/abc?q=Jan+%26+Piet&date=2026-12-26&page=3");
 assert.equal(orderSearchHref(parseOrderSearch({})),"/admin/orders");
 assert.equal(parseOrderSearch({page:"-2"}).page,1);
});
test("literal wildcard text and duplicate query values handled",()=>{
 const f=parseOrderSearch({q:["a_b%","ignored"]});
 assert.equal((f.where.AND as any[])[0].OR[0].orderNumber.contains,"a\\_b\\%");
});
test("database filter is applied before pagination, not just 100 recent orders",()=>{
 const page=readFileSync("app/admin/orders/page.tsx","utf8");
 assert.match(page,/prisma\.order\.count\(\{where:filters\.where\}\)/);
 assert.match(page,/where:filters\.where,orderBy:/);
 assert.match(page,/skip:\(page-1\)\*ORDER_PAGE_SIZE,take:ORDER_PAGE_SIZE/);
 assert.equal(ORDER_PAGE_SIZE,100);
 assert.match(page,/filters\.invalidDate\?\[\]:await prisma\.order\.findMany/);
});
