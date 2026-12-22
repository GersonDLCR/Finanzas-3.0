import test from "node:test";
import assert from "node:assert/strict";
import {parseCents, buildEntry, buildReversal, isBalanced, decodeEntries} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
const base={date:"2026-12-22",label:"Prueba",category:"Trabajo",account:"Efectivo",amount:"12.34",type:"income"};
test("parseo decimal exacto",()=>{assert.equal(parseCents("0,01"),1);assert.equal(parseCents("345.67"),34567);for(const v of ["0","-2","1.001","1e3","NaN","100000000",""])assert.throws(()=>parseCents(v));});
test("ingreso y gasto equilibran debe y haber",()=>{for(const type of ["income","expense"]){const e=buildEntry({...base,type},"local-prueba");assert.ok(isBalanced(e));assert.equal(e.amount,type==="income"?1234:-1234);assert.equal(e.postings[0].debit,type==="income"?1234:0);}});
test("rechaza fechas imposibles o anteriores al saldo inicial y cuentas inexistentes",()=>{for(const patch of [{date:"2026-02-30"},{date:"2026-10-31"},{account:"Otra"},{category:"Otra"},{label:" "}])assert.throws(()=>buildEntry({...base,...patch},"local-prueba"));});
test("recuperación local valida y reconstruye asientos, elimina duplicados",()=>{const e=buildEntry(base,"local-prueba");const result=decodeEntries(JSON.stringify([e,e,{...e,id:"local-invalido",amount:"100"}]));assert.equal(result.length,1);assert.ok(isBalanced(result[0]));assert.deepEqual(decodeEntries("invalid"),[]);});
test("resumen sin doble conteo y periodo anterior intacto",()=>{const e=buildEntry(base,"local-prueba");const orig=summarize("2026-12"),next=summarize("2026-12",[e]);assert.equal(next.income-orig.income,1234);assert.equal(next.balance-orig.balance,1234);assert.equal(next.net-orig.net,1234);assert.deepEqual(summarize("2026-11",[e]),summarize("2026-11"));});
test("transferencia mueve dos cuentas sin cambiar liquidez ni resultado",()=>{
 const t=buildEntry({...base,type:"transfer",destination:"Cuenta bancaria"},"local-t");
 assert.ok(isBalanced(t));const before=summarize("2026-12"),after=summarize("2026-12",[t]);
 assert.equal(after.balance,before.balance);assert.equal(after.income,before.income);assert.equal(after.expense,before.expense);
 assert.equal(after.balances[0].balance,before.balances[0].balance-1234);
 assert.equal(after.balances[1].balance,before.balances[1].balance+1234);
 for(const destination of ["Efectivo","Otra",undefined])assert.throws(()=>buildEntry({...base,type:"transfer",destination},"local-t"));
});
test("reversión conserva original y restaura saldo, ingreso, gasto y transferencias",()=>{
 const before=summarize("2026-12");
 for(const type of ["income","expense","transfer"]){
  const entry=buildEntry({...base,type,destination:"Cuenta bancaria"},"local-entry");
  const rev=buildReversal(entry,"local-rev",[]);
  assert.ok(isBalanced(rev));
  assert.deepEqual(rev.postings,entry.postings.map(p=>({account:p.account,debit:p.credit,credit:p.debit})));
  const after=summarize("2026-12",[rev,entry]);
  assert.equal(after.rows.length,before.rows.length+2);assert.equal(after.income,before.income);assert.equal(after.expense,before.expense);
  assert.deepEqual(after.balances,before.balances);
  assert.ok(after.reversedIds.has(entry.id));
  assert.throws(()=>buildReversal(entry,"local-dup",[rev]));assert.throws(()=>buildReversal(rev,"local-invalid",[]));
 }
});
test("lectura de reversiones y transferencias, migración v1 e integridad",()=>{
 const t=buildEntry({...base,type:"transfer",destination:"Cuenta bancaria"},"local-t");
 const rev=buildReversal(t,"local-r",[]);
 const duplicate={...rev,id:"local-r2"};
 const legacy=buildEntry(base,"local-old");delete legacy.kind;
 const data=decodeEntries(JSON.stringify([rev,duplicate,t,legacy,{...rev,id:"local-orphan",reversalOf:"local-falta"}]));
 assert.deepEqual(data.map(e=>e.id),["local-r","local-t","local-old"]);
 assert.equal(data[2].kind,"income");assert.ok(data.every(isBalanced));
});
