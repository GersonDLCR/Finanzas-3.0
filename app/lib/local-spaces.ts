"use client";
import {useSyncExternalStore} from "react";
import {allows,decodeWorkspaces,defaultSpaces,validateWorkspace,type Workspace,type Role} from "./workspaces";
const KEY="gliwy:spaces:v1",ACTIVE="gliwy:active-space:v1";
const listeners=new Set<()=>void>();
let old:string|null|undefined,cache=defaultSpaces;
function notify(){listeners.forEach(fn=>fn());}
function subscribe(fn:()=>void){
 listeners.add(fn);
 const onStorage=(event:StorageEvent)=>{if(event.key===KEY||event.key===null)fn();};
 window.addEventListener("storage",onStorage);
 return ()=>{listeners.delete(fn);window.removeEventListener("storage",onStorage);};
}
function spacesSnapshot(){
 try{
  const raw=localStorage.getItem(KEY);
  if(raw!==old){try{cache=decodeWorkspaces(raw);}catch{cache=defaultSpaces;}old=raw;}
 }catch{return defaultSpaces;}
 return cache;
}
function activeSnapshot(){
 try{return sessionStorage.getItem(ACTIVE)??"personal";}catch{return "personal";}
}
export function useSpaces(){return useSyncExternalStore(subscribe,spacesSnapshot,()=>defaultSpaces);}
export function useActiveSpace(){return useSyncExternalStore(subscribe,activeSnapshot,()=>"personal");}
export function selectSpace(id:string){
 if(!spacesSnapshot().some(w=>w.id===id))throw new Error("Espacio no encontrado.");
 try{sessionStorage.setItem(ACTIVE,id);}catch{throw new Error("No se pudo cambiar de espacio en este navegador.");}
 notify();
}
export function assertSpace(id:string){
 const spaces=decodeWorkspaces(localStorage.getItem(KEY));
 if(!spaces.some(w=>w.id===id))throw new Error("Espacio no encontrado.");
}
export async function saveSpace(input:Workspace,role:Role,mode:"create"|"rename"){
 if(!allows(role,mode))throw new Error("El rol de prueba no permite esta acción.");
 if(!navigator.locks)throw new Error("Tu navegador no admite guardado coordinado.");
 return navigator.locks.request(KEY,()=>{
  const existing=decodeWorkspaces(localStorage.getItem(KEY)),old=existing.find(w=>w.id===input.id);
  if(mode==="create"&&(old||existing.length>=20))throw new Error("No se puede crear otro espacio (máximo 20).");
  if(mode==="rename"&&(!old||old.type!==input.type))throw new Error("No se puede cambiar el tipo ni el identificador.");
  const w=validateWorkspace(input,existing);
  localStorage.setItem(KEY,JSON.stringify(old?existing.map(e=>e.id===w.id?w:e):[...existing,w]));
  notify();return w;
 });
}
