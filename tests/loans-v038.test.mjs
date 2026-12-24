import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog as c} from "../app/lib/catalog.ts";
import {buildLoanOpening,buildLoanPayment,loanSchedule,comparePrepayment,quoteAdvance,reverseLoanEntry} from "../app/lib/loans.ts";
import {decodeEntries,isBalanced} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
const date="2026-12-10",today="2026-12-24",base={direction:"received",party:"Acreedor de prueba",principal:100000,annualRate:12,method:"simple",frequency:"monthly",count:5,fee:200,insurance:100};
const open=(contract=base)=>buildLoanOpening("local-loan-a",date,"Deuda ficticia","Efectivo",contract,c,today);
const pay=(a,value,options,variant,rows=[a])=>buildLoanPayment("local-loan-payment",a,today,"Efectivo",value,"REF",rows,c,today,false,variant,undefined,options);
test("comparación reproduce ambas alternativas y la amortización no es gasto",()=>{
 const a=open(),q=comparePrepayment(a,[a],today,20000);
 assert.equal(q.original.count,5);assert.equal(q.reduceInstallment.revision.count,5);assert.equal(q.reduceTerm.revision.count,4);
 assert.equal(q.principal,80000);assert.ok(q.reduceTerm.futureTotal<q.reduceInstallment.futureTotal);
 for(const [mode,p] of [["reduce-term",q.reduceTerm],["reduce-installment",q.reduceInstallment]]){
  const e=pay(a,"200",{prepayMode:mode},"prepay");assert.deepEqual(e.loan.revision,p.revision);assert.ok(isBalanced(e));assert.equal(summarize("2026-12",[e,a],false).expense,0);
  const rows=loanSchedule(a,[e,a]);assert.equal(rows.reduce((n,r)=>n+r.pending,0),p.futureTotal);assert.equal(rows[0].pending,p.first);
  const r=reverseLoanEntry(e,"local-loan-reversal",[e,a]);assert.deepEqual(loanSchedule(a,[r,e,a]),loanSchedule(a,[a]));assert.deepEqual(decodeEntries(JSON.stringify([r,e,a])),[r,e,a]);
 }
 assert.equal(comparePrepayment(a,[a],today,100000).reduceTerm.revision.count,0);assert.throws(()=>comparePrepayment(a,[a],today,100001));
});
test("adelanto de dos cuotas integra cargos pactados sin cambiar fechas restantes",()=>{
 const a=open(),before=loanSchedule(a,[a]),q=quoteAdvance(a,[a],today,2),e=pay(a,(q.amount/100).toFixed(2),{advanceCount:2});
 assert.deepEqual(e.loan.allocation,q.allocation);assert.equal(e.loan.allocationMode,"advance");assert.equal(e.loan.revision,undefined);assert.ok(isBalanced(e));
 const rows=loanSchedule(a,[e,a]);assert.deepEqual(rows.map(r=>r.due),before.map(r=>r.due));assert.deepEqual(rows.map(r=>r.pending),[0,0,...before.slice(2).map(r=>r.pending)]);
 assert.equal(summarize("2026-12",[e,a],false).expense,q.amount-q.allocation.capital);assert.deepEqual(decodeEntries(JSON.stringify([e,a])),[e,a]);
 assert.throws(()=>pay(a,"1",{advanceCount:2}));assert.throws(()=>quoteAdvance(a,[a],today,6));assert.throws(()=>quoteAdvance(a,[a],"2027-01-10",1));assert.throws(()=>quoteAdvance(a,[pay(a,"1",undefined),a],today,1));
});
test("adelanto de calendario irregular conserva el pacto y su costo",()=>{
 const a=open({...base,annualRate:0,frequency:"custom",count:2,fee:0,insurance:0,customSchedule:[{due:"2027-01-08",capital:40000,interest:300,fee:100,insurance:100},{due:"2027-03-03",capital:60000,interest:500,fee:200,insurance:100}]}),q=quoteAdvance(a,[a],today,1),e=pay(a,(q.amount/100).toFixed(2),{advanceCount:1});
 assert.equal(q.amount,40500);assert.equal(loanSchedule(a,[e,a])[1].pending,60800);assert.throws(()=>comparePrepayment(a,[a],today,1000),/pactado/);
});
