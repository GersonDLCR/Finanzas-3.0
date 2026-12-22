"use client";
import { useSyncExternalStore } from "react";
import { buildEntry,decodeEntries,type Entry,type MovementInput } from "./ledger";
const KEY="gliwy:local-demo:v1";
const EMPTY:Entry[]=[];
let previous:string|null|undefined=undefined;
let cached:Entry[]=EMPTY;
const listeners=new Set<()=>void>();
function getSnapshot(){
 try{
  const raw=localStorage.getItem(KEY);
  if(raw!==previous){previous=raw;cached=decodeEntries(raw);}
 }catch{return EMPTY;}
 return cached;
}
function getServerSnapshot(){return EMPTY;}
function subscribe(listener:()=>void){
 listeners.add(listener);
 const onStorage=(e:StorageEvent)=>{if(e.key===KEY||e.key===null)listener();};
 window.addEventListener("storage",onStorage);
 return ()=>{listeners.delete(listener);window.removeEventListener("storage",onStorage);};
}
export function useLocalDemo(){return useSyncExternalStore(subscribe,getSnapshot,getServerSnapshot);}
export function saveDemoMovement(input:MovementInput):Entry{
 const entry=buildEntry(input,"local-"+crypto.randomUUID());
 const all=getSnapshot();
 if(all.length>=1000)throw new Error("La demostración admite hasta 1000 movimientos nuevos.");
 try{localStorage.setItem(KEY,JSON.stringify([entry,...all]));}
 catch{throw new Error("No se pudo guardar en este navegador. Verifica el almacenamiento local.");}
 listeners.forEach(fn=>fn());return entry;
}
