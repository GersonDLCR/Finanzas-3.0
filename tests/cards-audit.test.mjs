import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog,replaceAccount} from "../app/lib/catalog.ts";
import {buildCardEntry,assertCardHistory,cardDebt,cardBookValue,cardSchedule,cardCycleOverview,reverseCardEntry,replaceCard,decodeCards} from "../app/lib/cards.ts";
import {decodeEntries,isBalanced} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
import {accountMovement} from "../app/lib/operations.ts";
import {inspectRaw,healthy} from "../app/lib/backup.ts";
const today="2026-12-24", card={id:"card-12345678-1234-4123-8123-123456789aaa",name:"Crédito ficticio",issuer:"Emisor demo",last4:"1234",limit:200000,opened:"2026-11-01",cutDay:20,dueDay:5,archived:false};
const op=(input,id,rows=[],c=card,catalog=defaultCatalog)=>buildCardEntry(c,{date:"2026-12-20",label:id,category:"Otros",...input},"local-card-"+id,rows,catalog,today);
const advance={type:"advance",amount:"1000",account:"Efectivo",advanceFee:"30",advanceFeeCategory:"Otros"};
test("disposición autorizada: bruto 1000, neto 970, comisión 30, deuda y efectivo correctos",()=>{
 const e=op(advance,"advance");
 assert.equal(cardDebt([e],card.id),100000);assert.equal(cardBookValue([e],card.id),100000);assert.equal(cardSchedule([e],card.id)[0].pending,100000);
 assert.deepEqual(e.postings,[{account:"Activo:Efectivo",debit:97000,credit:0},{account:"Pasivo:"+card.id,debit:0,credit:100000},{account:"Gasto:Otros",debit:3000,credit:0}]);
 assert.equal(accountMovement(e,"Efectivo"),97000);assert.ok(isBalanced(e));
 const s=summarize("2026-12",[e],false,defaultCatalog);assert.equal(s.income,0);assert.equal(s.expense,3000);assert.equal(s.balance,97000);
 const rev=reverseCardEntry(card,e,"local-card-reversal",[e]);assert.equal(cardDebt([rev,e],card.id),0);assert.equal(summarize("2026-12",[rev,e],false).expense,0);
 assert.deepEqual(decodeEntries(JSON.stringify([rev,e])),[rev,e]);assertCardHistory([rev,e],[card]);
 for(const x of [{advanceFee:"1000"},{advanceFee:"-1"},{advanceFee:"5.001"},{advanceFeeCategory:"missing"}])assert.throws(()=>op({...advance,...x},"bad"));
 assert.throws(()=>op({...advance,amount:"2001"},"overlimit"));
});
test("disposición USD: neto nativo, comisión PEN por diferencia de redondeo y pago total sin duplicación",()=>{
 const account={id:"acct-12345678-1234-4123-8123-123456789aab",name:"Cuenta USD",type:"bank",currency:"USD",opening:0,openingDate:"2026-11-01",archived:false};
 const catalog=replaceAccount(defaultCatalog,account),c={...card,currency:"USD"};
 const e=op({...advance,amount:"100.01",advanceFee:"3.00",rate:"3.75",account:account.id},"usd",[],c,catalog);
 assert.equal(e.legs[0].minor,9701);assert.equal(e.legs[0].pen,36379);assert.equal(e.postings[2].debit,1125);assert.ok(isBalanced(e));
 const pay=op({type:"payment",amount:"100.01",account:account.id},"pay",[e],c,catalog);
 assert.equal(cardDebt([pay,e],c.id),0);assert.equal(summarize("2026-12",[pay,e],false,catalog).expense,1125);
 assert.deepEqual(decodeEntries(JSON.stringify([pay,e]),catalog),[pay,e]);assertCardHistory([pay,e],[c]);
 const exact=op({...advance,amount:"100",advanceFee:"3",rate:"3.50",account:account.id},"exact",[],c,catalog);assert.deepEqual(exact.postings.map(p=>[p.debit,p.credit]),[[33950,0],[0,35000],[1050,0]]);
});
test("producto versionado y canal de compra válido, no modifica la tasa ni operación anterior",()=>{
 const [a]=replaceCard([],{...card,product:"Clásica",tea:30,tcea:35},[],"2026-11-01");
 const e=op({type:"charge",amount:"100",channel:"internet"},"purchase",[],a);
 const [b]=replaceCard([a],{...a,product:"Oro",tea:35},[e],"2026-12-23");
 assert.equal(b.history[0].product,"Clásica");assert.equal(b.history[1].product,"Oro");assert.equal(e.card.channel,"internet");
 assert.deepEqual(decodeCards(JSON.stringify([b])),[b]);assert.throws(()=>decodeCards(JSON.stringify([{...b,product:"Alterado"}])));assert.deepEqual(decodeEntries(JSON.stringify([e])),[e]);
 assert.throws(()=>op({type:"charge",amount:"100",channel:"invalid"},"bad"));
 assert.throws(()=>op({type:"charge",chargeType:"interest",amount:"100",channel:"pos"},"bad"));
});
test("saldo facturado, proyectado y vencido son distintos; cuotas exactas y abonos FIFO",()=>{
 const e=op({type:"charge",amount:"300",installments:3,date:"2026-12-19"},"purchase");
 const p=op({type:"payment",amount:"40",account:"Efectivo"},"pay",[e]);
 assert.deepEqual(cardCycleOverview([p,e],card.id,"2026-12-19"),{pending:30000,billed:0,overdue:0,unbilled:30000});
 assert.deepEqual(cardCycleOverview([p,e],card.id,"2026-12-24"),{pending:26000,billed:6000,overdue:0,unbilled:20000});
 assert.deepEqual(cardCycleOverview([p,e],card.id,"2027-01-06"),{pending:26000,billed:6000,overdue:6000,unbilled:20000});
});
test("respaldo rechaza deuda negativa aun con asientos equilibrados, devolución huérfana y orden inválido",()=>{
 const e=op({type:"charge",amount:"100"},"purchase"),b=op({type:"charge",amount:"200"},"other"),p=op({type:"payment",amount:"200",account:"Efectivo"},"pay",[b,e]);
 const raw=rows=>({"gliwy:local-demo:v1":JSON.stringify(rows),"gliwy:local-demo:v1:cards:v1":JSON.stringify([card])});
 assert.ok(isBalanced(p));assert.equal(healthy(inspectRaw(raw([p,b,e]))),true);
 assert.equal(healthy(inspectRaw(raw([p,e]))),false);
 const r=op({type:"refund",amount:"30",refundOf:b.id},"refund",[b,e]);
 assert.equal(healthy(inspectRaw(raw([r,e]))),false);
 const rev=reverseCardEntry(card,e,"local-card-rev",[e]);
 assert.equal(healthy(inspectRaw(raw([rev,b,e]))),false);
 const p2=op({type:"payment",amount:"50",account:"Efectivo",date:"2026-12-21"},"pay2",[e]),r2=reverseCardEntry(card,p2,"local-card-r2",[p2,e]),r3=reverseCardEntry(card,e,"local-card-r3",[r2,p2,e]);
 assertCardHistory([r3,r2,p2,e],[card]);assert.equal(healthy(inspectRaw(raw([r3,r2,p2,e]))),true);
});

