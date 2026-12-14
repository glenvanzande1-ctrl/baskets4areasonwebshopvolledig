import test from "node:test";
import assert from "node:assert/strict";
import {parseSubscribers,campaignSchema,newsletterHtml} from "../lib/newsletter-rules";
test("semicolon csv handles header, quoted delimiters and case-insensitive duplicates",()=>{
 const r=parseSubscribers('\uFEFFnaam;e-mailadres\r\n"Jan; Piet";JAN@example.com\r\nJan;jan@example.com\r\nOnjuist;abc');
 assert.deepEqual(r.valid,[{email:"jan@example.com",name:"Jan; Piet"}]);assert.equal(r.duplicates,1);assert.equal(r.invalid,1);
});
test("plain email list",()=>assert.equal(parseSubscribers("a@example.com\nb@example.com\n").valid.length,2));
test("invalid or oversized imports are refused",()=>{assert.throws(()=>parseSubscribers('"oops'));assert.throws(()=>parseSubscribers("a".repeat(500001)));});
test("unsafe campaign URLs and incomplete action refused",()=>{
 const base={subject:"Actie",title:"Welkom",body:"Nieuws"};
 assert.equal(campaignSchema.safeParse({...base,imageUrl:"javascript:alert(1)"}).success,false);
 assert.equal(campaignSchema.safeParse({...base,actionLabel:"Klik"}).success,false);
 assert.equal(campaignSchema.safeParse({...base,subject:"a\nb"}).success,false);
});
test("email HTML escapes content and includes unsubscribe",()=>{
 const c=campaignSchema.parse({subject:"Nieuws",title:"<script>",body:'<img onerror="x">\nHallo'});
 const html=newsletterHtml(c,"https://example.com/unsubscribe?token=a&b=c");
 assert.ok(!html.includes("<script>"));assert.ok(html.includes("&lt;img"));assert.ok(html.includes("Uitschrijven"));assert.ok(html.includes("token=a&amp;b=c"));assert.ok(newsletterHtml(c,null).includes("Voorbeeldmail"));
});
