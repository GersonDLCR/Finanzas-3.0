"use client";
import { useSyncExternalStore } from "react";
import { buildEntry,buildReversal,decodeEntries,type Entry,type MovementInput } from "./ledger";
import { allows,workspaceKey,type Role } from "./workspaces";
import { assertSpace } from "./local-spaces";
const EMPTY:Entry[]=[];
const cached=new Map<string,{raw:string|null;rows:Entry[]}>();
const listeners=new Set<()=>void>();
function getSnapshot(key:string){
 try{const raw=localStorage.getItem(key),old=cached.get(key);if(old&&old.raw===raw)return old.rows;
 const rows=decodeEntries(raw);cached.set(key,{raw,rows});return rows;}catch{return EMPTY;}
}
function subscribe(listener:()=>void){
 listeners.add(listener);
 const onStorage=(e:StorageEvent)=>{if(e.key===null||e.key==="gliwy:local-demo:v1"||e.key?.startsWith("gliwy:space:"))listener();};
 window.addEventListener("storage",onStorage);
 return ()=>{listeners.delete(listener);window.removeEventListener("storage",onStorage);};
}
export function useLocalDemo(workspaceId:string){
 const key=workspaceKey(workspaceId);
 return useSyncExternalStore(subscribe,()=>getSnapshot(key),()=>EMPTY);
}
async function commit(workspaceId:string,role:Role,action:"post"|"reverse",make:(all:Entry[])=>Entry):Promise<Entry>{
 if(!allows(role,action))throw new Error("El rol de prueba no permite esta operación.");
 assertSpace(workspaceId);
 if(!navigator.locks)throw new Error("Tu navegador no admite guardado coordinado. Usa una versión actualizada.");
 const key=workspaceKey(workspaceId);
 return navigator.locks.request(key,()=>{
  assertSpace(workspaceId);
  const raw=localStorage.getItem(key),all=decodeEntries(raw);
  if(raw){
   let parsed:unknown;
   try{parsed=JSON.parse(raw);}catch{throw new Error("Almacenamiento local dañado; no se sobrescribirá.");}
   if(!Array.isArray(parsed)||parsed.length!==all.length)throw new Error("Almacenamiento local con inconsistencias; no se sobrescribirá.");
  }
  const entry=make(all),existing=all.find(e=>e.id===entry.id);
  if(existing){if(JSON.stringify(existing)===JSON.stringify(entry))return existing;throw new Error("El identificador ya pertenece a otra operación.");}
  if(all.length>=1000)throw new Error("La demostración admite hasta 1000 movimientos nuevos por espacio.");
  try{localStorage.setItem(key,JSON.stringify([entry,...all]));}catch{throw new Error("No se pudo guardar en este navegador. Verifica el almacenamiento local.");}
  listeners.forEach(fn=>fn());return entry;
 });
}
export function saveDemoMovement(input:MovementInput,id:string,workspaceId:string,role:Role){return commit(workspaceId,role,"post",()=>buildEntry(input,id));}
export function reverseDemoMovement(originalId:string,id:string,workspaceId:string,role:Role){return commit(workspaceId,role,"reverse",all=>{
 const existing=all.find(e=>e.id===id);
 if(existing?.reversalOf===originalId)return existing;
 const original=all.find(e=>e.id===originalId);
 if(!original)throw new Error("Movimiento original no encontrado en este espacio.");
 return buildReversal(original,id,all);
});}