test("criterios locales: dos instrumentos comparten línea y un abono parcial resta deuda sin nuevo gasto",()=>{
 const member={id:"member-12345678-1234-4123-8123-123456789aab",name:"Adicional prueba",last4:"5678"};
 const c={...card,limit:100000,members:[member]};
 const a=op({type:"charge",amount:"300",channel:"pos"},"titular",[],c);
 const b=op({type:"charge",amount:"200",member:member.id,channel:"internet"},"adicional",[a],c);
 assert.equal(cardDebt([b,a],c.id),50000);assert.equal(c.limit-cardDebt([b,a],c.id),50000);
 assert.throws(()=>op({type:"charge",amount:"500.01",member:member.id},"exceso",[b,a],c));
 const p=op({type:"payment",amount:"250",account:"Efectivo"},"abono",[b,a],c);
 assert.equal(cardDebt([p,b,a],c.id),25000);assert.equal(summarize("2026-12",[p,b,a],false).expense,50000);
 assertCardHistory([p,b,a],[c]);
 const a2=op({...advance,amount:"515",advanceFee:"15"},"advance2");
 assert.equal(cardDebt([a2],card.id),51500);assert.equal(accountMovement(a2,"Efectivo"),50000);
 const plan=op({type:"charge",amount:"600",installments:3},"plan");assert.deepEqual(cardSchedule([plan],card.id).map(i=>i.amount),[20000,20000,20000]);
 const paid=op({type:"payment",amount:"250",account:"Efectivo"},"part",[plan]);assert.equal(cardDebt([paid,plan],card.id),35000);assert.equal(summarize("2026-12",[paid,plan],false).expense,60000);
});
