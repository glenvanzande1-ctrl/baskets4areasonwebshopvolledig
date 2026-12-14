import { test } from "node:test";
import assert from "node:assert/strict";
import { keypadValue, parseManualCents, lineAmounts, MAX_MANUAL_CENTS } from "../lib/pos-amounts";

test("touch keypad enters decimal amounts and supports reset/backspace", () => {
  assert.equal(["7", ",", "8", "5"].reduce(keypadValue, ""), "7,85");
  assert.equal(keypadValue("7,85", "9"), "7,85");
  assert.equal(keypadValue("7,85", "⌫"), "7,8");
  assert.equal(keypadValue("25,00", "C"), "");
  assert.equal(["0", "0", "5", ",", "00"].reduce(keypadValue, ""), "5,00");
  assert.equal(keypadValue("999999", "9"), "999999");
  assert.equal(keypadValue("", ","), "0,");
});
test("amounts are integer cents, only positive, with max two decimals", () => {
  for (const [value, expected] of [["7,85",785],["15",1500],["0,01",1],["10.99",1099],["999999,99",MAX_MANUAL_CENTS],["7,",700]] as const) assert.equal(parseManualCents(value),expected);
  for (const value of ["","0","0,00","-2","12,345","1e3","1,2,3","1000000","Infinity"]) assert.equal(parseManualCents(value),null);
});
test("VAT is rounded per sale line in cents, including mixed rates", () => {
  assert.deepEqual(lineAmounts(785,1,6),{lineTotalCents:785,taxCents:44,netCents:741});
  assert.deepEqual(lineAmounts(1250,2,21),{lineTotalCents:2500,taxCents:434,netCents:2066});
  const lines=[lineAmounts(785,1,6),lineAmounts(1250,2,21)];
  assert.equal(lines.reduce((sum,l)=>sum+l.lineTotalCents,0),3285);
  assert.equal(lines.reduce((sum,l)=>sum+l.taxCents,0),478);
});
