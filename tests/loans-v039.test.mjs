import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog as c} from "../app/lib/catalog.ts";
import {buildLoanOpening,buildLoanPayment,loanSchedule,quoteRevision,comparePrepayment,reverseLoanEntry} from "../app/lib/loans.ts";
import {decodeEntries,isBalanced,isNonMonetaryLoanRevision} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
import {closeThrough,emptyClose,verifyClosed} from "../app/lib/period-close.ts";
import {healthy,inspectRaw} from "../app/lib/backup.ts";
import {workspaceKey} from "../app/lib/workspaces.ts";
const today="2026-12-24",date="2026-12-10",trace={recordedAt:"2026-12-24T18:00:00.000Z",occurredAt:"11:30"};
const regular={annualRate:12,method:"simple",frequency:"monthly",fee:0,insurance:0,count:4};
const pact=(principal)=>({annualRate:0,method:"simple",frequency:"custom",fee:0,insurance:0,count:2,customSchedule:[{due:"2027-02-04",capital:Math.floor(principal/2),interest:800,fee:100,insurance:200},{due:"2027-04-15",capital:principal-Math.floor(principal/2),interest:600,fee:0,insurance:100}]});
const open=(terms=pact(100000),direction="received")=>buildLoanOpening("local-loan-origin",date,"Contrato ficticio","Efectivo",{direction,party:"Contraparte",principal:100000,...terms},c,today);
const revise=(a,amount,variant,terms,entries=[a],ref="ACUERDO-QA",id="local-loan-revision")=>buildLoanPayment(id,a,today,"Efectivo",amount,ref,entries,c,today,false,variant,terms,{agreement:true,trace});
const balance=rows=>summarize("2026-12",rows,false,c);
test("reprogramar sin desembolso conserva capital y caja, cambia pacto y es reversible/restaurable",()=>{
 const a=open(regular),q=quoteRevision(a,[a],today,"refinance",0,pact(100000)),e=revise(a,"0","refinance",pact(100000));
 assert.equal(q.principal,100000);assert.equal(e.amount,0);assert.deepEqual(e.postings,[]);assert.equal(e.legs,undefined);assert.ok(isNonMonetaryLoanRevision(e));assert.ok(isBalanced(e));
 assert.equal(balance([a]).balance,balance([e,a]).balance);assert.equal(balance([e,a]).expense,0);
 assert.deepEqual(loanSchedule(a,[e,a]).map(r=>r.due),["2027-02-04","2027-04-15"]);
 assert.deepEqual(decodeEntries(JSON.stringify([e,a])),[e,a]);assert.ok(healthy(inspectRaw({[workspaceKey("personal")]:JSON.stringify([e,a])})));
 const r=reverseLoanEntry(e,"local-loan-rev",[e,a]);assert.equal(r.amount,0);assert.ok(isBalanced(r));assert.deepEqual(loanSchedule(a,[r,e,a]),loanSchedule(a,[a]));assert.deepEqual(decodeEntries(JSON.stringify([r,e,a])),[r,e,a]);
 const closed=closeThrough(emptyClose,"2026-12","Cierre prueba",[e,a],c,false,"2027-01-01","2027-01-01T10:00:00.000Z");assert.doesNotThrow(()=>verifyClosed(closed,[e,a],c,false));
});
test("amortización pactada exacta y refinanciación adicional no tratan principal como resultado",()=>{
 const a=open(),e=revise(a,"200","prepay",pact(80000));assert.equal(e.amount,-20000);assert.equal(loanSchedule(a,[e,a]).reduce((n,r)=>n+r.remaining.capital,0),80000);assert.equal(balance([e,a]).expense,0);
 const f=revise(a,"100","refinance",pact(90000),[e,a],"ACUERDO-QA-2","local-loan-second");assert.equal(f.amount,10000);assert.equal(loanSchedule(a,[f,e,a]).reduce((n,r)=>n+r.remaining.capital,0),90000);assert.deepEqual(decodeEntries(JSON.stringify([f,e,a])),[f,e,a]);assert.throws(()=>reverseLoanEntry(e,"local-loan-rev",[f,e,a]),/última/);
});
test("cambio de calendario pactado a regular y viceversa preserva la versión activa",()=>{
 const a=open(),e=revise(a,"0","refinance",regular);
 assert.equal(loanSchedule(a,[e,a]).length,4);assert.doesNotThrow(()=>comparePrepayment(a,[e,a],today,20000));
 const x=buildLoanPayment("local-loan-auto",a,today,"Efectivo","200","",[e,a],c,today,false,"prepay",undefined,{prepayMode:"reduce-term"});assert.deepEqual(decodeEntries(JSON.stringify([x,e,a])),[x,e,a]);
 const b=open(regular),f=revise(b,"0","refinance",pact(100000));assert.throws(()=>comparePrepayment(b,[f,b],today,20000),/pactado/);
 const z=revise(b,"1000","prepay",undefined,[f,b],"LIQUIDACION","local-loan-final");assert.equal(loanSchedule(b,[z,f,b]).length,0);assert.deepEqual(decodeEntries(JSON.stringify([z,f,b])),[z,f,b]);
});
test("rechaza capital incorrecto, fechas anteriores, referencias reutilizadas, saldos parciales y datos falsos",()=>{
 const a=open();assert.throws(()=>revise(a,"0","refinance",pact(99000)),/suma del capital/);assert.throws(()=>revise(a,"0","refinance",undefined),/condiciones/);assert.throws(()=>revise(a,"0","refinance",pact(100000),[a],""));
 const e=revise(a,"0","refinance",pact(100000));assert.throws(()=>revise(a,"0","refinance",pact(100000),[e,a],"acuerdo-qa","local-loan-other"),/referencia/);
 const p=buildLoanPayment("local-loan-part",a,today,"Efectivo","1","",[a],c,today);assert.throws(()=>revise(a,"0","refinance",pact(100000),[p,a]),/futuras completas/);
 const bad={...e,amount:10};assert.deepEqual(decodeEntries(JSON.stringify([bad,a])),[a]);assert.ok(!healthy(inspectRaw({[workspaceKey("personal")]:JSON.stringify([{...e,postings:[{account:"X",debit:100,credit:0}]},a])})));
});
test("trazabilidad valida hora declarada y registro, sin modificar asiento ni reconstrucción legacy",()=>{
 const a=open(),p=buildLoanPayment("local-loan-pay",a,today,"Efectivo","10","PRUEBA",[a],c,today,false,undefined,undefined,{trace});
 assert.deepEqual(p.loan.trace,trace);assert.deepEqual(decodeEntries(JSON.stringify([p,a])),[p,a]);
 const legacy=buildLoanPayment("local-loan-pay",a,today,"Efectivo","10","PRUEBA",[a],c,today);assert.deepEqual(p.postings,legacy.postings);
 assert.throws(()=>buildLoanPayment("local-loan-bad",a,today,"Efectivo","10","",[a],c,today,false,undefined,undefined,{trace:{...trace,occurredAt:"23:00"}}),/Hora real/);
});
