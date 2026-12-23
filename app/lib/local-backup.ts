"use client";
import {registryKey,collectRaw,lockIds,makeBackup,parseBackup,inspectRaw,replaceRaw,type RawData} from "./backup";
import {workspaceKey,type Role} from "./workspaces";
async function coordinated<T>(role:Role,extra:RawData,fn:()=>Promise<T>|T):Promise<T>{
 if(role!=="owner")throw Error("La copia global y la restauración requieren el rol de prueba Propietario.");
 if(!navigator.locks||!crypto.subtle)throw Error("Usa un navegador actualizado en un contexto seguro (HTTPS).");
 return navigator.locks.request(registryKey,async()=>{
  const ids=[...new Set([...lockIds(collectRaw(localStorage)),...lockIds(extra)])].sort();
  const lock=async(i:number):Promise<T>=>i===ids.length?await fn():await navigator.locks.request(workspaceKey(ids[i]),()=>lock(i+1));
  return lock(0);
 });
}
const snapshotTime="2000-01-01T00:00:00.000Z";
export async function inspectLocal(role:Role){return coordinated(role,{},()=>inspectRaw(collectRaw(localStorage)));}
export async function exportLocal(role:Role){
 return coordinated(role,{},async()=>{const data=collectRaw(localStorage),backup=await makeBackup(data),token=(await makeBackup(data,snapshotTime)).sha256;return {backup,token,inspection:inspectRaw(data)};});
}
export async function restoreLocal(role:Role,text:string,token:string){
 const {backup,inspection}=await parseBackup(text);
 return coordinated(role,backup.data,async()=>{
  const before=collectRaw(localStorage);
  if((await makeBackup(before,snapshotTime)).sha256!==token)throw Error("Los datos locales cambiaron desde la copia previa. Descarga otra copia antes de restaurar.");
  replaceRaw(localStorage,backup.data);
  window.dispatchEvent(new StorageEvent("storage",{key:null}));
  return inspection;
 });
}

// Add isolated QA spaces without replacing any pre-existing financial records.
export async function installScenarioSpaces(role:Role){
 if(role!=="owner")throw Error("Solo el Propietario de prueba puede cargar escenarios.");
 const {buildScenarioData,mergeScenarioData,integralScenarioId}=await import("./scenario-data");
 const scenarios=buildScenarioData();
 return coordinated(role,scenarios,()=>{
  const before=collectRaw(localStorage),next=mergeScenarioData(before,scenarios);
  replaceRaw(localStorage,next);
  window.dispatchEvent(new StorageEvent("storage",{key:null}));
  return integralScenarioId;
 });
}
