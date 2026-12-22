"use client";
import { useSyncExternalStore } from "react";
import { buildEntry,buildReversal,decodeEntries,type Entry,type MovementInput } from "./ledger";
const KEY="gliwy:local-demo:v1";
const EMPTY:Entry[]=[];
let previous:string|null|undefined=undefined;
let cached:Entry[]=EMPTY;
const listeners=new Set<()=>void>();
function getSnapshot(){
 try{const raw=localStorage.getItem(KEY);if(raw!==previous){previous=raw;cached=decodeEntries(raw);}}catch{return EMPTY;}
 return cached;
}
function subscribe(listener:()=>void){
 listeners.add(listener);
 const onStorage=(e:StorageEvent)=>{if(e.key===KEY||e.key===null)listener();};
 window.addEventListener("storage",onStorage);
 return ()=>{listeners.delete(listener);window.removeEventListener("storage",onStorage);};
}
export function useLocalDemo(){return useSyncExternalStore(subscribe,getSnapshot,()=>EMPTY);}
async function commit(make:(all:Entry[])=>Entry):Promise<Entry>{
 if(!navigator.locks)throw new Error("Tu navegador no admite guardado coordinado. Usa una versión actualizada.");
 return navigator.locks.request(KEY,()=>{
  const raw=localStorage.getItem(KEY),all=decodeEntries(raw);
  if(raw){
   let parsed:unknown;
   try{parsed=JSON.parse(raw);}catch{throw new Error("Almacenamiento local dañado; no se sobrescribirá.");}
   if(!Array.isArray(parsed)||parsed.length!==all.length)throw new Error("Almacenamiento local con inconsistencias; no se sobrescribirá.");
  }
  const entry=make(all),existing=all.find(e=>e.id===entry.id);
  if(existing){if(JSON.stringify(existing)===JSON.stringify(entry))return existing;throw new Error("El identificador ya pertenece a otra operación.");}
  if(all.length>=1000)throw new Error("La demostración admite hasta 1000 movimientos nuevos.");
  try{localStorage.setItem(KEY,JSON.stringify([entry,...all]));}catch{throw new Error("No se pudo guardar en este navegador. Verifica el almacenamiento local.");}
  listeners.forEach(fn=>fn());return entry;
 });
}
export function saveDemoMovement(input:MovementInput,id:string){return commit(()=>buildEntry(input,id));}
export function reverseDemoMovement(originalId:string,id:string){return commit(all=>{
 const existing=all.find(e=>e.id===id);
 if(existing?.reversalOf===originalId)return existing;
 const original=all.find(e=>e.id===originalId);
 if(!original)throw new Error("Movimiento original no encontrado.");
 return buildReversal(original,id,all);
});}
