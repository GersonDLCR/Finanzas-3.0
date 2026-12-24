"use client";
import {useSyncExternalStore} from "react";
import {workspaceKey,allows,type Role} from "./workspaces";
import {assertSpace} from "./local-spaces";
import {readCatalog} from "./local-catalog";
import {todayLima} from "./operations";
import {decodeEntries} from "./ledger";
import {decodeCards,replaceCard,assertCardHistory,type Card} from "./cards";
const empty:Card[]=[],cache=new Map<string,{raw:string|null;cards:Card[]}>(),listeners=new Set<()=>void>();
const keyFor=(space:string)=>workspaceKey(space)+":cards:v1";
export function readCards(space:string){return decodeCards(localStorage.getItem(keyFor(space)));}
function snapshot(space:string){
 try{const key=keyFor(space),raw=localStorage.getItem(key),old=cache.get(key);if(old?.raw===raw)return old.cards;const cards=decodeCards(raw);cache.set(key,{raw,cards});return cards;}catch{return empty;}
}
function subscribe(fn:()=>void){listeners.add(fn);const cb=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(":cards:v1"))fn();};window.addEventListener("storage",cb);return ()=>{listeners.delete(fn);window.removeEventListener("storage",cb);};}
export function useCards(space:string){return useSyncExternalStore(subscribe,()=>snapshot(space),()=>empty);}
export async function saveCard(space:string,role:Role,card:Card){
 if(!allows(role,"rename"))throw Error("El rol no permite administrar tarjetas.");
 assertSpace(space);
 if(!navigator.locks)throw Error("Actualiza el navegador para guardar de forma coordinada.");
 return navigator.locks.request(workspaceKey(space),()=>{
  assertSpace(space);const raw=localStorage.getItem(workspaceKey(space)),entries=decodeEntries(raw,readCatalog(space));
  if(raw&&JSON.parse(raw).length!==entries.length)throw Error("Historial local inconsistente.");
  const cards=readCards(space);assertCardHistory(entries,cards);const next=replaceCard(cards,card,entries,todayLima());assertCardHistory(entries,next);localStorage.setItem(keyFor(space),JSON.stringify(next));listeners.forEach(fn=>fn());return next;
 });
}
