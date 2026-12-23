import test from "node:test";
import assert from "node:assert/strict";
import {collectionState,deadlineState,sharePercent} from "../app/lib/operational-view.ts";
test("collection labels distinguish no receipt, partial and no outstanding balance",()=>{
 assert.equal(collectionState(0,100),"pending");
 assert.equal(collectionState(50,50),"partial");
 assert.equal(collectionState(100,0),"settled");
 assert.equal(collectionState(0,0),"settled");
});
test("operational deadlines use date OR accumulated mileage, including exact boundaries",()=>{
 assert.equal(deadlineState("2026-12-23",null,"2026-12-23",100),"attention");
 assert.equal(deadlineState("",100,"2026-12-23",100),"attention");
 assert.equal(deadlineState("2027-01-01",99,"2026-12-23",100),"attention");
 assert.equal(deadlineState("",101,"2026-12-23",100),"scheduled");
 assert.equal(deadlineState("",null,"2026-12-23",100),"scheduled");
 assert.equal(deadlineState("2026-12-22",0,"2026-12-23",100,true),"closed");
});
test("amount percentages are bounded and safe when totals are empty",()=>{
 assert.equal(sharePercent(50,200),25);
 assert.equal(sharePercent(0,0),0);
 assert.equal(sharePercent(-2,10),0);
 assert.equal(sharePercent(12,10),100);
});
