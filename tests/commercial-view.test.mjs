import test from "node:test";
import assert from "node:assert/strict";
import {paymentState,referenceState,stockStatus} from "../app/lib/commercial-view.ts";
test("document states distinguish date boundaries and reversals",()=>{
 const today="2026-12-23";
 assert.equal(paymentState(100,"2026-12-22",today),"overdue");
 assert.equal(paymentState(100,today,today),"today");
 assert.equal(paymentState(100,"2026-12-24",today),"upcoming");
 assert.equal(paymentState(0,"2026-12-22",today),"settled");
 assert.equal(paymentState(0,today,today,true),"reversed");
});
test("references distinguish absent, active, reversed and unavailable links",()=>{
 assert.equal(referenceState("",false,false),"unlinked");
 assert.equal(referenceState("x",true,false),"linked");
 assert.equal(referenceState("x",true,true),"reversed");
 assert.equal(referenceState("x",false,false),"missing");
});
test("only active products at or below minimum require replenishment",()=>{
 assert.equal(stockStatus("product",false,5,5),"low");
 assert.equal(stockStatus("product",false,6,5),"available");
 assert.equal(stockStatus("service",false,0,0),"service");
 assert.equal(stockStatus("product",true,0,5),"archived");
});
