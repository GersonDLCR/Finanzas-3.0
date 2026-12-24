"use client";
import {useSyncExternalStore} from "react";
import {decodeCatalog,defaultCatalog,replaceAccount,replaceCategory,type Catalog,type Account,type Category} from "./catalog";
import {allows,workspaceKey,type Role} from "./workspaces";
import {closeSuffix,decodePeriodClose,assertOpenDate,verifyClosed} from "./period-close";
import {decodeEntries} from "./ledger";
import {accountArchiveReasons} from "./account-archive";
import {decodeOperations,todayLima} from "./operations";
import {decodePlanning} from "./planning";
import {assertSpace} from "./local-spaces";
const cache=new Map<string,{raw:string|null;catalog:Catalog}>();
const listeners=new Set<()=>void>();
const keyFor=(workspaceId:string)=>workspaceKey(workspaceId)+":catalog:v1";
export function readCatalog(workspaceId:string){return decodeCatalog(localStorage.getItem(keyFor(workspaceId)));}
function snapshot(workspaceId:string){
 try{const key=keyFor(workspaceId),raw=localStorage.getItem(key),old=cache.get(key);if(old?.raw===raw)return old.catalog;
 const catalog=decodeCatalog(raw);cache.set(key,{raw,catalog});return catalog;}catch{return defaultCatalog;}
}
function subscribe(fn:()=>void){listeners.add(fn);const cb=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(":catalog:v1"))fn();};window.addEventListener("storage",cb);return ()=>{listeners.delete(fn);window.removeEventListener("storage",cb);};}
export function useCatalog(workspaceId:string){return useSyncExternalStore(subscribe,()=>snapshot(workspaceId),()=>defaultCatalog);}
async function mutate(workspaceId:string,role:Role,fn:(catalog:Catalog)=>Catalog){
 if(!allows(role,"rename"))throw new Error("El rol de prueba no permite administrar catálogos.");
 assertSpace(workspaceId);
 if(!navigator.locks)throw new Error("Tu navegador no admite guardado coordinado.");
 return navigator.locks.request(workspaceKey(workspaceId),()=>{
  assertSpace(workspaceId);
  const prior=readCatalog(workspaceId),updated=fn(prior),closed=decodePeriodClose(localStorage.getItem(workspaceKey(workspaceId)+closeSuffix));
  for(const a of updated.accounts)if(!prior.accounts.some(x=>x.id===a.id))assertOpenDate(closed,a.openingDate);
  const base=workspaceKey(workspaceId),raw=localStorage.getItem(base),entries=decodeEntries(raw,prior);
  if(raw&&JSON.parse(raw).length!==entries.length)throw Error("Diario inconsistente. No se guardó el catálogo.");
  for(const a of updated.accounts)if(a.archived&&prior.accounts.some(x=>x.id===a.id&&!x.archived)){
   const reasons=accountArchiveReasons(a.id,prior,entries,decodeOperations(localStorage.getItem(base+":operations:v1"),prior),decodePlanning(localStorage.getItem(base+":planning:v1"),prior),workspaceId==="personal",todayLima());
   if(reasons.length)throw Error("No se puede archivar la cuenta. "+reasons.join(" "));
  }
  verifyClosed(closed,entries,updated,workspaceId==="personal");
  localStorage.setItem(keyFor(workspaceId),JSON.stringify(updated));listeners.forEach(f=>f());return updated;
 });
}
export function saveAccount(workspaceId:string,role:Role,account:Account){return mutate(workspaceId,role,c=>replaceAccount(c,account));}
export function saveCategory(workspaceId:string,role:Role,category:Category){return mutate(workspaceId,role,c=>replaceCategory(c,category));}
