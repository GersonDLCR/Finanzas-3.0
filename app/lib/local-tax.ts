"use client";
import {useSyncExternalStore} from "react";
import {allows,workspaceKey,type Role} from "./workspaces";
import {assertSpace} from "./local-spaces";
import {readCatalog} from "./local-catalog";
import {decodeEntries,type Entry} from "./ledger";
import {todayLima} from "./operations";
import {decodeTax,emptyTax,saveTax,addEvidence,addTaxPayment,voidTaxPayment,type TaxStore,type Profile,type TaxRule,type Suspension,type Evidence,type Obligation,type TaxPayment} from "./tax";
import type {Catalog} from "./catalog";
const key=(s:string)=>workspaceKey(s)+":tax:v1",empty={data:emptyTax,error:""},damaged={data:emptyTax,error:"Registro tributario inconsistente; no se sobrescribirá."};
const cache=new Map<string,{raw:string|null;value:typeof empty}>(),listeners=new Set<()=>void>();
export const readTax=(s:string)=>decodeTax(localStorage.getItem(key(s)));
function snapshot(s:string){try{const raw=localStorage.getItem(key(s)),old=cache.get(s);if(old?.raw===raw)return old.value;const value={data:decodeTax(raw),error:""};cache.set(s,{raw,value});return value;}catch{return damaged;}}
function subscribe(fn:()=>void){listeners.add(fn);const storage=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(":tax:v1"))fn();};window.addEventListener("storage",storage);return ()=>{listeners.delete(fn);window.removeEventListener("storage",storage);};}
export const useTax=(s:string)=>useSyncExternalStore(subscribe,()=>snapshot(s),()=>empty);
function mutate(s:string,r:Role,fn:(d:TaxStore,e:Entry[],c:Catalog)=>TaxStore,action:"post"|"reverse"="post"){if(!allows(r,action)||!navigator.locks)throw Error("No se permite guardar.");assertSpace(s);return navigator.locks.request(workspaceKey(s),()=>{assertSpace(s);const raw=localStorage.getItem(workspaceKey(s)),c=readCatalog(s),e=decodeEntries(raw,c);if(raw&&(!Array.isArray(JSON.parse(raw))||JSON.parse(raw).length!==e.length))throw Error("Diario inconsistente.");localStorage.setItem(key(s),JSON.stringify(fn(readTax(s),e,c)));listeners.forEach(fn=>fn());});}
export const recordTaxProfile=(s:string,r:Role,profile:Profile)=>mutate(s,r,d=>saveTax({...d,profile}));
export const recordTaxRule=(s:string,r:Role,rule:TaxRule)=>mutate(s,r,d=>saveTax({...d,rules:[rule,...d.rules]}));
export const recordSuspension=(s:string,r:Role,row:Suspension)=>mutate(s,r,d=>saveTax({...d,suspensions:[row,...d.suspensions]}));
export const recordEvidence=(s:string,r:Role,row:Evidence)=>mutate(s,r,(d,e)=>addEvidence(d,row,e,todayLima()));
export const recordObligation=(s:string,r:Role,row:Obligation)=>mutate(s,r,d=>saveTax({...d,obligations:[row,...d.obligations]}));
export const recordTaxPayment=(s:string,r:Role,row:TaxPayment)=>mutate(s,r,(d,e,c)=>addTaxPayment(d,row,e,c,todayLima()));

export const cancelTaxPayment=(s:string,r:Role,id:string)=>mutate(s,r,d=>voidTaxPayment(d,id),"reverse");
