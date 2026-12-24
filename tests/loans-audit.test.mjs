import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog,replaceAccount} from "../app/lib/catalog.ts";
import {buildLoanOpening,buildLoanPayment,loanSchedule,loanBalances,estimatedTcea,project,total,reverseLoanEntry} from "../app/lib/loans.ts";
import {decodeEntries,isBalanced} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
import {inspectRaw,healthy} from "../app/lib/backup.ts";
const date="2026-11-01",today="2026-12-24",base={direction:"received",party:"Acreedor ficticio",principal:200000,annualRate:0,method:"simple",frequency:"monthly",count:4,fee:0,insurance:0};
const custom={...base,frequency:"custom",customSchedule:["2026-11-15","2026-12-05","2027-01-20","2027-03-17"].map(due=>({due,capital:50000,interest:5000,fee:0,insurance:0}))};
const open=(c=custom,account="Efectivo",catalog=defaultCatalog)=>buildLoanOpening("local-loan-a",date,"Contrato ficticio",account,c,catalog,today);
const pay=(e,amount,rows=[e],id="local-loan-b",variant,opts,ref="REF",catalog=defaultCatalog,account="Efectivo")=>buildLoanPayment(id,e,today,account,amount,ref,rows,catalog,today,false,variant,undefined,opts);
const pending=(rows,key)=>rows.reduce((n,r)=>n+r.remaining[key],0);
test("cronograma pactado exacto 2000 + 200 en cuatro cuotas 550, fechas irregulares y valor residual cero",()=>{
 const e=open(),rows=loanSchedule(e,[e]);assert.deepEqual(rows.map(r=>r.due),custom.customSchedule.map(r=>r.due));assert.deepEqual(rows.map(total),[55000,55000,55000,55000]);assert.equal(rows.at(-1).balance,0);
 assert.equal(rows.reduce((n,r)=>n+total(r),0),220000);assert.equal(summarize("2026-11",[e],false).income,0);assert.equal(summarize("2026-11",[e],false).expense,0);
 assert.ok(estimatedTcea(date,custom)>0);assert.deepEqual(decodeEntries(JSON.stringify([e])),[e]);
 const p=pay(e,"550");assert.equal(loanBalances([p,e]).received,150000);assert.equal(summarize("2026-12",[p,e],false).expense,5000);assert.deepEqual(decodeEntries(JSON.stringify([p,e])),[p,e]);
 assert.throws(()=>pay(e,"100",[e],"local-loan-x","prepay"),/cronograma pactado/);
 assert.throws(()=>buildLoanPayment("local-loan-r",e,today,"Efectivo","100","REF",[e],defaultCatalog,today,false,"refinance",{annualRate:12,method:"simple",frequency:"monthly",count:3,fee:0,insurance:0}),/cronograma pactado/);
});
test("valida fechas, suma de capital, cargos, intereses y frecuencia de 15 días",()=>{
 for(const invalid of [
  {...custom,annualRate:12},
  {...custom,frequency:"monthly"},
  {...custom,customSchedule:custom.customSchedule.slice(1)},
  {...custom,customSchedule:[{...custom.customSchedule[0],capital:50001},...custom.customSchedule.slice(1)]},
  {...custom,customSchedule:[{...custom.customSchedule[0],due:date},...custom.customSchedule.slice(1)]},
  {...custom,customSchedule:[{...custom.customSchedule[0],due:custom.customSchedule[1].due},...custom.customSchedule.slice(1)]},
  {...custom,customSchedule:[{...custom.customSchedule[0],interest:-1},...custom.customSchedule.slice(1)]}
 ])assert.throws(()=>open(invalid));
 const semi=project("2026-12-31",{...base,frequency:"fortnightly"});assert.deepEqual(semi.map(r=>r.due),["2027-01-15","2027-01-30","2027-02-14","2027-03-01"]);
 assert.deepEqual(project("2027-01-01",{...base,frequency:"weekly"}).map(r=>r.due),["2027-01-08","2027-01-15","2027-01-22","2027-01-29"]);
});
test("pago explícito solo de interés en préstamo otorgado mantiene capital y reconcilia componentes",()=>{
 const e=open({...custom,direction:"granted",principal:400000,customSchedule:custom.customSchedule.map(r=>({...r,capital:100000}))});
 const p=pay(e,"100",[e],"local-loan-interest",undefined,{allocation:{capital:0,interest:10000,fee:0,insurance:0}});
 assert.equal(p.loan.allocationMode,"explicit");assert.ok(isBalanced(p));assert.equal(loanBalances([p,e]).granted,400000);
 assert.equal(pending(loanSchedule(e,[p,e]),"interest"),10000);assert.equal(summarize("2026-12",[p,e],false).income,10000);
 assert.deepEqual(decodeEntries(JSON.stringify([p,e])),[p,e]);
 const r=reverseLoanEntry(p,"local-loan-rev",[p,e]);assert.equal(pending(loanSchedule(e,[r,p,e]),"interest"),20000);assert.equal(summarize("2026-12",[r,p,e],false).income,0);assert.deepEqual(decodeEntries(JSON.stringify([r,p,e])),[r,p,e]);
 assert.throws(()=>pay(e,"100",[p,e],"local-loan-over",undefined,{allocation:{capital:0,interest:10001,fee:0,insurance:0}}),/exactamente/);
 assert.throws(()=>pay(e,"101",[p,e],"local-loan-over",undefined,{allocation:{capital:0,interest:10100,fee:0,insurance:0}}),/supera/);
});
test("pago por componentes exacto en USD y reversión, sin duplicar capital como gasto",()=>{
 const account={id:"acct-12345678-1234-4123-8123-123456789aab",name:"USD",type:"bank",currency:"USD",opening:0,openingDate:date,archived:false},cat=replaceAccount(defaultCatalog,account);
 const e=open({...custom,currency:"USD",rate:3750000},account.id,cat);
 const p=pay(e,"100",[e],"local-loan-usd",undefined,{allocation:{capital:5000,interest:5000,fee:0,insurance:0}},"REF",cat,account.id);
 assert.equal(p.legs[0].minor,-10000);assert.equal(p.legs[0].pen,-37500);assert.equal(pending(loanSchedule(e,[p,e]),"capital"),195000);assert.equal(summarize("2026-12",[p,e],false,cat).expense,18750);
 assert.deepEqual(decodeEntries(JSON.stringify([p,e]),cat),[p,e]);
 const r=reverseLoanEntry(p,"local-loan-rev",[p,e]);assert.deepEqual(decodeEntries(JSON.stringify([r,p,e]),cat),[r,p,e]);assert.equal(pending(loanSchedule(e,[r,p,e]),"capital"),200000);
});
test("mora confirmada referencia única; rechaza repetición aunque se revierta, conserva legado sin referencia",()=>{
 const e=open(),m=pay(e,"10",[e],"local-loan-m","mora",undefined," CARGO-01 ");assert.equal(m.loan.moraReference,true);
 assert.equal(loanBalances([m,e]).received,200000);assert.equal(summarize("2026-12",[m,e],false).expense,1000);
 assert.throws(()=>pay(e,"10",[m,e],"local-loan-dup","mora",undefined,"cargo-01"),/ya fue registrada/);
 assert.throws(()=>pay(e,"10",[e],"local-loan-noref","mora",undefined,""),/referencia/);
 const rev=reverseLoanEntry(m,"local-loan-rev",[m,e]);assert.throws(()=>pay(e,"10",[rev,m,e],"local-loan-dup","mora",undefined,"cargo-01"),/ya fue registrada/);
 assert.deepEqual(decodeEntries(JSON.stringify([rev,m,e])),[rev,m,e]);
 const legacy=buildLoanPayment("local-loan-legacy",e,today,"Efectivo","10","",[e],defaultCatalog,today,true,"mora");
 assert.equal(legacy.loan.moraReference,undefined);assert.deepEqual(decodeEntries(JSON.stringify([legacy,e])),[legacy,e]);
 const duplicate={...m,id:"local-loan-forged"};assert.equal(healthy(inspectRaw({"gliwy:local-demo:v1":JSON.stringify([duplicate,m,e])})),false);
});
test("refinanciación pactada de saldo 800 con desembolso adicional 200 conserva asientos y versiones",()=>{
 const e=buildLoanOpening("local-loan-a","2026-12-10","Contrato ficticio","Efectivo",{...base,principal:80000},defaultCatalog,today),terms={annualRate:12,method:"simple",frequency:"monthly",count:4,fee:0,insurance:0};
 const r=buildLoanPayment("local-loan-ref",e,today,"Efectivo","200","REF-NUEVA",[e],defaultCatalog,today,false,"refinance",terms);
 assert.equal(loanBalances([r,e]).received,100000);assert.equal(r.amount,20000);assert.equal(loanSchedule(e,[r,e]).reduce((n,x)=>n+x.capital,0),100000);assert.equal(summarize("2026-12",[r,e],false).expense,0);
 assert.deepEqual(decodeEntries(JSON.stringify([r,e])),[r,e]);
 const rev=reverseLoanEntry(r,"local-loan-rev",[r,e]);assert.equal(loanBalances([rev,r,e]).received,80000);assert.equal(loanSchedule(e,[rev,r,e])[0].interest,0);
});
