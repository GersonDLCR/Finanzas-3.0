import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog,replaceAccount} from "../app/lib/catalog.ts";
import {buildEntry,buildReversal,decodeEntries,isBalanced} from "../app/lib/ledger.ts";
import {buildItems,calculateItem} from "../app/lib/movement-detail.ts";
import {occurrenceDate,nextOccurrence,buildOccurrence,validateRule,addMatch,available,accountMovement,matchStale,decodeOperations,reconciliationRows} from "../app/lib/operations.ts";
import {summarize} from "../app/lib/demo.ts";
const catalog=defaultCatalog;
const input={date:"2026-12-22",label:"Compra",category:"Otros",account:"Efectivo",amount:"10.50",type:"expense"};
const items=[{name:"Producto",type:"product",quantity:"2",unitPrice:"4"},{name:"Servicio",type:"service",quantity:"0.5",unitPrice:"5"}];
const uuid="12345678-1234-4123-8123-123456789aaa",uuid2="12345678-1234-4123-8123-123456789aab";
const rule={id:uuid,label:"Internet",type:"expense",account:"Efectivo",category:"Otros",amount:"50",start:"2026-12-31",frequency:"monthly",paused:false};
test("detalle exacto con cantidades fraccionarias y redondeo por línea",()=>{
 assert.equal(calculateItem({name:"x",type:"service",quantity:"0.5",unitPrice:"0.03"}).total,2);
 assert.equal(buildItems(items,1050)[1].total,250);assert.throws(()=>buildItems(items,1049));assert.throws(()=>buildItems([{...items[0],quantity:"0"}],1));
 const e=buildEntry({...input,items},"local-detail",catalog);
 assert.ok(isBalanced(e));assert.equal(e.postings.length,2);assert.equal(summarize("2026-12",[e],false,catalog).expense,1050);
 const r=buildReversal(e,"local-rev",[e]);assert.deepEqual(decodeEntries(JSON.stringify([e,r]),catalog),[e,r]);assert.equal(summarize("2026-12",[e,r],false,catalog).expense,0);
 assert.throws(()=>buildEntry({...input,items,type:"transfer",destination:"Cuenta bancaria"},"local-transfer",catalog));
 assert.equal(decodeEntries(JSON.stringify([{...e,items:[{...e.items[0],total:1},e.items[1]]}]),catalog).length,0);
});
test("recurrencia mensual anclada al día original, años bisiestos y semanal",()=>{
 assert.equal(occurrenceDate(rule,1),"2027-01-31");assert.equal(occurrenceDate(rule,2),"2027-02-28");assert.equal(occurrenceDate(rule,3),"2027-03-31");
 assert.equal(occurrenceDate({...rule,start:"2028-01-31"},1),"2028-02-29");
 assert.equal(occurrenceDate({...rule,frequency:"weekly"},1),"2027-01-07");
});
test("confirmación explícita, futura bloqueada, idempotencia y reversión",()=>{
 const r=validateRule(rule,catalog);assert.equal(r.amount,"50.00");assert.equal(nextOccurrence(r,[]),"2026-12-31");
 assert.throws(()=>buildOccurrence(r,r.start,"",[],catalog,"2026-12-30"));
 assert.throws(()=>buildOccurrence({...r,paused:true},r.start,"",[],catalog,r.start));
 const e=buildOccurrence(r,r.start,"",[],catalog,r.start);assert.ok(isBalanced(e));
 assert.throws(()=>buildOccurrence(r,r.start,"",[e],catalog,r.start));
 const rev=buildReversal(e,"local-rev",[e]);assert.equal(nextOccurrence(r,[e,rev]),"2027-01-31");
 assert.equal(summarize("2026-12",[e,rev],false,catalog).expense,0);
});
test("recurrencia USD exige tasa nueva y respeta archivo",()=>{
 const a={id:"acct-"+uuid,name:"USD",type:"bank",currency:"USD",opening:0,openingDate:"2026-12-01",archived:false};
 const c=replaceAccount(catalog,a),r=validateRule({...rule,account:a.id},c);
 assert.throws(()=>buildOccurrence(r,r.start,"",[],c,r.start));
 const e=buildOccurrence(r,r.start,"3.75",[],c,r.start);assert.equal(e.amount,-18750);assert.equal(e.legs[0].minor,-5000);
 assert.throws(()=>buildOccurrence(r,r.start,"3.75",[],replaceAccount(c,{...a,archived:true}),r.start));
 assert.equal(decodeOperations(JSON.stringify({rules:[r],matches:[]}),replaceAccount(c,{...a,archived:true})).rules.length,1);
});
test("conciliación parcial y múltiple con importes disponibles, reversión y desconciliación",()=>{
 const e=buildEntry(input,"local-a",catalog),f=buildEntry({...input,amount:"20"},"local-b",catalog);
 const rows=reconciliationRows([e,f],catalog,false);
 const m={id:uuid,account:"Efectivo",date:input.date,reference:"Extracto A",amount:-2000,allocations:[{movement:e.id,minor:500},{movement:f.id,minor:1000}],voided:false};
 const matched=addMatch(m,[],rows,catalog);assert.equal(available(e,"Efectivo",matched),550);assert.equal(available(f,"Efectivo",matched),1000);
 assert.throws(()=>addMatch({...m,id:uuid2,allocations:[{movement:e.id,minor:551}]},matched,rows,catalog));
 assert.throws(()=>addMatch({...m,id:uuid2,reference:"Otra",allocations:[{movement:e.id,minor:551}]},matched,rows,catalog));
 assert.throws(()=>addMatch({...m,id:uuid2,reference:"Otra",amount:2000},matched,rows,catalog));
 assert.throws(()=>addMatch({...m,id:uuid2,reference:"Otra",date:"2026-12-21"},matched,rows,catalog));
 assert.equal(matchStale(m,rows),false);assert.equal(matchStale(m,[...rows,buildReversal(e,"local-rev",[e,f])]),true);
 const voided=[{...m,voided:true}];assert.equal(available(e,"Efectivo",voided),1050);
 assert.equal(addMatch({...m,id:uuid2},voided,rows,catalog).length,2);
 assert.deepEqual(decodeOperations(JSON.stringify({rules:[],matches:matched}),catalog).matches,matched);
 assert.equal(summarize("2026-12",[e,f],false,catalog).expense,3050);
});
test("conciliación de transferencias por lado nativo y protección contra exceso de extracto",()=>{
 const a={id:"acct-"+uuid,name:"USD",type:"bank",currency:"USD",opening:0,openingDate:"2026-12-01",archived:false},c=replaceAccount(catalog,a);
 const e=buildEntry({...input,type:"transfer",destination:a.id,amount:"375",destinationAmount:"100"},"local-t",c);
 assert.equal(accountMovement(e,a.id),10000);assert.equal(accountMovement(e,"Efectivo"),-37500);
 const m={id:uuid,account:a.id,date:input.date,reference:"Ingreso USD",amount:10000,allocations:[{movement:e.id,minor:10000}],voided:false};
 assert.equal(addMatch(m,[],[e],c).length,1);assert.throws(()=>addMatch({...m,amount:9999},[],[e],c));
});

