import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog,replaceAccount} from "../app/lib/catalog.ts";
import {buildCardEntry,cardDebt,cardSchedule,cardBookValue,refundRemaining,reverseCardEntry,replaceCard,decodeCards} from "../app/lib/cards.ts";
import {decodeEntries,isBalanced} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
const today="2026-12-22",card={id:"card-12345678-1234-4123-8123-123456789aaa",name:"Crédito",issuer:"Prueba",last4:"1234",limit:100000,opened:"2026-12-01",cutDay:20,dueDay:5,archived:false};
const charge={type:"charge",date:today,label:"Compra",category:"Otros",amount:"100",installments:3};
const post=(c,input,id,rows=[],catalog=defaultCatalog)=>buildCardEntry(c,{date:today,label:id,category:"Otros",...input},"local-card-"+id,rows,catalog,today);
const summary=(rows,catalog=defaultCatalog)=>summarize("2026-12",rows,false,catalog);
test("devolución comercial vinculada reduce gasto, deuda y última cuota; reversión restaura",()=>{
 const e=post(card,charge,"a"),r=post(card,{type:"refund",amount:"30",refundOf:e.id},"r",[e]),rows=[r,e];
 assert.equal(cardDebt(rows,card.id),7000);assert.equal(refundRemaining(rows,card.id,e.id),7000);assert.equal(cardSchedule(rows,card.id).reduce((s,i)=>s+i.pending,0),7000);
 assert.equal(summary(rows).expense,7000);assert.equal(summary(rows).income,0);assert.ok(isBalanced(r));assert.deepEqual(decodeEntries(JSON.stringify(rows),defaultCatalog),rows);
 assert.throws(()=>post(card,{type:"refund",amount:"71",refundOf:e.id},"bad",rows));
 const rev=reverseCardEntry(card,r,"local-card-rev",rows);assert.equal(summary([rev,...rows]).expense,10000);assert.equal(cardDebt([rev,...rows],card.id),10000);
});
test("disposición no es ingreso o gasto; aumenta activo y pasivo",()=>{
 const e=post(card,{type:"advance",amount:"100",account:"Efectivo"},"adv");
 assert.ok(isBalanced(e));assert.equal(cardDebt([e],card.id),10000);assert.equal(cardSchedule([e],card.id)[0].pending,10000);assert.equal(summary([e]).income,0);assert.equal(summary([e]).expense,0);assert.equal(summary([e]).balance,10000);assert.deepEqual(decodeEntries(JSON.stringify([e]),defaultCatalog),[e]);
});
test("pago cruzado USD/PEN reconoce pérdida y ganancia sin duplicar compra",()=>{
 const c={...card,currency:"USD"},e=post(c,{...charge,rate:"3.75"},"a"),p=post(c,{type:"payment",amount:"50",account:"Efectivo",sourceAmount:"200"},"p",[e]);
 assert.ok(isBalanced(p));assert.equal(cardDebt([p,e],c.id),5000);assert.equal(cardBookValue([p,e],c.id),18750);assert.equal(summary([p,e]).expense,38750);assert.equal(summary([p,e]).balance,-20000);
 const q=post(c,{type:"payment",amount:"50",account:"Efectivo",sourceAmount:"175"},"q",[p,e]);assert.equal(cardDebt([q,p,e],c.id),0);assert.equal(cardBookValue([q,p,e],c.id),0);assert.equal(summary([q,p,e]).income,1250);assert.equal(summary([q,p,e]).net,-37500);assert.deepEqual(decodeEntries(JSON.stringify([q,p,e]),defaultCatalog),[q,p,e]);
 const rev=reverseCardEntry(c,q,"local-card-rev",[q,p,e]);assert.equal(summary([rev,q,p,e]).income,0);assert.equal(cardDebt([rev,q,p,e],c.id),5000);
});
test("pago PEN desde USD conserva valor nativo y tasa",()=>{
 const a={id:"acct-12345678-1234-4123-8123-123456789aab",name:"USD",type:"bank",currency:"USD",opening:100000,openingRate:3700000,openingDate:"2026-12-01",archived:false},cat=replaceAccount(defaultCatalog,a);
 const e=post(card,charge,"a",[],cat),p=post(card,{type:"payment",amount:"100",account:a.id,sourceAmount:"25",sourceRate:"3.75"},"p",[e],cat);
 assert.equal(p.legs[0].minor,-2500);assert.equal(p.legs[0].pen,-9375);assert.equal(summary([p,e],cat).income,625);assert.ok(isBalanced(p));assert.deepEqual(decodeEntries(JSON.stringify([p,e]),cat),[p,e]);
});
test("condiciones versionadas y adicional comparte línea con titular",()=>{
 const member={id:"member-12345678-1234-4123-8123-123456789aab",name:"Adicional ficticia",last4:"4567"};
 const [c]=replaceCard([],{...card,members:[member],tea:35,tcea:40,benefit:"Puntos",points:10},[],today);
 const [d]=replaceCard([c],{...c,limit:120000,tea:37,points:15},[],"2026-12-23");assert.equal(d.history.length,2);assert.equal(d.history[0].tea,35);assert.equal(d.history[1].limit,120000);assert.deepEqual(decodeCards(JSON.stringify([d])),[d]);assert.throws(()=>replaceCard([d],{...d,members:[]},[],today));
 const e=post(d,{...charge,member:member.id},"a");assert.equal(e.card.member,"Adicional ficticia · 4567");assert.equal(cardDebt([e],d.id),10000);
});
