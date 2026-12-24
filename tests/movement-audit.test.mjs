import test from "node:test";
import assert from "node:assert/strict";
import {buildEntry,buildReversal,decodeEntries,isBalanced} from "../app/lib/ledger.ts";
import {defaultCatalog,replaceAccount} from "../app/lib/catalog.ts";
import {calculateItem} from "../app/lib/movement-detail.ts";
import {accountMovement,addMatch,decodeOperations,emptyOperations} from "../app/lib/operations.ts";
import {summarize, movementExpense} from "../app/lib/demo.ts";
import {spendFor,emptyPlanning} from "../app/lib/planning.ts";
import {accountArchiveReasons} from "../app/lib/account-archive.ts";
import {parseStatementCSV,mergeStatementLines,checkStatementMatch} from "../app/lib/statement-import.ts";
import {inspectRaw,healthy} from "../app/lib/backup.ts";
import {workspaceKey} from "../app/lib/workspaces.ts";
const c=defaultCatalog,date="2026-12-22",uuid="12345678-1234-4123-8123-123456789abc";
const base={date,label:"Prueba de movimiento",category:"Hogar",account:"Efectivo",amount:"100.00",type:"expense"};
const item={name:"Producto",quantity:"2.5",unitPrice:"40.00",type:"product",discount:"5.25",surcharge:"2.00"};
test("RF-006 descuentos y recargos exactos, total conciliado y reconstrucción",()=>{
 const i=calculateItem(item);assert.equal(i.total,9675);assert.equal(i.discount,525);assert.equal(i.surcharge,200);
 const e=buildEntry({...base,amount:"96.75",items:[item]},"local-item");
 assert(isBalanced(e));assert.deepEqual(decodeEntries(JSON.stringify([e])),[e]);
 assert.throws(()=>buildEntry({...base,items:[item]},"local-item"));
 for(const patch of [{discount:"100.01"},{discount:"-1"},{surcharge:"1.001"},{discount:"100",surcharge:"0"}])assert.throws(()=>calculateItem({...item,...patch}));
 const old=calculateItem({name:"Antiguo",quantity:"1",unitPrice:"2",type:"product"});
 assert.deepEqual(old,{name:"Antiguo",quantity:1000,unitPrice:200,total:200,type:"product"});
});
const usd=replaceAccount(c,{id:"acct-"+uuid,name:"USD",type:"bank",currency:"USD",opening:0,openingDate:"2026-11-01",archived:false});
const fee={account:"Efectivo",category:"Otros",amount:"3.50"};
test("RF-007 comisión de transferencia PEN, resultados, reversión posterior y moneda nativa",()=>{
 for(const [catalog,destination,received] of [[c,"Cuenta bancaria",""],[usd,"acct-"+uuid,"25"]]){
  const e=buildEntry({...base,type:"transfer",destination,destinationAmount:received,fee},"local-transfer",catalog);
  assert(isBalanced(e));assert.equal(accountMovement(e,"Efectivo"),-10350);assert.equal(accountMovement(e,destination),destination==="Cuenta bancaria"?10000:2500);
  assert.equal(movementExpense(e),350);assert.equal(summarize("2026-12",[e],false,catalog).expense,350);assert.equal(spendFor("2026-12","Otros",[e],catalog,false),350);
  const rev=buildReversal(e,"local-reversal",[e],"2027-01-01");assert.deepEqual(decodeEntries(JSON.stringify([rev,e]),catalog),[rev,e]);assert.equal(movementExpense(rev),-350);
  assert.equal(summarize("2027-01",[rev,e],false,catalog).expense,-350);
 }
 for(const input of [{...base,type:"transfer",destination:"Cuenta bancaria",fee:{...fee,account:"Cuenta bancaria"}},{...base,fee},{...base,type:"transfer",destination:"Cuenta bancaria",fee:{...fee,amount:"0"}}])assert.throws(()=>buildEntry(input,"local-invalid"));
});
test("RF-009 importación CSV deduplica exactamente, valida moneda, importe y conflicto atómicamente",()=>{
 const header="fecha;referencia;moneda;importe\n",txt=header+date+";OP-001;PEN;-100.00\n"+date+";OP-002;PEN;25,50";
 const lines=parseStatementCSV(txt,"Efectivo",c);
 assert.deepEqual(lines.map(x=>x.amount),[-10000,2550]);
 assert.deepEqual(mergeStatementLines([],lines,[],c),{lines,added:2,duplicates:0});
 const duplicate={...lines[0],reference:"op-001"};
 assert.equal(mergeStatementLines(lines,[duplicate],[],c).duplicates,1);
 assert.throws(()=>mergeStatementLines(lines,[{...duplicate,amount:1}],[],c),/conflicto/);
 for(const wrong of [date+";OP-003;USD;-2",date+";OP-003;PEN;0",date+";OP-003;PEN;-1.002","2026-02-30;OP-003;PEN;1"])assert.throws(()=>parseStatementCSV(header+wrong,"Efectivo",c));
 const e=buildEntry(base,"local-expense");
 const m={id:uuid,account:"Efectivo",date,reference:"OP-001",amount:-10000,allocations:[{movement:e.id,minor:10000}],voided:false};
 assert.doesNotThrow(()=>checkStatementMatch(m,lines));
 assert.throws(()=>checkStatementMatch({...m,amount:-9999},lines));
 assert.throws(()=>mergeStatementLines([],lines,[{...m,amount:-9999}],c));
 const matches=addMatch(m,[],[e],c),ops={rules:[],matches,statements:lines};
 assert.deepEqual(decodeOperations(JSON.stringify(ops),c),ops);
 const key=workspaceKey("family");assert(healthy(inspectRaw({[key]:JSON.stringify([e]),[key+":operations:v1"]:JSON.stringify(ops)})));
 assert(!healthy(inspectRaw({[key]:JSON.stringify([e]),[key+":operations:v1"]:JSON.stringify({...ops,matches:[{...m,amount:-12345}]})})));
});
test("archivo: saldo, movimientos futuros, regla activa y meta; cuenta vacía permitida",()=>{
 const arch=(entries=[],ops=emptyOperations,planning=emptyPlanning)=>accountArchiveReasons("Efectivo",c,entries,ops,planning,false,date);
 assert.deepEqual(arch(),[]);
 assert(arch([buildEntry(base,"local-a")]).some(x=>x.includes("Saldo")));
 assert(arch([buildEntry({...base,date:"2027-01-01"},"local-b")]).some(x=>x.includes("futura")));
 const rule={id:uuid,label:"Regla",type:"expense",account:"Efectivo",category:"Hogar",amount:"1",start:date,frequency:"monthly",paused:false};
 assert(arch([],{rules:[rule],matches:[]}).some(x=>x.includes("recurrentes")));
 assert.deepEqual(arch([],{rules:[{...rule,paused:true}],matches:[]}),[]);
 const goal={id:uuid,name:"Meta",kind:"goal",account:"Efectivo",target:100,created:date,deadline:date,frequency:"flexible",contribution:0,archived:false};
 assert(arch([],emptyOperations,{...emptyPlanning,goals:[goal]}).some(x=>x.includes("metas")));
});
