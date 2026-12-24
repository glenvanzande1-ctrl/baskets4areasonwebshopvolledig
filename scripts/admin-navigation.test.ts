import { test } from "node:test";
import assert from "node:assert/strict";
import { navigationForRole, navItemIsActive } from "../lib/admin-navigation";
const routes = (role:string) => navigationForRole(role).flatMap(g=>g.items);
test("all admin functions appear once for administrators, restricted links are not shown to managers",()=>{
 const admin=routes("ADMIN"), manager=routes("MANAGER");
 assert.equal(admin.length,19);
 assert.equal(new Set(admin.map(i=>i.href)).size,admin.length);
 for(const path of ["/admin/billit","/admin/users","/admin/sumup","/admin/system","/admin/email-tests"]){assert.ok(admin.some(i=>i.href===path));assert.ok(!manager.some(i=>i.href===path));}
 assert.ok(manager.some(i=>i.href==="/admin/snel-productbeheer"));
 assert.deepEqual(routes("CASHIER"),[]);
});
test("specific module is active on nested pages without marking dashboard or similarly named routes active",()=>{
 const items=routes("ADMIN");
 for (const [path,active] of [["/admin","/admin"],["/admin/products/new","/admin/products"],["/admin/orders/abc","/admin/orders"],["/admin/snel-productbeheer","/admin/snel-productbeheer"]])assert.deepEqual(items.filter(i=>navItemIsActive(path,i)).map(i=>i.href),[active]);
 assert.equal(items.filter(i=>navItemIsActive("/admin/products-other",i)).length,0);
});
