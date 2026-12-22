import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog,replaceAccount} from "../app/lib/catalog.ts";
import {buildLoanOpening,buildLoanPayment,loanSchedule,loanBalancesByCurrency,estimatedTcea,reverseLoanEntry} from "../app/lib/loans.ts";
import {decodeEntries,isBalanced} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
const date="2026-12-01",today="2026-12-22",contract={direction:"received",party:"Acreedor ficticio",principal:100000,annualRate:12,method:"simple",frequency:"monthly",count:4,fee:200,insurance:100};
const account={id:"acct-12345678-1234-4123-8123-123456789aab",name:"USD",type:"bank",currency:"USD",opening:0,openingDate:date,archived:false};
const cat=replaceAccount(defaultCatalog,account),open=(c=contract,a="Efectivo")=>buildLoanOpening("local-loan-a",date,"Contrato",a,c,cat,today);
const pay=(e,amount,rows=[e],id="local-loan-b",variant,terms,a="Efectivo",day=today)=>buildLoanPayment(id,e,day,a,amount,"REF",rows,cat,today,false,variant,terms);
const capital=(e,rows)=>loanSchedule(e,rows).reduce((n,r)=>n+r.remaining.capital,0);
test("USD nativo, históricos PEN, cobro y liquidación exacta",()=>{
 const e=open({...contract,currency:"USD",rate:3750000,direction:"granted",insurance:0},account.id);
 assert.equal(e.amount,-375000);assert.equal(e.legs[0].minor,-100000);
 const p=pay(e,"262",[e],"local-loan-b",undefined,undefined,account.id),q=pay(e,"786",[p,e],"local-loan-c",undefined,undefined,account.id);
 assert.equal(p.legs[0].minor,26200);assert.equal(p.amount,98250);assert.equal(capital(e,[p,e]),75000);
 assert.equal(loanBalancesByCurrency([p,e]).find(x=>x.currency==="USD").granted,75000);assert.equal(loanBalancesByCurrency([p,e])[0].granted,0);
 assert.equal(capital(e,[q,p,e]),0);assert.ok(isBalanced(q));const sum=summarize("2026-12",[q,p,e],false,cat);assert.equal(sum.income,18000);assert.equal(sum.currencyBalances.find(x=>x.currency==="USD").balance,4800);assert.deepEqual(decodeEntries(JSON.stringify([q,p,e]),cat),[q,p,e]);
 const rev=reverseLoanEntry(q,"local-loan-r",[q,p,e]);assert.equal(rev.legs[0].minor,-78600);assert.deepEqual(decodeEntries(JSON.stringify([rev,q,p,e]),cat),[rev,q,p,e]);assert.equal(capital(e,[rev,q,p,e]),75000);
});
test("amortización reduce solo capital y reinicia cuotas, reversión restaura versión",()=>{
 const e=open(),p=pay(e,"200",[e],"local-loan-b","prepay");assert.equal(capital(e,[p,e]),80000);assert.equal(loanSchedule(e,[p,e])[0].due,"2027-01-22");assert.equal(loanSchedule(e,[p,e])[0].interest,800);assert.equal(summarize("2026-12",[p,e],false,cat).expense,0);assert.ok(isBalanced(p));assert.deepEqual(decodeEntries(JSON.stringify([p,e]),cat),[p,e]);
 const q=pay(e,"100",[p,e],"local-loan-c");assert.equal(capital(e,[q,p,e]),71100);assert.deepEqual(decodeEntries(JSON.stringify([q,p,e]),cat),[q,p,e]);assert.throws(()=>reverseLoanEntry(p,"local-loan-r",[q,p,e]));
 const r=reverseLoanEntry(p,"local-loan-r",[p,e]);assert.equal(capital(e,[r,p,e]),100000);assert.equal(loanSchedule(e,[r,p,e])[0].due,"2027-01-01");
});
test("refinanciación con desembolso adicional, términos nuevos y amortización posterior",()=>{
 const e=open(),terms={annualRate:24,method:"simple",frequency:"monthly",count:6,fee:0,insurance:0};
 const r=pay(e,"200",[e],"local-loan-r","refinance",terms);assert.equal(capital(e,[r,e]),120000);assert.equal(r.amount,20000);assert.equal(loanSchedule(e,[r,e])[0].interest,2400);assert.equal(loanSchedule(e,[r,e]).length,6);assert.equal(summarize("2026-12",[r,e],false,cat).expense,0);
 const a=pay(e,"200",[r,e],"local-loan-p","prepay");assert.equal(capital(e,[a,r,e]),100000);assert.equal(loanSchedule(e,[a,r,e])[0].interest,2000);assert.equal(loanSchedule(e,[a,r,e]).length,6);assert.deepEqual(decodeEntries(JSON.stringify([a,r,e]),cat),[a,r,e]);
 const rev=reverseLoanEntry(a,"local-loan-v",[a,r,e]);assert.equal(capital(e,[rev,a,r,e]),120000);assert.deepEqual(decodeEntries(JSON.stringify([rev,a,r,e]),cat),[rev,a,r,e]);
});
test("mora pagada no afecta capital, exige atraso y preserva recuperación",()=>{
 const e=open({...contract,frequency:"daily"}),p=pay(e,"10",[e],"local-loan-m","mora");assert.equal(capital(e,[p,e]),100000);assert.equal(summarize("2026-12",[p,e],false,cat).expense,1000);assert.ok(isBalanced(p));assert.deepEqual(decodeEntries(JSON.stringify([p,e]),cat),[p,e]);assert.throws(()=>pay(open(),"10",[open()],"local-loan-x","mora"));assert.throws(()=>pay(e,"20",[e],"local-loan-x","prepay"));
});
test("prepayment blocks partial installment and supports total cancellation; TCEA is estimated",()=>{
 const e=open(),p=pay(e,"10");assert.throws(()=>pay(e,"20",[p,e],"local-loan-x","prepay"));const r=pay(e,"1000",[e],"local-loan-z","prepay");assert.equal(loanSchedule(e,[r,e]).length,0);assert.deepEqual(decodeEntries(JSON.stringify([r,e]),cat),[r,e]);
 assert.ok(estimatedTcea(date,contract)>12);assert.ok(estimatedTcea(date,{...contract,annualRate:0,fee:0,insurance:0})<0.00001);
});
