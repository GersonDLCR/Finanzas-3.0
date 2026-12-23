import {test} from "node:test";
import assert from "node:assert/strict";
import {resultRows,pageOf,readMovementForm} from "../app/lib/journal-view.ts";
import {summarize,movementIncome,movementExpense} from "../app/lib/demo.ts";
import {buildEntry,buildReversal,isBalanced} from "../app/lib/ledger.ts";
const input={type:"expense",label:"Prueba",date:"2026-12-22",account:"Efectivo",category:"Hogar",amount:"20"};
test("detalle de resultados coincide con el resumen, excluye transferencias y operaciones revertidas",()=>{
 const e=buildEntry(input,"local-test-1");
 const t=buildEntry({...input,type:"transfer",destination:"Cuenta bancaria"},"local-test-2");
 const data=summarize("2026-12",[e,t,buildReversal(e,"local-test-3",[e,t])]);
 assert.equal(resultRows(data.rows,data.operatingRows,"all").length,data.rows.length);
 for(const r of [e,t])assert(!resultRows(data.rows,data.operatingRows,"net").some(x=>x.id===r.id));
 assert.equal(resultRows(data.rows,data.operatingRows,"income").reduce((n,r)=>n+movementIncome(r),0),data.income);
 assert.equal(resultRows(data.rows,data.operatingRows,"expense").reduce((n,r)=>n+movementExpense(r),0),data.expense);
});
test("paginación sin pérdidas, límites y vista vacía",()=>{
 const rows=Array.from({length:61},(_,i)=>i);assert.deepEqual([1,2,3].flatMap(n=>pageOf(rows,n).rows),rows);assert.deepEqual(pageOf([],1),{current:1,pages:1,start:0,end:0,rows:[]});assert.equal(pageOf(rows,99).current,3);
});
test("el formulario de revisión y guardado comparte el mismo constructor contable",()=>{
 const fd=new FormData();for(const [k,v] of Object.entries(input))fd.set(k,v);fd.set("splitMode","on");for(const [account,value] of [["Efectivo","12.50"],["Cuenta bancaria","7.50"]]){fd.append("splitAccount",account);fd.append("splitAmount",value);fd.append("splitRate","");}
 const draft=buildEntry(readMovementForm(fd,"expense"),"test");assert(isBalanced(draft));assert.equal(draft.amount,-2000);assert.equal(draft.legs.length,2);
 fd.set("hasItems","on");fd.set("destination","Cuenta bancaria");const transfer=buildEntry(readMovementForm(fd,"transfer"),"t");assert(isBalanced(transfer));assert.equal(transfer.kind,"transfer");
});

test("RF-003 filtra varias categorías, incluye subcategorías y no duplica el diario",async()=>{
 const {matchesJournalCategories}=await import("../app/lib/journal-view.ts");
 const {defaultCatalog,replaceCategory}=await import("../app/lib/catalog.ts");
 const child={id:"cat-12345678-1234-4123-8123-123456789aaa",name:"Servicios",type:"expense",parentId:"Hogar",archived:false};
 const c=replaceCategory(defaultCatalog,child),rows=[buildEntry({...input,category:child.id},"local-category-a",c),buildEntry({...input,category:"Salud"},"local-category-b",c),buildEntry({...input,category:"Otros"},"local-category-c",c)];
 assert.deepEqual(rows.filter(r=>matchesJournalCategories(r,["Hogar","Salud",child.id],c)).map(r=>r.id),["local-category-a","local-category-b"]);
 assert.equal(rows.filter(r=>matchesJournalCategories(r,[],c)).length,3);
 assert(matchesJournalCategories(rows[0],[child.id],replaceCategory(c,{...child,archived:true})));
});
