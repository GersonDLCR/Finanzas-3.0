"use client";
import {useSyncExternalStore} from "react";
import {allows,workspaceKey,type Role} from "./workspaces";
import {assertSpace} from "./local-spaces";
import {readCatalog} from "./local-catalog";
import {decodeEntries} from "./ledger";
import {todayLima} from "./operations";
import {decodeValuations,addValuation,type Valuation} from "./assets";
const empty={values:[] as Valuation[],error:""},damaged={values:[] as Valuation[],error:"Valoraciones locales inconsistentes; no se sobrescribirán."};
const cache=new Map<string,{raw:string|null;data:typeof empty}>(),listeners=new Set<()=>void>(),keyFor=(space:string)=>workspaceKey(space)+":assets-values:v1";
function snapshot(space:string){try{const key=keyFor(space),raw=localStorage.getItem(key),old=cache.get(key);if(old?.raw===raw)return old.data;const data={values:decodeValuations(raw),error:""};cache.set(key,{raw,data});return data;}catch{return damaged;}}
function subscribe(fn:()=>void){listeners.add(fn);const onStorage=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(":assets-values:v1"))fn();};window.addEventListener("storage",onStorage);return ()=>{listeners.delete(fn);window.removeEventListener("storage",onStorage);};}
export const useAssetValues=(space:string)=>useSyncExternalStore(subscribe,()=>snapshot(space),()=>empty);
export async function saveAssetValue(space:string,role:Role,v:Valuation){if(!allows(role,"post")||!navigator.locks)throw Error("No se permite guardar.");assertSpace(space);return navigator.locks.request(workspaceKey(space),()=>{assertSpace(space);const raw=localStorage.getItem(workspaceKey(space)),entries=decodeEntries(raw,readCatalog(space));if(raw&&(!Array.isArray(JSON.parse(raw))||JSON.parse(raw).length!==entries.length))throw Error("Historial contable inconsistente.");const key=keyFor(space),next=addValuation(decodeValuations(localStorage.getItem(key)),entries,v,todayLima());localStorage.setItem(key,JSON.stringify(next));listeners.forEach(fn=>fn());return next;});}
