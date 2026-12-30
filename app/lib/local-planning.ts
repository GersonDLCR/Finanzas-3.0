"use client";
import {useSyncExternalStore} from "react";
import {allows,workspaceKey,type Role} from "./workspaces";
import {assertSpace} from "./local-spaces";
import {readCatalog} from "./local-catalog";
import {decodeEntries} from "./ledger";
import {todayLima} from "./operations";
import {decodePlanning,emptyPlanning,saveBudget,saveGoal,reserveFunds,type Budget,type Goal,type Reserve,type Planning} from "./planning";
import type {Catalog} from "./catalog";
const empty={data:emptyPlanning,error:""},damaged={data:emptyPlanning,error:"La planificación almacenada no pudo leerse; no se sobrescribirá."};
const cache=new Map<string,{raw:string|null;catalog:Catalog;value:typeof empty}>(),listeners=new Set<()=>void>(),keyFor=(space:string)=>workspaceKey(space)+":planning:v1";
function snapshot(space:string,catalog:Catalog){try{const key=keyFor(space),raw=localStorage.getItem(key),old=cache.get(key);if(old?.raw===raw&&old.catalog===catalog)return old.value;const value={data:decodePlanning(raw,catalog),error:""};cache.set(key,{raw,catalog,value});return value;}catch{return damaged;}}
function subscribe(fn:()=>void){listeners.add(fn);const onStorage=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(":planning:v1"))fn();};window.addEventListener("storage",onStorage);return ()=>{listeners.delete(fn);window.removeEventListener("storage",onStorage);};}
export function usePlanning(space:string,catalog:Catalog){return useSyncExternalStore(subscribe,()=>snapshot(space,catalog),()=>empty);}
async function mutate(space:string,role:Role,action:"post"|"rename",fn:(data:Planning,catalog:Catalog,entries:ReturnType<typeof decodeEntries>)=>Planning){
 if(!allows(role,action))throw Error("El rol no permite esta operación.");assertSpace(space);if(!navigator.locks)throw Error("El navegador no permite guardar de forma coordinada.");
 return navigator.locks.request(workspaceKey(space),()=>{assertSpace(space);const c=readCatalog(space),raw=localStorage.getItem(workspaceKey(space)),entries=decodeEntries(raw,c);if(raw&&(!Array.isArray(JSON.parse(raw))||JSON.parse(raw).length!==entries.length||JSON.parse(raw).some((p:typeof entries[number],i:number)=>p.id!==entries[i].id||p.amount!==entries[i].amount||p.postings!==undefined&&JSON.stringify(p.postings)!==JSON.stringify(entries[i].postings))))throw Error("Historial contable inconsistente.");const next=fn(decodePlanning(localStorage.getItem(keyFor(space)),c),c,entries);localStorage.setItem(keyFor(space),JSON.stringify(next));listeners.forEach(fn=>fn());return next;});
}
export const changeBudget=(space:string,role:Role,b:Omit<Budget,"date">)=>mutate(space,role,"rename",(data,c)=>{if(data.budgets.some(x=>x.id===b.id)&&!b.reason?.trim())throw Error("Indica el motivo del ajuste.");return saveBudget(data,{...b,date:todayLima()},c);});
export const changeGoal=(space:string,role:Role,g:Goal,initial:number,id:string,reason?:string)=>mutate(space,role,"rename",(data,c,entries)=>{const exists=data.goals.some(x=>x.id===g.id);if(!exists&&g.created!==todayLima()||exists&&initial!==0)throw Error("Fecha o aporte inicial inválido.");const next=saveGoal(data,g,c,false,exists?{date:todayLima(),reason:reason??""}:undefined);return initial?reserveFunds(next,{id,date:todayLima(),to:g.id,amount:initial,reason:"Reserva inicial"},c,entries,space==="personal"):next;});
export const changeReserve=(space:string,role:Role,r:Omit<Reserve,"date">)=>mutate(space,role,"post",(data,c,entries)=>{if(r.from&&!r.reason?.trim())throw Error("Indica el motivo de liberar o reasignar.");return reserveFunds(data,{...r,date:todayLima()},c,entries,space==="personal");});