test("RF-004 omisión explícita no contabiliza, persiste y respeta fecha final",async()=>{
 const {omitOccurrence,confirmOccurrence,checkOccurrenceHistory}=await import("../app/lib/operations.ts");
 const r=validateRule({...rule,start:"2026-11-30",end:"2026-12-30"},catalog);
 const omitted=omitOccurrence(r,"2026-11-30",[],catalog,"2026-12-23");
 assert.equal(nextOccurrence(omitted,[]),"2026-12-30");
 assert.throws(()=>omitOccurrence(omitted,"2026-11-30",[],catalog,"2026-12-23"));
 assert.throws(()=>omitOccurrence(omitted,"2026-12-30",[],catalog,"2026-12-23"));
 assert.throws(()=>confirmOccurrence(omitted,"2026-11-30","",[],catalog,"2026-12-23"));
 const e=confirmOccurrence(omitted,"2026-12-30","",[],catalog,"2026-12-30");
 assert.equal(nextOccurrence(omitted,[e]),null);assert.equal(summarize("2026-11",[],false,catalog).expense,0);
 const decoded=decodeOperations(JSON.stringify({rules:[omitted],matches:[]}),catalog);assert.deepEqual(decoded.rules,[omitted]);
 assert.throws(()=>validateRule({...r,end:"2026-11-29"},catalog));assert.throws(()=>validateRule({...r,skipped:["2026-12-01"]},catalog));
 assert.throws(()=>checkOccurrenceHistory([omitted],[buildOccurrence(r,"2026-11-30","",[],catalog,"2026-12-23")]));
});
test("AMP-007 misma confirmación recupera el asiento exacto; alteración rechazada",async()=>{
 const {confirmOccurrence}=await import("../app/lib/operations.ts");
 const a={id:"acct-"+uuid,name:"USD",type:"bank",currency:"USD",opening:0,openingDate:"2026-12-01",archived:false},c=replaceAccount(catalog,a),r=validateRule({...rule,account:a.id},c);
 const e=confirmOccurrence(r,r.start,"3.75",[],c,r.start);
 assert.equal(confirmOccurrence(r,r.start,"3.75",[e],c,r.start),e);
 assert.throws(()=>confirmOccurrence(r,r.start,"3.80",[e],c,r.start),/otros datos/);
 assert.equal(confirmOccurrence({...r,paused:true},r.start,"3.75",[e],c,r.start),e);
});
