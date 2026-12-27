import {test} from "node:test";
import assert from "node:assert/strict";
import {businessCustomerSchema,validVat,billitBusinessCustomer,emptyBusiness} from "../lib/business-customer";
import {posSaleSchema} from "../lib/pos-request";
const fixture={companyName:"Test BV",vatNumber:"be 0123.456.749",street:"Teststraat",houseNumber:"7",box:"A",postalCode:"9240",city:"Zele",country:"be",email:"factuur@example.invalid"};
test("Belgian VAT number is normalized and checksum validated",()=>{
 assert.equal(validVat("BE0123456749"),true);
 assert.equal(validVat("BE0123456748"),false);
 assert.equal(validVat("BE0000000000"),false);
 const b=businessCustomerSchema.parse(fixture);
 assert.equal(b.vatNumber,"BE0123456749");assert.equal(b.country,"BE");
});
test("business data is mandatory only for selected business purchases",()=>{
 assert.equal(businessCustomerSchema.safeParse(emptyBusiness()).success,false);
 const base={items:[{manual:true,priceCents:1000,taxRateId:"vat21",quantity:1}],paymentMethod:"CARD"};
 assert.equal(posSaleSchema.safeParse(base).success,true);
 assert.equal(posSaleSchema.safeParse({...base,businessDetails:null}).success,true);
 assert.equal(posSaleSchema.safeParse({...base,businessDetails:fixture}).success,true);
 assert.equal(posSaleSchema.safeParse({...base,businessDetails:{...fixture,vatNumber:"BE123"}}).success,false);
});
test("Billit payload identifies company by stable VAT number and invoice address",()=>{
 const b=billitBusinessCustomer(businessCustomerSchema.parse(fixture));
 assert.equal(b.Name,"Test BV");assert.equal(b.VATNumber,"BE0123456749");assert.equal(b.Nr,"B2B-BE0123456749");
 assert.equal(b.Addresses[0].AddressType,"InvoiceAddress");assert.equal(b.Addresses[0].Zipcode,"9240");assert.equal(b.Email,"factuur@example.invalid");
});
