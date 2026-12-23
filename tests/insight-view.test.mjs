import test from "node:test";
import assert from "node:assert/strict";
import {agendaPriority,priorityRank,chartDomain,signedBar,reportRowState} from "../app/lib/insight-view.ts";
test("agenda ranks urgency before upcoming and undated events",()=>{
 assert.equal(agendaPriority("Vence hoy / límite"),"limit");
 assert.equal(agendaPriority("Sin fecha"),"undated");
 assert.ok(priorityRank(agendaPriority("Vencido"))<priorityRank(agendaPriority("Atención")));
});
test("signed chart retains both signs, zero baseline and safe empty domain",()=>{
 const d=chartDomain([-25,75]);
 assert.deepEqual(d,{min:-25,max:75});
 assert.deepEqual(signedBar(75,d),{top:0,height:75,baseline:75});
 assert.deepEqual(signedBar(-25,d),{top:75,height:25,baseline:75});
 assert.deepEqual(signedBar(0,chartDomain([])),{top:100,height:0,baseline:100});
});
test("report differentiates original reversed rows from reversal entries",()=>{
 assert.equal(reportRowState("expense",true),"reversed");
 assert.equal(reportRowState("reversal",true),"reversal");
 assert.equal(reportRowState("income",false),"registered");
});
