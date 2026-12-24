import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog,replaceAccount} from "../app/lib/catalog.ts";
import {buildEntry,buildMovementWithHistory,buildReversal,decodeEntries,assertFxHistory,isBalanced} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
import {inspectRaw,healthy} from "../app/lib/backup.ts";
const usd={id:"acct-12345678-1234-4123-8123-123456789aaa",name:"Dólares",type:"bank",currency:"USD",opening:10000,openingRate:3500000,openingDate:"2026-12-01",archived:false};
const cat=replaceAccount(defaultCatalog,usd);
const buy={date:"2026-12-10",label:"Compra USD",category:"Otros",account:"Efectivo",type:"transfer",destination:usd.id,amount:"400",destinationAmount:"100"};
const sale={date:"2026-12-20",label:"Venta USD",category:"Otros",account:usd.id,type:"transfer",destination:"Cuenta bancaria",amount:"50",destinationAmount:"200"};
const acquired=buildEntry(buy,"local-buy",cat);
test("venta de divisa con promedio histórico, ganancia y comisión independientes",()=>{
 const e=buildMovementWithHistory({...sale,fee:{account:"Efectivo",category:"Otros",amount:"2"}},"local-sale",cat,[acquired]);
 assert.equal(e.fxCost,18750);assert.equal(e.amount,20000);assert.equal(e.legs[0].pen,-18750);
 assert.ok(isBalanced(e));assert.deepEqual(e.postings.slice(-2),[{account:"Gasto:Otros",debit:200,credit:0},{account:"Ingreso:Diferencia cambiaria",debit:0,credit:1250}]);
 const rows=[e,acquired];assert.deepEqual(decodeEntries(JSON.stringify(rows),cat),rows);assertFxHistory(rows,cat);
 const s=summarize("2026-12",rows,false,cat);assert.equal(s.income,1250);assert.equal(s.expense,200);
 assert.equal(s.currencyBalances[1].balance,15000);
 const closed=buildMovementWithHistory({...sale,date:"2026-12-21",amount:"150",destinationAmount:"500"},"local-all",cat,rows);
 assert.equal(closed.fxCost,56250);assert.equal(closed.postings.at(-1).debit,6250);assertFxHistory([closed,...rows],cat);
 assert.equal(summarize("2026-12",[closed,...rows],false,cat).currencyBalances[1].balance,0);
});
test("reversión posterior no reescribe la venta histórica y permite nueva venta",()=>{
 const e=buildMovementWithHistory(sale,"local-sale",cat,[acquired]);
 const r=buildReversal(e,"local-reverse",[e,acquired],"2027-01-01");
 const rows=[r,e,acquired];assertFxHistory(rows,cat);assert.deepEqual(decodeEntries(JSON.stringify(rows),cat),rows);
 assert.equal(summarize("2026-12",rows,false,cat).income,1250);
 assert.equal(summarize("2027-01",rows,false,cat).income,-1250);
 assert.equal(buildMovementWithHistory({...sale,date:"2027-01-02"},"local-next",cat,rows).fxCost,18750);
});
test("rechaza faltante, costo legado incongruente y cambios retroactivos",()=>{
 assert.throws(()=>buildMovementWithHistory({...sale,amount:"201"},"local-big",cat,[acquired]),/insuficiente/);
 const out=buildEntry({...sale,date:"2026-12-11",type:"expense",amount:"10",rate:"4.00"},"local-legacy",cat);
 assert.throws(()=>buildMovementWithHistory(sale,"local-sale",cat,[out,acquired]),/salida anterior/);
 const e=buildMovementWithHistory(sale,"local-sale",cat,[acquired]);
 const revised=buildEntry({...buy,date:"2026-12-15",amount:"500"},"local-backdated",cat);
 assert.throws(()=>assertFxHistory([revised,e,acquired],cat));
 const sameDay=buildEntry({...buy,date:e.date,amount:"500"},"local-sameday",cat);
 assert.doesNotThrow(()=>assertFxHistory([sameDay,e,acquired],cat));
});
test("respaldo detecta costo inventado aun con asiento equilibrado",()=>{
 const forged=buildEntry(sale,"local-forged",cat,false,19000);
 assert.ok(isBalanced(forged));
 assert.throws(()=>assertFxHistory([forged,acquired],cat));
 const result=inspectRaw({"gliwy:local-demo:v1:catalog:v1":JSON.stringify(cat),"gliwy:local-demo:v1":JSON.stringify([forged,acquired])});
 assert.equal(healthy(result),false);
});
test("EUR: redondeo a céntimos, saldo residual exacto y venta sin diferencia",()=>{
 const account={...usd,name:"Euros",currency:"EUR",opening:3,openingRate:3500000};
 const catalog=replaceAccount(defaultCatalog,account);
 const first=buildMovementWithHistory({...sale,amount:"0.01",destinationAmount:"0.04"},"local-first",catalog,[]);
 assert.equal(first.fxCost,4);assert.equal(first.postings.length,2);
 const last=buildMovementWithHistory({...sale,amount:"0.02",destinationAmount:"0.07"},"local-last",catalog,[first]);
 assert.equal(last.fxCost,7);assert.equal(last.postings.length,2);
 assertFxHistory([last,first],catalog);
 assert.equal(summarize("2026-12",[last,first],false,catalog).currencyBalances[2].balance,0);
});
