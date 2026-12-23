"use client";
import {useSyncExternalStore} from "react";
import {allows,workspaceKey,type Role} from "./workspaces";
import {assertSpace} from "./local-spaces";
import {readCatalog} from "./local-catalog";
import {decodeEntries,type Entry} from "./ledger";
import {todayLima} from "./operations";
import {decodeVehicles,emptyVehicles,saveVehicle,addReading,addVehicleDoc,replaceMeter,type VehicleStore,type Vehicle,type Reading,type VehicleDoc} from "./vehicles";
const empty={data:emptyVehicles,error:""},damaged={data:emptyVehicles,error:"Registro vehicular inconsistente; no se sobrescribirá."};
const keyFor=(space:string)=>workspaceKey(space)+":vehicles:v1",cache=new Map<string,{raw:string|null;value:typeof empty}>(),listeners=new Set<()=>void>();
export const readVehicles=(space:string)=>decodeVehicles(localStorage.getItem(keyFor(space)));
function snapshot(space:string){try{const raw=localStorage.getItem(keyFor(space)),old=cache.get(space);if(old?.raw===raw)return old.value;const value={data:decodeVehicles(raw),error:""};cache.set(space,{raw,value});return value;}catch{return damaged;}}
function subscribe(fn:()=>void){listeners.add(fn);const storage=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(":vehicles:v1"))fn();};window.addEventListener("storage",storage);return ()=>{listeners.delete(fn);window.removeEventListener("storage",storage);};}
export const useVehicles=(space:string)=>useSyncExternalStore(subscribe,()=>snapshot(space),()=>empty);
function mutate(space:string,role:Role,action:"post"|"rename",fn:(data:VehicleStore,entries:Entry[])=>VehicleStore){if(!allows(role,action)||!navigator.locks)throw Error("No se permite guardar.");assertSpace(space);return navigator.locks.request(workspaceKey(space),()=>{assertSpace(space);const raw=localStorage.getItem(workspaceKey(space)),entries=decodeEntries(raw,readCatalog(space));if(raw&&(!Array.isArray(JSON.parse(raw))||JSON.parse(raw).length!==entries.length))throw Error("Historial contable inconsistente.");const next=fn(readVehicles(space),entries);localStorage.setItem(keyFor(space),JSON.stringify(next));listeners.forEach(fn=>fn());return next;});}
export const changeVehicle=(space:string,role:Role,v:Vehicle)=>mutate(space,role,"rename",(d,e)=>saveVehicle(d,v,e,todayLima()));
export const recordMileage=(space:string,role:Role,r:Reading)=>mutate(space,role,"post",(d,e)=>addReading(d,r,e,todayLima()));
export const recordVehicleDoc=(space:string,role:Role,d:VehicleDoc)=>mutate(space,role,"post",(data)=>addVehicleDoc(data,d,todayLima()));

export const recordMeterChange=(space:string,role:Role,id:string,vehicle:string,date:string,old:number,next:number,note:string)=>mutate(space,role,"post",(d,e)=>replaceMeter(d,id,vehicle,date,old,next,note,e,todayLima()));
