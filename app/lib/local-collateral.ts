"use client";
import {useSyncExternalStore} from "react";
import {workspaceKey,allows,type Role} from "./workspaces";
import {assertSpace} from "./local-spaces";
import {readCatalog} from "./local-catalog";
import {decodeEntries} from "./ledger";
import {todayLima} from "./operations";
import {collateralSuffix,decodeGuarantees,addGuarantee,releaseGuarantee,assertGuaranteeHistory,type Guarantee} from "./loan-collateral";
const EMPTY:Guarantee[]=[],cache=new Map<string,{raw:string|null;rows:Guarantee[]}>(),listeners=new Set<()=>void>();
const keyFor=(space:string)=>workspaceKey(space)+collateralSuffix;
export const readGuarantees=(space:string)=>decodeGuarantees(localStorage.getItem(keyFor(space)));
function snapshot(space:string){try{const key=keyFor(space),raw=localStorage.getItem(key),old=cache.get(key);if(old?.raw===raw)return old.rows;const rows=decodeGuarantees(raw);cache.set(key,{raw,rows});return rows;}catch{return EMPTY;}}
function subscribe(fn:()=>void){listeners.add(fn);const cb=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(collateralSuffix))fn();};window.addEventListener("storage",cb);return ()=>{listeners.delete(fn);window.removeEventListener("storage",cb);};}
export function useGuarantees(space:string){return useSyncExternalStore(subscribe,()=>snapshot(space),()=>EMPTY);}
async function change(space:string,role:Role,action:(rows:Guarantee[],entries:ReturnType<typeof decodeEntries>)=>Guarantee[]){
 if(!allows(role,"rename")||!navigator.locks)throw Error("La administración de garantías requiere permiso y guardado coordinado.");
 assertSpace(space);return navigator.locks.request(workspaceKey(space),()=>{
  assertSpace(space);const raw=localStorage.getItem(workspaceKey(space)),entries=decodeEntries(raw,readCatalog(space));
  if(raw){const parsed=JSON.parse(raw);if(!Array.isArray(parsed)||parsed.length!==entries.length||parsed.some((p,i)=>p.id!==entries[i].id||p.amount!==entries[i].amount||p.postings!==undefined&&JSON.stringify(p.postings)!==JSON.stringify(entries[i].postings)))throw Error("Diario local inconsistente.");}
  const rows=readGuarantees(space);assertGuaranteeHistory(rows,entries);
  const next=action(rows,entries);localStorage.setItem(keyFor(space),JSON.stringify(next));listeners.forEach(fn=>fn());return next;
 });
}
export const postGuarantee=(space:string,role:Role,g:Guarantee)=>change(space,role,(rows,entries)=>addGuarantee(rows,g,entries,todayLima()));
export const postGuaranteeRelease=(space:string,role:Role,id:string,date:string,reference:string)=>change(space,role,(rows,entries)=>releaseGuarantee(rows,id,date,reference,entries,todayLima()));
