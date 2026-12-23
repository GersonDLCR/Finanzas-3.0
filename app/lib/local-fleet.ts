"use client";
import {useSyncExternalStore} from "react";
import {allows,workspaceKey,type Role} from "./workspaces";
import {assertSpace} from "./local-spaces";
import {readCatalog} from "./local-catalog";
import {decodeEntries,type Entry} from "./ledger";
import {todayLima} from "./operations";
import {readVehicles} from "./local-vehicles";
import {decodeFleet,emptyFleet,addTire,addTireEvent,addFleetFile,closeFleetFile,addFleetLink,type FleetStore,type Tire,type TireEvent,type FleetFile,type FleetLink} from "./fleet";
import type {VehicleStore} from "./vehicles";
import type {Catalog} from "./catalog";
const empty={data:emptyFleet,error:""},damaged={data:emptyFleet,error:"Registro avanzado inconsistente; no se sobrescribirá."};
const cache=new Map<string,{raw:string|null;vs:VehicleStore;value:typeof empty}>(),listeners=new Set<()=>void>(),keyFor=(s:string)=>workspaceKey(s)+":fleet:v1";
function snapshot(s:string,vs:VehicleStore){try{const raw=localStorage.getItem(keyFor(s)),old=cache.get(s);if(old?.raw===raw&&old.vs===vs)return old.value;const value={data:decodeFleet(raw,vs),error:""};cache.set(s,{raw,vs,value});return value;}catch{return damaged;}}
function subscribe(fn:()=>void){listeners.add(fn);const storage=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(":fleet:v1"))fn();};window.addEventListener("storage",storage);return ()=>{listeners.delete(fn);window.removeEventListener("storage",storage);};}
export const useFleet=(space:string,vs:VehicleStore)=>useSyncExternalStore(subscribe,()=>snapshot(space,vs),()=>empty);
function mutate(s:string,role:Role,fn:(d:FleetStore,vs:VehicleStore,e:Entry[],c:Catalog)=>FleetStore){if(!allows(role,"post")||!navigator.locks)throw Error("No se permite guardar.");assertSpace(s);return navigator.locks.request(workspaceKey(s),()=>{assertSpace(s);const vs=readVehicles(s),c=readCatalog(s),raw=localStorage.getItem(workspaceKey(s)),e=decodeEntries(raw,c);if(raw&&(!Array.isArray(JSON.parse(raw))||JSON.parse(raw).length!==e.length))throw Error("Diario inconsistente.");const d=decodeFleet(localStorage.getItem(keyFor(s)),vs),next=fn(d,vs,e,c);localStorage.setItem(keyFor(s),JSON.stringify(next));listeners.forEach(fn=>fn());return next;});}
export const createTire=(s:string,r:Role,t:Tire)=>mutate(s,r,(d,v)=>addTire(d,v,t,todayLima()));
export const logTire=(s:string,r:Role,e:TireEvent)=>mutate(s,r,(d,v,entries)=>addTireEvent(d,v,e,entries,todayLima()));
export const createFleetFile=(s:string,r:Role,f:FleetFile)=>mutate(s,r,(d,v)=>addFleetFile(d,v,f,todayLima()));
export const finishFleetFile=(s:string,r:Role,id:string)=>mutate(s,r,(d,v)=>closeFleetFile(d,v,id,todayLima()));
export const linkFleetEntry=(s:string,r:Role,l:FleetLink)=>mutate(s,r,(d,v,e,c)=>addFleetLink(d,v,l,e,c));
