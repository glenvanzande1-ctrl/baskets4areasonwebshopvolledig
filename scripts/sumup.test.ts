import {test} from "node:test";
import assert from "node:assert/strict";
import {verifySumupTransaction,type SumUpTransaction} from "../lib/sumup";
const expected={id:"attempt",amountCents:1295,merchantCode:"MERCHANT",clientTransactionId:"client"};
const t:SumUpTransaction={id:"txn",transaction_code:"CODE",amount:12.95,currency:"EUR",status:"SUCCESSFUL",merchant_code:"MERCHANT",client_transaction_id:"client",payment_type:"POS"};
test("only merchant, currency, amount, payment type and matching transaction identify attempted sale",()=>{
 assert.equal(verifySumupTransaction(t,expected),true);
 for(const patch of [{amount:12.96},{currency:"USD"},{merchant_code:"OTHER"},{client_transaction_id:"other"},{payment_type:"ECOM"}])
  assert.equal(verifySumupTransaction({...t,...patch},expected),false);
});
test("foreign reference recovers uncertain dispatch without accepting unrelated transactions",()=>{
 assert.equal(verifySumupTransaction({...t,foreign_transaction_id:"attempt"},{...expected,clientTransactionId:null}),true);
 assert.equal(verifySumupTransaction(t,{...expected,clientTransactionId:null}),false);
});
