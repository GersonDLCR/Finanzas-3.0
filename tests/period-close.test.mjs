import test from "node:test";
import assert from "node:assert/strict";
import {buildEntry,buildReversal,decodeEntries,isBalanced} from "../app/lib/ledger.ts";
import {defaultCatalog,replaceAccount} from "../app/lib/catalog.ts";
import {emptyClose,closeThrough,cutoff,assertOpenDate,decodePeriodClose,verifyClosed,closeSuffix} from "../app/lib/period-close.ts";
import {summarize} from "../app/lib/demo.ts";
import {spendFor} from "../app/lib/planning.ts";
import {historicalReport} from "../app/lib/insights.ts";
import {inspectRaw,healthy,makeBackup,parseBackup} from "../app/lib/backup.ts";
import {workspaceKey} from "../app/lib/workspaces.ts";
import {buildScenarioData} from "../app/lib/scenario-data.ts";
const c=defaultCatalog,today="2026-12-23",at=today+"T16:00:00Z";
const base={date:"2026-11-20",label:"Compra de prueba",category:"Hogar",account:"Efectivo",amount:"100",type:"expense"};
const orig=buildEntry(base,"local-nov");
const close=(rows=[orig])=>closeThrough(emptyClose,"2026-11","Revisado",rows,c,false,today,at);
test("cierre acumulativo, fecha válida, mes finalizado, años y política no retroactiva",()=>{
 const state=close();assert.equal(cutoff(state),"2026-11-30");assert.equal(state.history[0].count,1);
 assert.throws(()=>assertOpenDate(state,"2026-11-30"),/cerrado/);assert.doesNotThrow(()=>assertOpenDate(state,"2026-12-01"));
 for(const m of ["2026-10","2026-12","2027-01","2026-13"])assert.throws(()=>closeThrough(state,m,"Revisado",[orig],c,false,today,at));
 assert.throws(()=>closeThrough(state,"2026-11","Revisado",[orig],c,false,today,at));
 const next=closeThrough(state,"2026-12","Revisado",[orig],c,false,"2027-01-01","2027-01-01T12:00:00Z");assert.equal(next.history.length,2);
 assert.deepEqual(decodePeriodClose(JSON.stringify(next)),next);
});
test("reversión posterior equilibrada, idempotencia del original y reconstrucción con su propia fecha",()=>{
 const rev=buildReversal(orig,"local-dec",[],"2026-12-01");
 assert(isBalanced(rev));assert.equal(rev.date,"2026-12-01");assert.equal(rev.reversalOf,orig.id);
 assert.deepEqual(decodeEntries(JSON.stringify([rev,orig])),[rev,orig]);
 assert.throws(()=>buildReversal(orig,"local-earlier",[],"2026-11-19"));
 assert.throws(()=>buildReversal(orig,"local-duplicate",[rev],"2026-12-02"));
 assert.doesNotThrow(()=>verifyClosed(close(),[rev,orig],c,false));
 const before=summarize("2026-11",[orig],false),after=summarize("2026-11",[rev,orig],false);
 assert.equal(after.expense,before.expense);assert.equal(after.balance,before.balance);
 assert.equal(summarize("2026-12",[rev,orig],false).expense,-10000);
 assert.equal(summarize("2026-12",[rev,orig],false).balance,0);
 assert.equal(spendFor("2026-11","Hogar",[rev,orig],c,false),10000);
 assert.equal(spendFor("2026-12","Hogar",[rev,orig],c,false),-10000);
 const report=historicalReport("2026-11","2026-12",[rev,orig],c,false,"all");
 assert.deepEqual(report.series.map(x=>x.expense),[10000,-10000]);assert.equal(report.expense,0);
});
test("cierre detecta entradas alteradas, eliminadas, nuevas aperturas retroactivas y copias incoherentes",async()=>{
 const state=close(),key=workspaceKey("family"),data={[key]:JSON.stringify([orig]),[key+closeSuffix]:JSON.stringify(state)};
 assert(healthy(inspectRaw(data)));
 assert.deepEqual((await parseBackup(JSON.stringify(await makeBackup(data,at)))).backup.data,data);
 for(const rows of [[],[{...orig,label:"Concepto alterado"}],[orig,buildEntry(base,"local-extra")]]){
  assert.throws(()=>verifyClosed(state,rows,c,false));
  assert(!healthy(inspectRaw({...data,[key]:JSON.stringify(rows)})));
 }
 const account={id:"acct-12345678-1234-4123-8123-123456789000",name:"Cuenta antigua",type:"cash",opening:100,openingDate:"2026-11-01",archived:false};
 assert.throws(()=>verifyClosed(state,[orig],replaceAccount(c,account),false));
 assert.doesNotThrow(()=>verifyClosed(state,[orig],replaceAccount(c,{...account,openingDate:"2026-12-01"}),false));
});
test("banco integral admite cierre sin modificar asientos especializados",()=>{
 const data=buildScenarioData();
 for(const k of Object.keys(data).filter(k=>k.endsWith(":entries:v1"))){
  const catalog=JSON.parse(data[k+":catalog:v1"]),entries=decodeEntries(data[k],catalog);
  const state=closeThrough(emptyClose,"2026-11","Prueba integral",entries,catalog,false,today,at);
  assert.doesNotThrow(()=>verifyClosed(state,entries,catalog,false));
  assert(healthy(inspectRaw({...data,[k+closeSuffix]:JSON.stringify(state)})),k);
 }
});
