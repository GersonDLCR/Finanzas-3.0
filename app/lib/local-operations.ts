"use client";
import {useSyncExternalStore} from "react";
import {workspaceKey,allows,type Role} from "./workspaces";
import {assertSpace} from "./local-spaces";
import {readCatalog} from "./local-catalog";
import {decodeEntries} from "./ledger";
import {decodeOperations,emptyOperations,validateRule,addMatch,reconciliationRows,omitOccurrence,todayLima,type Operations,type Recurrence,type Match} from "./operations";
import {checkStatementMatch,mergeStatementLines,type StatementLine} from "./statement-import";
import type {Catalog} from "./catalog";
const keyFor=(space:string)=>workspaceKey(space)+":operations:v1";
const listeners=new Set<()=>void>(),cache=new Map<string,{raw:string|null;catalog:Catalog;data:Operations}>();
function snapshot(space:string,catalog:Catalog){
 try{const key=keyFor(space),raw=localStorage.getItem(key),old=cache.get(key);if(old?.raw===raw&&old.catalog===catalog)return old.data;const data=decodeOperations(raw,catalog);cache.set(key,{raw,catalog,data});return data;}catch{return emptyOperations;}
}
function subscribe(fn:()=>void){listeners.add(fn);const cb=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(":operations:v1"))fn();};window.addEventListener("storage",cb);return ()=>{listeners.delete(fn);window.removeEventListener("storage",cb);};}
export function useOperations(space:string,catalog:Catalog){return useSyncExternalStore(subscribe,()=>snapshot(space,catalog),()=>emptyOperations);}
async function mutate(space:string,role:Role,make:(data:Operations,catalog:Catalog)=>Operations){
 if(!allows(role,"post"))throw Error("El rol no permite esta acción.");
 if(!navigator.locks)throw Error("Actualiza tu navegador para guardar de forma coordinada.");
 return navigator.locks.request(workspaceKey(space),()=>{assertSpace(space);const c=readCatalog(space),key=keyFor(space),data=decodeOperations(localStorage.getItem(key),c),next=make(data,c);localStorage.setItem(key,JSON.stringify(next));listeners.forEach(f=>f());return next;});
}
export function createRule(space:string,role:Role,rule:Recurrence){return mutate(space,role,(d,c)=>{
 if(d.rules.length>=100||d.rules.some(r=>r.id===rule.id))throw Error("Límite de reglas o identificador duplicado.");
 return {...d,rules:[...d.rules,validateRule(rule,c)]};
});}
export function pauseRule(space:string,role:Role,id:string,paused:boolean){return mutate(space,role,d=>{if(!d.rules.some(r=>r.id===id))throw Error("Regla no encontrada.");return {...d,rules:d.rules.map(r=>r.id===id?{...r,paused}:r)};});}
export function saveMatch(space:string,role:Role,match:Match){return mutate(space,role,(d,c)=>{
 const raw=localStorage.getItem(workspaceKey(space)),entries=decodeEntries(raw,c);
 if(raw&&JSON.parse(raw).length!==entries.length)throw Error("Movimientos locales inconsistentes.");
 checkStatementMatch(match,d.statements??[]);
 return {...d,matches:addMatch(match,d.matches,reconciliationRows(entries,c,space==="personal"),c)};
});}
export async function importStatements(space:string,role:Role,lines:StatementLine[]){
 let result={added:0,duplicates:0};
 await mutate(space,role,(d,c)=>{const merged=mergeStatementLines(d.statements??[],lines,d.matches,c);result={added:merged.added,duplicates:merged.duplicates};return {...d,statements:merged.lines};});return result;
}
export function voidMatch(space:string,role:Role,id:string){return mutate(space,role,d=>{if(!d.matches.some(m=>m.id===id&&!m.voided))throw Error("Conciliación no encontrada o ya anulada.");return {...d,matches:d.matches.map(m=>m.id===id?{...m,voided:true}:m)};});}

export function skipOccurrence(space:string,role:Role,id:string,due:string){return mutate(space,role,(d,c)=>{
 const rule=d.rules.find(r=>r.id===id);if(!rule)throw Error("Regla no encontrada.");
 const raw=localStorage.getItem(workspaceKey(space)),entries=decodeEntries(raw,c);
 if(raw&&JSON.parse(raw).length!==entries.length)throw Error("Movimientos locales inconsistentes.");
 return {...d,rules:d.rules.map(r=>r.id===id?omitOccurrence(r,due,entries,c,todayLima()):r)};
});}
