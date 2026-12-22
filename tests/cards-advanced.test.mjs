import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog,replaceAccount} from "../app/lib/catalog.ts";
import {validateCard,replaceCard,decodeCards,buildCardEntry,cardDebt,cardSchedule,cardBookValue,cardDebtByCurrency,reverseCardEntry,latestCardOperation} from "../app/lib/cards.ts";
import {isBalanced,decodeEntries,buildReversal} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
import {accountMovement} from "../app/lib/operations.ts";
import {simulateFinancing,estimateMinimum} from "../app/lib/card-financing.ts";
const card={id:"card-12345678-1234-4123-8123-123456789aaa",name:"Crédito USD",issuer:"Emisor prueba",last4:"1234",limit:100000,opened:"2026-12-01",cutDay:20,dueDay:5,archived:false,currency:"USD"};
const a={id:"acct-12345678-1234-4123-8123-123456789aab",name:"USD",type:"bank",currency:"USD",opening:100000,openingRate:3700000,openingDate:"2026-12-01",archived:false};
const c=replaceAccount(defaultCatalog,a),today="2026-12-22",charge={type:"charge",date:"2026-12-20",label:"Compra USD",category:"Otros",amount:"100.01",installments:3,rate:"3.75",originalCurrency:"USD"},payment={type:"payment",date:today,label:"Pago USD",category:"",amount:"40",account:a.id};
test("moneda nativa inmutable, consumo USD con valoración exacta e historial",()=>{
 assert.deepEqual(decodeCards(JSON.stringify([validateCard(card)])),[card]);assert.throws(()=>replaceCard([card],{...card,currency:"EUR"},[]));
 assert.throws(()=>buildCardEntry(card,{...charge,rate:""},"local-card-x",[],c,today));
 const e=buildCardEntry(card,charge,"local-card-a",[],c,today);assert.equal(e.amount,-37504);assert.equal(e.card.minor,10001);assert.ok(isBalanced(e));
 assert.equal(cardDebt([e],card.id),10001);assert.equal(cardBookValue([e],card.id),37504);assert.deepEqual(decodeEntries(JSON.stringify([e]),c),[e]);
 assert.equal(summarize("2026-12",[e],false,c).expense,37504);assert.equal(summarize("2026-12",[e],false,c).currencyBalances[1].balance,100000);
});
test("pago desde cuenta USD con valoración histórica proporcional y liquidación exacta",()=>{
 const e=buildCardEntry(card,charge,"local-card-a",[],c,today),p=buildCardEntry(card,payment,"local-card-b",[e],c,today);
 assert.ok(isBalanced(p));assert.equal(p.amount,15000);assert.equal(accountMovement(p,a.id),-4000);assert.equal(cardDebt([e,p],card.id),6001);assert.equal(cardBookValue([e,p],card.id),22504);
 assert.deepEqual(decodeEntries(JSON.stringify([e,p]),c),[e,p]);assert.throws(()=>buildCardEntry(card,{...payment,account:"Efectivo"},"local-card-x",[e],c,today));
 const q=buildCardEntry(card,{...payment,amount:"60.01"},"local-card-c",[e,p],c,today);assert.equal(q.amount,22504);assert.equal(cardDebt([e,p,q],card.id),0);assert.equal(cardBookValue([e,p,q],card.id),0);
 assert.equal(summarize("2026-12",[e,p,q],false,c).expense,37504);assert.equal(summarize("2026-12",[e,p,q],false,c).currencyBalances[1].balance,89999);
 assert.equal(cardDebtByCurrency([e,p])[1].debt,6001);assert.equal(cardDebtByCurrency([e,p])[0].debt,0);
});
test("pago a diferentes tasas de cargo usa costo histórico medio, no cotización actual",()=>{
 const e=buildCardEntry(card,{...charge,amount:"100",rate:"3.5"},"local-card-a",[],c,today),f=buildCardEntry(card,{...charge,amount:"100",rate:"4"},"local-card-b",[e],c,today);
 const p=buildCardEntry(card,{...payment,amount:"100"},"local-card-c",[f,e],c,today);
 assert.equal(p.amount,37500);assert.equal(cardBookValue([p,f,e],card.id),37500);
});
test("reversión especializada LIFO, restauración de cuenta/deuda, recuperación y doble reversión bloqueada",()=>{
 const e=buildCardEntry(card,charge,"local-card-a",[],c,today),p=buildCardEntry(card,payment,"local-card-b",[e],c,today);
 assert.equal(latestCardOperation([p,e],card.id).id,p.id);assert.throws(()=>reverseCardEntry(card,e,"local-card-r",[p,e]));assert.throws(()=>buildReversal(p,"local-r",[e,p]));
 const r=reverseCardEntry(card,p,"local-card-r",[p,e]);assert.ok(isBalanced(r));assert.equal(cardDebt([r,p,e],card.id),10001);assert.equal(cardBookValue([r,p,e],card.id),37504);assert.equal(accountMovement(r,a.id),4000);
 assert.equal(summarize("2026-12",[r,p,e],false,c).currencyBalances[1].balance,100000);assert.equal(cardSchedule([r,p,e],card.id).reduce((s,i)=>s+i.pending,0),10001);
 assert.deepEqual(decodeEntries(JSON.stringify([r,p,e]),c),[r,p,e]);assert.throws(()=>reverseCardEntry(card,p,"local-card-r2",[r,p,e]));
 const t=reverseCardEntry(card,e,"local-card-r3",[r,p,e]);assert.equal(cardDebt([t,r,p,e],card.id),0);assert.equal(cardBookValue([t,r,p,e],card.id),0);assert.equal(summarize("2026-12",[t,r,p,e],false,c).expense,0);
 assert.deepEqual(decodeEntries(JSON.stringify([t,r,p,e]),c),[t,r,p,e]);assert.throws(()=>reverseCardEntry({...card,limit:9000},p,"local-card-r4",[p,e]));
});
test("simulación sin intereses, ajuste final y tasa anual estimada",()=>{
 const zero=simulateFinancing(10001,0,3,0);assert.equal(zero.rows.at(-1).balance,0);assert.equal(zero.total,10001);assert.equal(zero.rows.reduce((s,r)=>s+r.capital,0),10001);
 const s=simulateFinancing(100000,30,12,0);assert.equal(s.rows.at(-1).balance,0);assert.equal(s.rows.reduce((n,r)=>n+r.capital,0),100000);assert.ok(Math.abs(s.tcea-30)<.1);assert.ok(simulateFinancing(100000,30,12,500).tcea>s.tcea);
 assert.throws(()=>simulateFinancing(100000,-1,12,0));assert.throws(()=>simulateFinancing(100000,30,0,0));
});
test("pago mínimo parametrizable y acotado al capital",()=>{
 const v=estimateMinimum(100000,30,5,3000,500);assert.equal(v.capital,5000);assert.equal(v.remaining,95000);assert.equal(v.total,v.capital+v.interest+500);
 assert.equal(estimateMinimum(100,0,5,3000,0).total,100);assert.throws(()=>estimateMinimum(100000,30,0,0,0));
});
