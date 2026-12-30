"use client";
import {useSyncExternalStore} from "react";
import {allows,workspaceKey,type Role} from "./workspaces";
import {assertSpace} from "./local-spaces";
import {readCatalog} from "./local-catalog";
import {decodeEntries,type Entry} from "./ledger";
import {decodeInsights,emptyInsights,saveInsights,type InsightStore,type Reminder,type DocumentRef,type Source} from "./insights";
import {reviseDocument} from "./document-reference";
const key=(s:string)=>workspaceKey(s)+":insights:v1",empty={data:emptyInsights,error:""},damaged={data:emptyInsights,error:"Agenda inconsistente; no se sobrescribirá."};
const cache=new Map<string,{raw:string|null;value:typeof empty}>(),listeners=new Set<()=>void>();
function snapshot(s:string){try{const raw=localStorage.getItem(key(s)),old=cache.get(s);if(old?.raw===raw)return old.value;const value={data:decodeInsights(raw),error:""};cache.set(s,{raw,value});return value;}catch{return damaged;}}
function subscribe(fn:()=>void){listeners.add(fn);const storage=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(":insights:v1"))fn();};window.addEventListener("storage",storage);return ()=>{listeners.delete(fn);window.removeEventListener("storage",storage);};}
export const useInsights=(s:string)=>useSyncExternalStore(subscribe,()=>snapshot(s),()=>empty);
function mutate(s:string,r:Role,fn:(d:InsightStore,e:Entry[])=>InsightStore){if(!allows(r,"post")||!navigator.locks)throw Error("No se permite guardar.");assertSpace(s);return navigator.locks.request(workspaceKey(s),()=>{assertSpace(s);const raw=localStorage.getItem(workspaceKey(s)),e=decodeEntries(raw,readCatalog(s));if(raw&&JSON.parse(raw).length!==e.length)throw Error("Diario inconsistente.");localStorage.setItem(key(s),JSON.stringify(saveInsights(fn(decodeInsights(localStorage.getItem(key(s))),e))));listeners.forEach(fn=>fn());});}
const checkEntry=(id:string,entries:Entry[])=>{if(id&&!entries.some(e=>e.id===id))throw Error("Asiento vinculado no encontrado.");};
export const saveReminder=(s:string,r:Role,v:Reminder)=>mutate(s,r,(d,e)=>{checkEntry(v.entry,e);return {...d,reminders:d.reminders.some(x=>x.id===v.id)?d.reminders.map(x=>x.id===v.id?v:x):[v,...d.reminders]};});
export const saveDocumentRef=(s:string,r:Role,v:DocumentRef,expectedVersion:number,reason:string)=>mutate(s,r,(d,e)=>{const old=d.documents.find(x=>x.id===v.id),next=reviseDocument(old,v,expectedVersion,reason,new Date().toISOString(),e);return {...d,documents:old?d.documents.map(x=>x.id===v.id?next:x):[next,...d.documents]};});
export const setAlertPreferences=(s:string,r:Role,horizon:number,enabled:Source[],sourceHorizons:Partial<Record<Source,number>>,kmThreshold:number)=>mutate(s,r,d=>({...d,horizon,enabled,sourceHorizons,kmThreshold}));
export const markAlert=(s:string,r:Role,key:string,read:boolean)=>mutate(s,r,d=>({...d,read:read?[key,...d.read.filter(x=>x!==key)].slice(0,5000):d.read.filter(x=>x!==key)}));
