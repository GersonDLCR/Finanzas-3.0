import test from "node:test";
import assert from "node:assert/strict";
import {buildScenarioData,mergeScenarioData,scenarioSpaces,integralScenarioId} from "../app/lib/scenario-data.ts";
import {healthy,inspectRaw,registryKey,makeBackup,parseBackup} from "../app/lib/backup.ts";
import {defaultSpaces,workspaceKey} from "../app/lib/workspaces.ts";
import {decodeCatalog} from "../app/lib/catalog.ts";
import {buildEntry,decodeEntries,isBalanced} from "../app/lib/ledger.ts";
import {currentBudgets,budgetStatus,spendFor} from "../app/lib/planning.ts";
import {cardDebt} from "../app/lib/cards.ts";
import {loanSchedule} from "../app/lib/loans.ts";
import {stockState} from "../app/lib/business.ts";
const seed=buildScenarioData(),inspection=inspectRaw(seed),key=workspaceKey(integralScenarioId),catalog=decodeCatalog(seed[key+":catalog:v1"]),entries=decodeEntries(seed[key],catalog);
test("escenarios deterministas, 673 asientos equilibrados, 310 registros auxiliares y respaldo válido",async()=>{
 assert.deepEqual(buildScenarioData(),seed);assert(healthy(inspection));assert.equal(inspection.entries,673);
 assert.equal(inspection.spaces.filter(s=>scenarioSpaces.some(w=>w.id===s.id)).reduce((n,s)=>n+s.records,0),310);
 for(const s of scenarioSpaces){const k=workspaceKey(s.id),c=decodeCatalog(seed[k+":catalog:v1"]),rows=decodeEntries(seed[k],c);assert(rows.length>100);assert(rows.every(isBalanced));assert.equal(rows.length,new Set(rows.map(e=>e.id)).size);}
 const backup=await makeBackup(seed);assert(healthy((await parseBackup(JSON.stringify(backup))).inspection));
});
test("integral expone todos los subdiarios, monedas, correcciones y estados financieros",()=>{
 for(const domain of ["card","loan","asset","vehicle","work","business","tax"])assert(entries.some(e=>e[domain]),domain);
 assert(entries.some(e=>e.kind==="reversal"));assert(entries.some(e=>e.kind==="transfer"));assert(entries.some(e=>e.legs?.some(l=>l.currency==="EUR")));assert(entries.some(e=>e.legs?.some(l=>l.currency==="USD")));
 for(const variant of ["prepay","refinance","mora"])assert(entries.some(e=>e.loan?.variant===variant));
 const cards=JSON.parse(seed[key+":cards:v1"]);assert(cards.some(c=>cardDebt(entries,c.id)===0));assert(cards.some(c=>cardDebt(entries,c.id)>0));
 const loans=entries.filter(e=>e.loan?.action==="open");assert(loans.some(e=>loanSchedule(e,entries).every(r=>r.pending===0)));assert(loans.some(e=>loanSchedule(e,entries).some(r=>r.pending>0)));
 const planning=JSON.parse(seed[key+":planning:v1"]),statuses=currentBudgets(planning).map(b=>budgetStatus(b,spendFor(b.period,b.category,entries,catalog,false)).status);
 for(const status of ["ok","warning","exceeded","limit"])assert(statuses.includes(status),status);
 const states=stockState(entries);assert([...states.values()].some(s=>s.quantity>0));
});
test("carga agrega exclusivamente espacios nuevos, preserva datos anteriores y bloquea duplicados",()=>{
 const k=workspaceKey("personal"),row=buildEntry({type:"income",date:"2026-12-22",label:"Registro anterior",category:"Trabajo",account:"Efectivo",amount:"15"},"local-user-before");
 const before={[k]:JSON.stringify([row]),[registryKey]:JSON.stringify(defaultSpaces)};
 const next=mergeScenarioData(before,seed);assert.equal(next[k],before[k]);assert.equal(inspectRaw(next).entries,674);assert.throws(()=>mergeScenarioData(next,seed),/Ya existen/);assert.equal(Object.keys(before).length,2);
 assert.throws(()=>mergeScenarioData({...before,[k]:"invalid"},seed),/inconsistencias/);
 const crowded=[...defaultSpaces,...Array.from({length:15},(_,i)=>({id:"space-aaaaaaaa-aaaa-4aaa-8aaa-"+String(i).padStart(12,"0"),name:"Espacio "+i,type:"personal"}))];
 assert.throws(()=>mergeScenarioData({[registryKey]:JSON.stringify(crowded)},seed),/tres espacios libres/);
});
