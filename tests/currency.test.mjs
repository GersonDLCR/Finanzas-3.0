import test from "node:test";
import assert from "node:assert/strict";
import {parseRate,rateText,toPen} from "../app/lib/currency.ts";
import {defaultCatalog,replaceAccount,decodeCatalog} from "../app/lib/catalog.ts";
import {buildEntry,buildReversal,decodeEntries,openingEntries,isBalanced} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
const usd={id:"acct-12345678-1234-4123-8123-123456789aaa",name:"Dólares",type:"bank",currency:"USD",opening:10000,openingRate:3750000,openingDate:"2026-12-01",archived:false};
const eur={...usd,id:"acct-12345678-1234-4123-8123-123456789aab",name:"Euros",currency:"EUR",opening:0,openingRate:undefined};
const cat=replaceAccount(replaceAccount(defaultCatalog,usd),eur);
const base={date:"2026-12-22",label:"Prueba",category:"Otros",account:usd.id,type:"income",amount:"20",rate:"3.75"};
const transfer={...base,type:"transfer",account:"Efectivo",destination:usd.id,amount:"375",destinationAmount:"100"};
const split={...base,type:"expense",amount:"75",splits:[{account:"Efectivo",amount:"37.50"},{account:usd.id,amount:"10",rate:"3.75"}]};
test("tipo de cambio exacto, seis decimales y redondeo comercial",()=>{
 assert.equal(parseRate("3,756789"),3756789);assert.equal(rateText(3756789),"3.756789");
 assert.equal(toPen(1,3500000),4);assert.equal(toPen(10001,3750000),37504);
 for(const x of ["0","-3","3.1234567","1e1","1001"])assert.throws(()=>parseRate(x));
 assert.throws(()=>toPen(1,1));assert.throws(()=>toPen(9999999999,2000000));
});
test("apertura extranjera patrimonial y moneda inmutable",()=>{
 const [e]=openingEntries(cat);assert.equal(e.amount,37500);assert.equal(e.legs[0].minor,10000);assert.ok(isBalanced(e));
 const s=summarize("2026-12",[],false,cat);assert.equal(s.balance,0);assert.equal(s.income,0);assert.equal(s.currencyBalances[1].balance,10000);
 assert.deepEqual(decodeCatalog(JSON.stringify(cat)),cat);
 assert.throws(()=>replaceAccount(cat,{...usd,currency:"EUR"}));assert.throws(()=>replaceAccount(cat,{...usd,openingRate:3700000}));
 assert.throws(()=>replaceAccount(defaultCatalog,{...usd,openingRate:undefined}));
});
test("ingreso extranjero con equivalencia PEN y recuperación",()=>{
 const e=buildEntry(base,"local-fx",cat);assert.equal(e.amount,7500);assert.ok(isBalanced(e));
 const s=summarize("2026-12",[e],false,cat);assert.equal(s.income,7500);assert.equal(s.currencyBalances[1].balance,12000);assert.equal(s.balance,0);
 assert.deepEqual(decodeEntries(JSON.stringify([e]),cat),[e]);assert.throws(()=>buildEntry({...base,rate:""},"local-bad",cat));
 assert.equal(decodeEntries(JSON.stringify([{...e,legs:[{...e.legs[0],minor:999}]}]),cat).length,0);
});
test("transferencias cruzadas, valoración acordada y reversión",()=>{
 const e=buildEntry(transfer,"local-cross",cat),f=buildEntry({...transfer,account:usd.id,destination:eur.id,amount:"20",destinationAmount:"18",exchangeValue:"75"},"local-other",cat);
 const s=summarize("2026-12",[e,f],false,cat);assert.equal(s.balance,-37500);assert.equal(s.currencyBalances[1].balance,18000);assert.equal(s.currencyBalances[2].balance,1800);assert.equal(s.net,0);
 assert.ok(isBalanced(e)&&isBalanced(f));const r=buildReversal(f,"local-rev",[e,f]);assert.ok(isBalanced(r));assert.deepEqual(decodeEntries(JSON.stringify([e,f,r]),cat),[e,f,r]);
 assert.equal(summarize("2026-12",[e,f,r],false,cat).currencyBalances[1].balance,20000);
 assert.throws(()=>buildEntry({...transfer,account:usd.id,destination:eur.id,exchangeValue:""},"local-bad",cat));
});
test("transferencia entre dos cuentas USD requiere T/C y no altera saldo USD total",()=>{
 const other={...eur,id:"acct-12345678-1234-4123-8123-123456789aac",name:"Otra USD",currency:"USD"};
 const c=replaceAccount(cat,other), e=buildEntry({...base,type:"transfer",destination:other.id},"local-same",c);
 assert.equal(e.legs[1].minor,2000);assert.equal(e.amount,7500);assert.equal(summarize("2026-12",[e],false,c).currencyBalances[1].balance,10000);
 assert.deepEqual(decodeEntries(JSON.stringify([e]),c),[e]);
});
test("pago combinado exacto con único gasto y reversión",()=>{
 const e=buildEntry(split,"local-mix",cat);assert.equal(e.amount,-7500);assert.equal(e.postings.length,3);assert.ok(isBalanced(e));assert.equal(e.postings.filter(p=>p.account.startsWith("Gasto:")).length,1);
 const s=summarize("2026-12",[e],false,cat);assert.equal(s.expense,7500);assert.equal(s.balance,-3750);assert.equal(s.currencyBalances[1].balance,9000);
 const r=buildReversal(e,"local-rev",[e]);assert.equal(summarize("2026-12",[e,r],false,cat).expense,0);assert.deepEqual(decodeEntries(JSON.stringify([e,r]),cat),[e,r]);
 assert.throws(()=>buildEntry({...split,amount:"74.99"},"local-x",cat));assert.throws(()=>buildEntry({...split,splits:[split.splits[0],split.splits[0]]},"local-x",cat));
 assert.throws(()=>buildEntry(split,"local-x",replaceAccount(cat,{...usd,archived:true})));
 assert.equal(decodeEntries(JSON.stringify([e]),replaceAccount(cat,{...usd,archived:true})).length,1);
});
test("ingreso repartido entre cinco cuentas, seis apuntes y total único",()=>{
 const e=buildEntry({...split,type:"income",amount:"5",splits:[{account:"Efectivo",amount:"1"},{account:"Cuenta bancaria",amount:"1"},{account:"Billetera digital",amount:"1"},{account:usd.id,amount:"1",rate:"1"},{account:eur.id,amount:"1",rate:"1"}]},"local-five",cat);
 assert.equal(e.postings.length,6);assert.ok(isBalanced(e));assert.equal(summarize("2026-12",[e],false,cat).income,500);
 assert.deepEqual(decodeEntries(JSON.stringify([e]),cat),[e]);
});
