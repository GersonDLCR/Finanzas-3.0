import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog,replaceAccount} from "../app/lib/catalog.ts";
import {validateCard,replaceCard,decodeCards,buildCardEntry,cardDebt,cardSchedule,firstCut,dueForCut,installmentsOf} from "../app/lib/cards.ts";
import {isBalanced,decodeEntries,buildReversal} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
import {accountMovement} from "../app/lib/operations.ts";
const card={id:"card-12345678-1234-4123-8123-123456789aaa",name:"Crédito prueba",issuer:"Emisor prueba",last4:"1234",limit:100000,opened:"2026-12-01",cutDay:20,dueDay:5,archived:false};
const today="2026-12-22",charge={type:"charge",date:"2026-12-20",label:"Compra",category:"Otros",amount:"100.01",installments:3};
const payment={type:"payment",date:today,label:"Pago parcial",category:"",amount:"40",account:"Efectivo"};
test("ficha de tarjeta: dígitos, línea positiva, fechas, archivo y ciclo fijo",()=>{
 assert.deepEqual(decodeCards(JSON.stringify([validateCard(card)])),[card]);
 assert.throws(()=>validateCard({...card,last4:"1234567890123456"}));assert.throws(()=>validateCard({...card,cutDay:31}));
 assert.throws(()=>replaceCard([card],{...card,cutDay:21},[]));
 const e=buildCardEntry(card,charge,"local-card-a",[],defaultCatalog,today);
 assert.throws(()=>replaceCard([card],{...card,archived:true},[e]));assert.throws(()=>replaceCard([card],{...card,limit:999},[e]));
 assert.equal(replaceCard([card],{...card,limit:200000},[e])[0].limit,200000);
});
test("consumo en partida doble: gasto y pasivo, no afecta liquidez",()=>{
 const e=buildCardEntry(card,charge,"local-card-a",[],defaultCatalog,today);
 assert.ok(isBalanced(e));assert.deepEqual(e.postings,[{account:"Gasto:Otros",debit:10001,credit:0},{account:"Pasivo:"+card.id,debit:0,credit:10001}]);
 assert.equal(cardDebt([e],card.id),10001);const s=summarize("2026-12",[e],false,defaultCatalog);
 assert.equal(s.expense,10001);assert.equal(s.balance,0);assert.equal(s.net,-10001);assert.equal(accountMovement(e,"Efectivo"),0);
 assert.deepEqual(decodeEntries(JSON.stringify([e])),[e]);assert.throws(()=>buildReversal(e,"local-r",[e]));
});
test("pago parcial/total no duplica gasto; solo reduce deuda y disponibilidad de cuenta",()=>{
 const e=buildCardEntry(card,charge,"local-card-a",[],defaultCatalog,today),p=buildCardEntry(card,payment,"local-card-b",[e],defaultCatalog,today);
 assert.ok(isBalanced(p));assert.equal(cardDebt([e,p],card.id),6001);assert.equal(accountMovement(p,"Efectivo"),-4000);
 const s=summarize("2026-12",[e,p],false,defaultCatalog);assert.equal(s.expense,10001);assert.equal(s.balance,-4000);assert.equal(s.income,0);
 assert.equal(cardDebt([e,p],card.id,"2026-12-20"),10001);
 const q=buildCardEntry(card,{...payment,amount:"60.01"},"local-card-c",[e,p],defaultCatalog,today);assert.equal(cardDebt([e,p,q],card.id),0);
 assert.deepEqual(decodeEntries(JSON.stringify([e,p,q])),[e,p,q]);assert.throws(()=>buildCardEntry(card,{...payment,amount:"60.02"},"local-card-c",[e,p],defaultCatalog,today));
 assert.equal(replaceCard([card],{...card,archived:true},[e,p,q])[0].archived,true);
});
test("cuotas exactas, calendario inclusivo, cruce de año, pago FIFO",()=>{
 assert.equal(firstCut("2026-12-20",20),"2026-12-20");assert.equal(firstCut("2026-12-21",20),"2027-01-20");
 assert.equal(dueForCut("2026-12-20",5),"2027-01-05");assert.equal(dueForCut("2026-12-05",20),"2026-12-20");
 const e=buildCardEntry(card,charge,"local-card-a",[],defaultCatalog,today),p=buildCardEntry(card,payment,"local-card-b",[e],defaultCatalog,today);
 assert.deepEqual(installmentsOf(e.card).map(i=>i.amount),[3334,3334,3333]);
 const rows=cardSchedule([e,p],card.id);assert.deepEqual(rows.map(i=>i.paid),[3334,666,0]);assert.deepEqual(rows.map(i=>i.pending),[0,2668,3333]);assert.equal(rows.reduce((n,i)=>n+i.pending,0),cardDebt([e,p],card.id));
});
test("consumo internacional en PEN facturado, cargos reales de una cuota",()=>{
 const e=buildCardEntry(card,{...charge,amount:"375",originalCurrency:"USD",originalAmount:"100"},"local-card-fx",[],defaultCatalog,today);assert.equal(e.card.originalMinor,10000);assert.equal(e.amount,-37500);
 const fee=buildCardEntry(card,{...charge,amount:"10",chargeType:"fee",installments:1},"local-card-fee",[e],defaultCatalog,today);assert.ok(isBalanced(fee));assert.equal(fee.card.installments,1);
 assert.throws(()=>buildCardEntry(card,{...charge,chargeType:"interest",installments:2},"local-card-bad",[],defaultCatalog,today));
 assert.throws(()=>buildCardEntry(card,{...charge,originalCurrency:"EUR",originalAmount:""},"local-card-bad",[],defaultCatalog,today));
 assert.equal(decodeEntries(JSON.stringify([{...e,card:{...e.card,minor:1}}])).length,0);
});
test("rechazo de sobrelínea, operaciones futuras, retroactivas y cuentas no PEN",()=>{
 const e=buildCardEntry(card,charge,"local-card-a",[],defaultCatalog,today);
 for(const input of [{...charge,amount:"1000"},{...charge,date:"2026-12-19"},{...charge,date:"2026-12-23"}])assert.throws(()=>buildCardEntry(card,input,"local-card-bad",[e],defaultCatalog,today));
 const a={id:"acct-12345678-1234-4123-8123-123456789aab",name:"USD",type:"bank",currency:"USD",opening:0,openingDate:"2026-12-01",archived:false};
 assert.throws(()=>buildCardEntry(card,{...payment,account:a.id},"local-card-bad",[e],replaceAccount(defaultCatalog,a),today));
 assert.throws(()=>buildCardEntry({...card,archived:true},charge,"local-card-bad",[],defaultCatalog,today));
 assert.throws(()=>buildCardEntry(card,{...charge,amount:"0.01",installments:3},"local-card-bad",[],defaultCatalog,today));
});
