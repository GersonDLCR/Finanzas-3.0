import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog,replaceAccount} from "../app/lib/catalog.ts";
import {buildLoanOpening,buildLoanPayment,loanSchedule,project,loanBalances,loanOpenings,reverseLoanEntry} from "../app/lib/loans.ts";
import {decodeEntries,isBalanced,buildReversal} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
const date="2026-12-01",today="2026-12-22",cat=defaultCatalog;
const contract={direction:"received",party:"Acreedor ficticio",principal:100000,annualRate:12,method:"simple",frequency:"monthly",count:4,fee:200,insurance:100};
const open=(c=contract)=>buildLoanOpening("local-loan-a",date,"Contrato prueba","Efectivo",c,cat,today);
const pay=(e,amount,rows=[e],id="local-loan-b")=>buildLoanPayment(id,e,today,"Efectivo",amount,"REF-001",rows,cat,today);
const summary=rows=>summarize("2026-12",rows,false,cat);
test("desembolso recibido/otorgado no es resultado; capital y liquidez se separan",()=>{
 const e=open(),g=buildLoanOpening("local-loan-g",date,"Otorgado","Efectivo",{...contract,direction:"granted",insurance:0},cat,today);
 assert.ok(isBalanced(e));assert.ok(isBalanced(g));assert.equal(summary([e]).balance,100000);assert.equal(summary([g]).balance,-100000);assert.equal(summary([e,g]).expense,0);assert.equal(summary([e,g]).income,0);assert.deepEqual(loanBalances([e,g]),{received:100000,granted:100000});assert.deepEqual(decodeEntries(JSON.stringify([g,e]),cat),[g,e]);
});
test("cronograma exacto, ancla mensual y método efectivo sobre saldo",()=>{
 const rows=project("2026-12-31",{...contract,principal:100001,method:"effective",count:4});assert.equal(rows[0].due,"2027-01-31");assert.equal(rows[1].due,"2027-02-28");assert.equal(rows[2].due,"2027-03-31");assert.equal(rows.reduce((n,r)=>n+r.capital,0),100001);assert.equal(rows.at(-1).balance,0);assert.ok(rows[0].interest>rows[1].interest);
 const yearly=project("2028-02-29",{...contract,frequency:"annual"});assert.equal(yearly[0].due,"2029-02-28");assert.equal(yearly[3].due,"2032-02-29");assert.throws(()=>project(date,{...contract,count:0}));
});
test("pago parcial por componentes, no duplica capital como gasto, reversión y recuperación",()=>{
 const e=open(),p=pay(e,"100"),rows=[p,e];assert.deepEqual(p.loan.allocation,{capital:8700,interest:1000,fee:200,insurance:100});assert.equal(loanBalances(rows).received,91300);assert.equal(summary(rows).expense,1300);assert.equal(summary(rows).balance,90000);assert.ok(isBalanced(p));assert.equal(loanSchedule(e,rows)[0].pending,16300);
 assert.deepEqual(decodeEntries(JSON.stringify(rows),cat),rows);assert.throws(()=>pay(e,"9999",rows));assert.throws(()=>reverseLoanEntry(e,"local-loan-r",rows));assert.throws(()=>buildReversal(p,"local-x",rows));
 const r=reverseLoanEntry(p,"local-loan-r",rows);assert.ok(isBalanced(r));assert.equal(loanBalances([r,...rows]).received,100000);assert.equal(summary([r,...rows]).expense,0);assert.deepEqual(decodeEntries(JSON.stringify([r,...rows]),cat),[r,...rows]);assert.throws(()=>reverseLoanEntry(p,"local-loan-r2",[r,...rows]));
});
test("cobro otorgado reconoce solo intereses y comisiones; liquidación en varios pagos",()=>{
 const e=open({...contract,direction:"granted",insurance:0}),p=pay(e,"262"),q=pay(e,"786",[p,e],"local-loan-c");const rows=[q,p,e];assert.equal(loanBalances(rows).granted,0);assert.equal(summary(rows).income,4800);assert.equal(summary(rows).balance,4800);assert.ok(loanSchedule(e,rows).every(r=>r.pending===0));assert.deepEqual(decodeEntries(JSON.stringify(rows),cat),rows);
});
test("recuperación rechaza pago huérfano y asignación alterada; reversión de apertura",()=>{
 const e=open(),p=pay(e,"100");assert.deepEqual(decodeEntries(JSON.stringify([p]),cat),[]);const altered={...p,loan:{...p.loan,allocation:{...p.loan.allocation,capital:1}}};assert.deepEqual(decodeEntries(JSON.stringify([altered,e]),cat),[e]);const r=reverseLoanEntry(e,"local-loan-r",[e]);assert.equal(loanOpenings([r,e]).length,0);assert.deepEqual(decodeEntries(JSON.stringify([r,e]),cat),[r,e]);
});
test("bloquea fecha futura y cuenta ajena a PEN",()=>{
 const a={id:"acct-12345678-1234-4123-8123-123456789aab",name:"USD",type:"bank",currency:"USD",opening:0,openingDate:date,archived:false};
 const c=replaceAccount(cat,a);assert.throws(()=>buildLoanOpening("local-loan-x",date,"X",a.id,contract,c,today));assert.throws(()=>buildLoanOpening("local-loan-x","2026-12-23","X","Efectivo",contract,cat,today));assert.throws(()=>buildLoanPayment("local-loan-x",open(),"2026-12-23","Efectivo","1","",[open()],cat,today));
});
