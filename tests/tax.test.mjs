import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog as c} from "../app/lib/catalog.ts";
import {buildEntry,buildReversal,decodeEntries,isBalanced} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
import {netWorth} from "../app/lib/assets.ts";
import {emptyTax,demoRule,saveTax,ruleAt,suspensionAt,withholdingEstimate,buildHonorIssue,buildHonorCollection,honorBalance,reverseTax,taxSummary,addEvidence,addTaxPayment,obligationPending,voidTaxPayment,incomeScenario} from "../app/lib/tax.ts";
import {requestTaxService,taxServices} from "../app/lib/tax-integrations.ts";
const today="2026-12-23",date="2026-12-20",issue={action:"issue",reference:"RHE-DEMO-01",client:"Cliente ficticio",concept:"Servicio de prueba",due:today,gross:200000,category:"Trabajo",agent:true,rule:demoRule,suspension:""};
const make=(id="local-honor",d=issue,all=[])=>buildHonorIssue(id,date,d,all,c,today,emptyTax);
const collect=(id,gross,withheld,all,patch={})=>buildHonorCollection(id,today,{action:"collect",issue:"local-honor",gross,withheld,account:"Efectivo",reference:"REF",...patch},all,c,today);
test("versiones, suspensión anual y estimaciones parametrizadas",()=>{
 const rule={...demoRule,id:"rule-next",from:date,withholding:900,source:"Prueba no oficial"};
 const s={id:"suspension-test",from:date,to:"2026-12-31",reference:"Ficticia"};
 const d=saveTax({...emptyTax,rules:[rule,demoRule],suspensions:[s]});
 assert.equal(ruleAt(d,date).id,rule.id);assert.equal(ruleAt(d,"2026-12-19").id,demoRule.id);assert.equal(suspensionAt(d,date).id,s.id);
 assert.equal(withholdingEstimate(150000,true,demoRule,false),0);assert.equal(withholdingEstimate(200000,true,demoRule,false),16000);assert.equal(withholdingEstimate(200000,true,rule,true),0);
 assert.throws(()=>saveTax({...d,rules:[{...rule,id:"rule-duplicate"},...d.rules]}));assert.throws(()=>saveTax({...d,suspensions:[s,{...s,id:"suspension-overlap"}]}));
});
test("emisión devengada y cobros parciales con retención no duplican ingreso",()=>{
 const a=make(),b=collect("local-pay1",100000,8000,[a]),z=collect("local-pay2",100000,8000,[b,a]),all=[z,b,a];
 assert.ok(all.every(isBalanced));assert.deepEqual(honorBalance(a,all),{gross:200000,net:184000,withheld:16000,pending:0});
 assert.deepEqual(decodeEntries(JSON.stringify(all),c),all);
 const s=summarize("2026-12",all,false,c);assert.deepEqual([s.income,s.expense,s.balance],[200000,0,184000]);
 const w=netWorth(all,c,false,today,[]);assert.equal(w.taxCredits,16000);assert.equal(w.net,200000);
 const q=taxSummary(emptyTax,all,"2026-12");assert.deepEqual([q.issued,q.gross,q.net,q.withheld,q.pending],[200000,200000,184000,16000,0]);
});
test("exceso, duplicados, suspensión falsa y reversión por último cobro",()=>{
 const a=make(),b=collect("local-pay1",100000,8000,[a]);
 assert.throws(()=>collect("local-bad",100001,0,[b,a]));assert.throws(()=>collect("local-bad",1000,1000,[b,a]));assert.throws(()=>collect("local-bad",1000,0,[a],{account:"Otra"}));
 assert.throws(()=>make("local-duplicate",issue,[a]));assert.throws(()=>make("local-false",{...issue,suspension:"suspension-false"}));
 assert.throws(()=>reverseTax("local-rev",a,[b,a]));assert.throws(()=>buildReversal(b,"local-rev",[]));
 const rev=reverseTax("local-rev",b,[b,a]);assert.equal(honorBalance(a,[rev,b,a]).pending,200000);
 const rev2=reverseTax("local-rev2",a,[rev,b,a]);assert.deepEqual(decodeEntries(JSON.stringify([rev2,rev,b,a]),c),[rev2,rev,b,a]);
});
test("evidencia IGV y simulación no crean asientos",()=>{
 const sale={id:"evidence-sale",date,type:"sale",document:"Factura",party:"Demo",reference:"F1-1",base:100000,rate:1800,eligible:false,business:"",note:""};
 const buy={...sale,id:"evidence-buy",type:"purchase",reference:"F1-2",base:50000,eligible:true};
 let d=addEvidence(emptyTax,sale,[],today);d=addEvidence(d,buy,[],today);
 assert.throws(()=>addEvidence(d,{...sale,id:"evidence-copy"},[],today));
 assert.throws(()=>addEvidence(d,{...sale,id:"evidence-link",reference:"F1-3",business:"local-missing"},[],today));
 const s=taxSummary(d,[],"2026-12");assert.deepEqual([s.debit,s.credit,s.igv],[18000,9000,9000]);assert.deepEqual(incomeScenario(100000,20000,1000,5000),{taxable:80000,tax:8000,remaining:3000});
});
test("obligación, constancia con vínculo PEN, reversión y corrección sin duplicación",()=>{
 const o={id:"obligation-igv",period:"2026-12",due:"2027-01-15",kind:"igv",name:"IGV ficticio",amount:5000,reference:""};
 const e=buildEntry({date:today,label:"Pago tributario",category:"Otros",account:"Efectivo",amount:"20",type:"expense"},"local-tax-payment",c);
 let d=saveTax({...emptyTax,obligations:[o]});const p={id:"payment-a",obligation:o.id,date:today,amount:2000,reference:"Constancia",entry:e.id,voided:false};
 d=addTaxPayment(d,p,[e],c,today);assert.equal(obligationPending(o,d,[e]),3000);assert.throws(()=>addTaxPayment(d,{...p,id:"payment-b"},[e],c,today));
 const rev=buildReversal(e,"local-rev",[]);assert.equal(obligationPending(o,d,[rev,e]),5000);d=voidTaxPayment(d,p.id);
 d=addTaxPayment(d,{...p,id:"payment-c",entry:"",amount:5000},[rev,e],c,today);assert.equal(obligationPending(o,d,[rev,e]),0);
 assert.throws(()=>addTaxPayment(d,{...p,id:"payment-d",entry:"",amount:1},[rev,e],c,today));
});
test("adaptadores oficiales fallan cerrados y no reciben credenciales",()=>{for(const k of Object.keys(taxServices)){assert.equal(taxServices[k].enabled,false);assert.throws(()=>requestTaxService(k));}});

test("evidencia comercial vinculada exige coincidencia de fecha, tipo y total, y se excluye al revertir",async()=>{
 const {buildBusinessInvoice,reverseBusiness}=await import("../app/lib/business.ts");
 const invoice=buildBusinessInvoice("local-sale",date,{action:"sale",party:"party-demo",partyName:"Demo",reference:"F1",due:today,lines:[{product:"product-service",name:"Servicio",kind:"service",quantity:1,price:11800}],paid:0,account:"",category:"Trabajo",costCategory:"Trabajo"},[],c,today);
 const e={id:"evidence-link",date,type:"sale",document:"Factura",party:"Demo",reference:"F1",base:10000,rate:1800,eligible:false,business:invoice.id,note:""};
 const d=addEvidence(emptyTax,e,[invoice],today);assert.equal(taxSummary(d,[invoice],"2026-12").debit,1800);
 assert.throws(()=>addEvidence(emptyTax,{...e,base:11000},[invoice],today));assert.throws(()=>addEvidence(emptyTax,{...e,type:"purchase"},[invoice],today));
 const rev=reverseBusiness("local-rev",invoice,[invoice]);assert.equal(taxSummary(d,[rev,invoice],"2026-12").debit,0);
});
