"use client";
import {useSyncExternalStore} from "react";
import {closeSuffix,decodePeriodClose,emptyClose,closeThrough,verifyClosed,type PeriodClose} from "./period-close";
import {workspaceKey,type Role} from "./workspaces";
import {assertSpace} from "./local-spaces";
import {decodeEntries} from "./ledger";
import {readCatalog} from "./local-catalog";
import {todayLima} from "./operations";
import {collectRaw,inspectRaw,healthy} from "./backup";
const cache=new Map<string,{raw:string|null;value:PeriodClose|null}>();
const listeners=new Set<()=>void>();
const keyFor=(s:string)=>workspaceKey(s)+closeSuffix;
export const readPeriodClose=(s:string)=>decodePeriodClose(localStorage.getItem(keyFor(s)));
function snapshot(s:string){
 try{const key=keyFor(s),raw=localStorage.getItem(key),old=cache.get(key);if(old?.raw===raw)return old.value;
 const value=decodePeriodClose(raw);cache.set(key,{raw,value});return value;}catch{return null;}
}
function subscribe(fn:()=>void){listeners.add(fn);const cb=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(closeSuffix))fn();};window.addEventListener("storage",cb);return ()=>{listeners.delete(fn);window.removeEventListener("storage",cb);};}
export const usePeriodClose=(s:string)=>useSyncExternalStore(subscribe,()=>snapshot(s),()=>emptyClose);
export function closeLocalPeriod(s:string,r:Role,month:string,reason:string){
 if(r!=="owner"||!navigator.locks)throw Error("El cierre requiere el Propietario de prueba y un navegador compatible.");
 assertSpace(s);
 return navigator.locks.request(workspaceKey(s),()=>{
  assertSpace(s);
  // Check the space, including raw postings, before recording a cutoff.
  const inspection=inspectRaw(collectRaw(localStorage)),row=inspection.spaces.find(x=>x.id===s);
  if(!row||!healthy({ ...inspection,spaces:[row]}))throw Error("Resuelve las inconsistencias de integridad antes del cierre.");
  const c=readCatalog(s),e=decodeEntries(localStorage.getItem(workspaceKey(s)),c),state=readPeriodClose(s);
  verifyClosed(state,e,c,s==="personal");
  const next=closeThrough(state,month,reason,e,c,s==="personal",todayLima(),new Date().toISOString());
  localStorage.setItem(keyFor(s),JSON.stringify(next));listeners.forEach(fn=>fn());return next;
 });
}
