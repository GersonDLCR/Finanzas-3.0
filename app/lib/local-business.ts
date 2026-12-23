"use client";
import {useSyncExternalStore} from "react";
import {allows,workspaceKey,type Role} from "./workspaces";
import {assertSpace} from "./local-spaces";
import {decodeBusiness,emptyBusiness,saveProduct,saveParty,type Product,type Party,type BusinessStore} from "./business";
const key=(s:string)=>workspaceKey(s)+":business:v1",empty={data:emptyBusiness,error:""},damaged={data:emptyBusiness,error:"Catálogo comercial inconsistente; no se sobrescribirá."};
const cache=new Map<string,{raw:string|null;value:typeof empty}>(),listeners=new Set<()=>void>();
export const readBusiness=(s:string)=>decodeBusiness(localStorage.getItem(key(s)));
function snapshot(s:string){try{const raw=localStorage.getItem(key(s)),old=cache.get(s);if(old?.raw===raw)return old.value;const value={data:decodeBusiness(raw),error:""};cache.set(s,{raw,value});return value;}catch{return damaged;}}
function subscribe(fn:()=>void){listeners.add(fn);const storage=(e:StorageEvent)=>{if(e.key===null||e.key?.endsWith(":business:v1"))fn();};window.addEventListener("storage",storage);return ()=>{listeners.delete(fn);window.removeEventListener("storage",storage);};}
export const useBusiness=(s:string)=>useSyncExternalStore(subscribe,()=>snapshot(s),()=>empty);
function mutate(s:string,r:Role,fn:(d:BusinessStore)=>BusinessStore){if(!allows(r,"post")||!navigator.locks)throw Error("No se permite guardar.");assertSpace(s);return navigator.locks.request(workspaceKey(s),()=>{assertSpace(s);localStorage.setItem(key(s),JSON.stringify(fn(readBusiness(s))));listeners.forEach(fn=>fn());});}
export const recordProduct=(s:string,r:Role,p:Product)=>mutate(s,r,d=>saveProduct(d,p));
export const recordParty=(s:string,r:Role,p:Party)=>mutate(s,r,d=>saveParty(d,p));
