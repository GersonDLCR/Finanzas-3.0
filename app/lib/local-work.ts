"use client";
import {useSyncExternalStore} from "react";
import {allows,workspaceKey,type Role} from "./workspaces";
import {assertSpace} from "./local-spaces";
import {readCatalog} from "./local-catalog";
import {decodeEntries,type Entry} from "./ledger";
import {todayLima} from "./operations";
import {readVehicles} from "./local-vehicles";
import {decodeWork,emptyWork,addShift,addWorkLink,type WorkStore,type Shift,type WorkLink} from "./work";
import type {Catalog} from "./catalog";
const empty={data:emptyWork,error:""},damaged={data:emptyWork,error:"Registro de trabajo inconsistente; no se sobrescribirá."};
const keyFor=(s:string)=>workspaceKey(s)+":work:v1",cache=new Map<string,{raw:string|null;value:typeof empty}>(),listeners=new Set<()=>void>();
export const readWork=(s:string)=>decodeWork(localStorage.getItem(keyFor(s)));
function snapshot(s:string){try{const raw=localStorage.getItem(keyFor(s)),old=cache.get(s);if(old?.raw===raw)return old.value;const value={data:decodeWork(raw),error:""};cache.set(s,{raw,value});return value;}catch{return damaged;}}
function subscribe(fn:()=>void){listeners.add(fn);const storage=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(":work:v1"))fn();};window.addEventListener("storage",storage);return ()=>{listeners.delete(fn);window.removeEventListener("storage",storage);};}
export const useWork=(s:string)=>useSyncExternalStore(subscribe,()=>snapshot(s),()=>empty);
function mutate(s:string,r:Role,fn:(d:WorkStore,e:Entry[],c:Catalog)=>WorkStore){if(!allows(r,"post")||!navigator.locks)throw Error("No se permite guardar.");assertSpace(s);return navigator.locks.request(workspaceKey(s),()=>{assertSpace(s);const raw=localStorage.getItem(workspaceKey(s)),c=readCatalog(s),e=decodeEntries(raw,c);if(raw&&(!Array.isArray(JSON.parse(raw))||JSON.parse(raw).length!==e.length))throw Error("Diario inconsistente.");const next=fn(readWork(s),e,c);localStorage.setItem(keyFor(s),JSON.stringify(next));listeners.forEach(fn=>fn());return next;});}
export const recordShift=(s:string,r:Role,shift:Shift)=>mutate(s,r,d=>addShift(d,shift,readVehicles(s),todayLima()));
export const linkWorkCost=(s:string,r:Role,l:WorkLink)=>mutate(s,r,(d,e,c)=>addWorkLink(d,l,e,c));
