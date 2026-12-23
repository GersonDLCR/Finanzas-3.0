import test from "node:test";
import assert from "node:assert/strict";
import {goalStatus,assetStatus,remainingCapacity} from "../app/lib/planning-view.ts";
test("goals distinguish completed, archived, overdue, due today and future",()=>{
 const today="2026-12-23";
 assert.equal(goalStatus(true,0,100,today,today),"archived");
 assert.equal(goalStatus(false,100,100,"2026-12-22",today),"reached");
 assert.equal(goalStatus(false,99,100,"2026-12-22",today),"overdue");
 assert.equal(goalStatus(false,99,100,today,today),"today");
 assert.equal(goalStatus(false,99,100,"2026-12-24",today),"progress");
});
test("asset presentation identifies disposal states",()=>{
 assert.equal(assetStatus(undefined),"active");
 assert.equal(assetStatus("sell"),"sold");
 assert.equal(assetStatus("writeoff"),"writtenOff");
});
test("remaining capacity and excess never overlap",()=>{
 assert.deepEqual(remainingCapacity(100,60),{remaining:40,excess:0});
 assert.deepEqual(remainingCapacity(100,100),{remaining:0,excess:0});
 assert.deepEqual(remainingCapacity(100,160),{remaining:0,excess:60});
});
