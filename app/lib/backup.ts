// E12: versioned local demo backups; no credentials, cookies or unrelated origin storage.
import {decodeWorkspaces,workspaceKey,type Workspace} from "./workspaces.ts";
import {decodeCatalog} from "./catalog.ts";
import {decodeEntries,assertFxHistory} from "./ledger.ts";
import {decodeCards,assertCardHistory} from "./cards.ts";
import {decodeOperations,checkOccurrenceHistory} from "./operations.ts";
import {decodePlanning} from "./planning.ts";
import {collateralSuffix,decodeGuarantees,assertGuaranteeHistory} from "./loan-collateral.ts";
import {decodeValuations} from "./assets.ts";
import {decodeVehicles} from "./vehicles.ts";
import {decodeFleet} from "./fleet.ts";
import {decodeWork} from "./work.ts";
import {decodeBusiness} from "./business.ts";
import {decodeTax} from "./tax.ts";
import {decodeInsights} from "./insights.ts";
import {closeSuffix,decodePeriodClose,verifyClosed} from "./period-close.ts";
import {movements} from "./demo.ts";
export const registryKey="gliwy:spaces:v1";
export const suffixes=["",":catalog:v1",":cards:v1",":operations:v1",":planning:v1",":assets-values:v1",collateralSuffix,":vehicles:v1",":fleet:v1",":work:v1",":business:v1",":tax:v1",":insights:v1",closeSuffix] as const;
export const maxBackupBytes=12*1024*1024;
export type RawData=Record<string,string>;
export type BackupPayload={format:"gliwy-local",version:1,createdAt:string,data:RawData};
export type Backup=BackupPayload&{sha256:string};
export type SpaceCheck={id:string;name:string;entries:number;records:number;keys:number;errors:string[]};
export type Inspection={spaces:SpaceCheck[];errors:string[];keys:number;entries:number};
type StoragePort={getItem(key:string):string|null;setItem(key:string,value:string):void;removeItem(key:string):void;key(index:number):string|null;length:number};
export function storageSpace(key:string):string|null{
 const p=/^gliwy:local-demo:v1(.*)$/.exec(key);
 if(p&&suffixes.includes(p[1] as typeof suffixes[number]))return "personal";
 const m=/^gliwy:space:(family|business|space-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}):entries:v1(.*)$/.exec(key);
 return m&&suffixes.includes(m[2] as typeof suffixes[number])?m[1]:null;
}
export function isFinancialKey(key:string){return key===registryKey||storageSpace(key)!==null;}
export function collectRaw(storage:StoragePort):RawData{
 const data:RawData={};
 for(let i=0;i<storage.length;i++){const k=storage.key(i);if(!k||!isFinancialKey(k))continue;const raw=storage.getItem(k);if(raw!==null)data[k]=raw;}
 return data;
}
export function lockIds(data:RawData){const ids=new Set(["personal","family","business"]);for(const key of Object.keys(data)){const id=storageSpace(key);if(id)ids.add(id);}try{decodeWorkspaces(data[registryKey]??null).forEach(w=>ids.add(w.id));}catch{}return [...ids].sort();}
export function inspectRaw(data:RawData):Inspection{
 const result:Inspection={spaces:[],errors:[],keys:Object.keys(data).length,entries:0};
 let spaces:Workspace[];
 try{spaces=decodeWorkspaces(data[registryKey]??null);}catch{result.errors.push("Registro de espacios inválido.");return result;}
 for(const k of Object.keys(data)){const id=storageSpace(k);if(!isFinancialKey(k)||id&&!spaces.some(w=>w.id===id))result.errors.push("Clave no admitida o sin espacio registrado: "+k);}
 for(const space of spaces){
  const base=workspaceKey(space.id), row:SpaceCheck={id:space.id,name:space.name,entries:0,records:0,keys:suffixes.filter(x=>Object.hasOwn(data,base+x)).length,errors:[]};
  const raw=(suffix:string)=>{const k=base+suffix;if(!Object.hasOwn(data,k))return null;if(!data[k])throw Error("Registro vacío.");return data[k];};
  function check<T>(label:string,fn:()=>T):T|undefined{try{return fn();}catch{row.errors.push(label+": datos inválidos o incoherentes.");return undefined;}}
  const catalog=check("Catálogo",()=>decodeCatalog(raw(":catalog:v1")));
  const entries=catalog&&check("Diario",()=>{
   const stored=raw(""),decoded=decodeEntries(stored,catalog);
   if(stored!==null){const original=JSON.parse(stored);if(!Array.isArray(original)||original.length!==decoded.length)throw Error("Diario incompleto.");
    // Rebuild rather than trusting stored postings, and reject contradictory amounts.
    for(let i=0;i<decoded.length;i++){const e=decoded[i],p=original[i];if(e.id!==p.id||e.amount!==p.amount||(p.kind!==undefined&&e.kind!==p.kind))throw Error("Asiento alterado.");
     if(p.postings!==undefined&&(!Array.isArray(p.postings)||p.postings.length!==e.postings.length||p.postings.some((v:typeof e.postings[number],j:number)=>!v||v.account!==e.postings[j].account||v.debit!==e.postings[j].debit||v.credit!==e.postings[j].credit)))throw Error("Asiento alterado.");
     if(e.postings.reduce((n,v)=>n+v.debit-v.credit,0)!==0)throw Error("Asiento desequilibrado.");
    }}
   assertFxHistory(decoded,catalog);
   return decoded;
  });
  row.entries=entries?.length??0;result.entries+=row.entries;
  const closing=check("Cierres de periodo",()=>decodePeriodClose(raw(closeSuffix)));
  if(closing&&entries&&catalog)check("Integridad del cierre",()=>verifyClosed(closing,entries,catalog,space.id==="personal"));
  const cards=check("Tarjetas",()=>decodeCards(raw(":cards:v1")));
  const ops=catalog&&check("Recurrentes y conciliaciones",()=>decodeOperations(raw(":operations:v1"),catalog));
  const planning=catalog&&check("Presupuestos y metas",()=>decodePlanning(raw(":planning:v1"),catalog));
  const guarantees=check("Garantías",()=>decodeGuarantees(raw(collateralSuffix)));
  const values=check("Valoraciones",()=>decodeValuations(raw(":assets-values:v1")));
  const vehicles=check("Vehículos",()=>decodeVehicles(raw(":vehicles:v1")));
  const fleet=vehicles&&check("Expedientes vehiculares",()=>decodeFleet(raw(":fleet:v1"),vehicles));
  const work=check("Trabajo",()=>decodeWork(raw(":work:v1")));
  const business=check("Negocio",()=>decodeBusiness(raw(":business:v1")));
  const tax=check("Tributación",()=>decodeTax(raw(":tax:v1")));
  const insights=check("Agenda y documentos",()=>decodeInsights(raw(":insights:v1")));
  const count=(obj:unknown):number=>Array.isArray(obj)?obj.length:obj&&typeof obj==="object"?Object.values(obj).reduce<number>((n,v)=>n+(Array.isArray(v)?v.length:0),0):0;
  row.records=[cards,ops,planning,values,guarantees,vehicles,fleet,work,business,tax,insights,closing].reduce<number>((n,v)=>n+count(v),0);
  if(entries){
   if(ops)check("Historial recurrente",()=>checkOccurrenceHistory(ops.rules,entries));
   const ids=new Set(entries.map(e=>e.id)),movementIds=new Set([...ids,...(space.id==="personal"?movements.map(m=>m.id):[])]),has=(id:string)=>!id||ids.has(id);
   check("Referencias a asientos",()=>{if(insights&&[...insights.reminders,...insights.documents,...insights.documents.flatMap(d=>d.history??[])].some(v=>!has(v.entry))||fleet?.links.some(v=>!has(v.entry))||work?.links.some(v=>!has(v.entry))||tax?.payments.some(v=>!has(v.entry))||tax?.evidence.some(v=>!has(v.business))||ops?.matches.some(m=>m.allocations.some(a=>!movementIds.has(a.movement))))throw Error("Asiento ausente.");});
   if(guarantees)check("Historial de garantías",()=>assertGuaranteeHistory(guarantees,entries));
   if(cards)check("Historial de tarjetas",()=>assertCardHistory(entries,cards));
   check("Referencias de vehículos y trabajo",()=>{if(vehicles&&(entries.some(e=>e.vehicle&&!vehicles.vehicles.some(v=>v.id===e.vehicle!.id))||work?.shifts.some(s=>s.vehicle&&!vehicles.vehicles.some(v=>v.id===s.vehicle))))throw Error("Vehículo ausente.");if(work&&entries.some(e=>e.work&&!work.shifts.some(s=>s.id===e.work!.shift)))throw Error("Jornada ausente.");});
   check("Referencias de patrimonio",()=>{if(values?.some(v=>!ids.has(v.asset)))throw Error("Activo ausente.");});
  }
  result.spaces.push(row);
 }
 return result;
}
export const healthy=(i:Inspection)=>!i.errors.length&&i.spaces.every(s=>!s.errors.length);
const plain=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==="object"&&!Array.isArray(v);
const bytes=(s:string)=>new TextEncoder().encode(s);
const canonical=(p:BackupPayload)=>JSON.stringify({format:p.format,version:p.version,createdAt:p.createdAt,data:Object.fromEntries(Object.entries(p.data).sort(([a],[b])=>a<b?-1:a>b?1:0))});
async function digest(p:BackupPayload){return [...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes(canonical(p))))].map(x=>x.toString(16).padStart(2,"0")).join("");}
export async function makeBackup(data:RawData,createdAt=new Date().toISOString()):Promise<Backup>{
 const p:BackupPayload={format:"gliwy-local",version:1,createdAt,data};
 if(bytes(canonical(p)).length>maxBackupBytes)throw Error("La copia supera el tamaño máximo.");
 return {...p,sha256:await digest(p)};
}
export async function parseBackup(text:string):Promise<{backup:Backup;inspection:Inspection}>{
 if(bytes(text).length>maxBackupBytes)throw Error("El archivo supera 12 MiB.");
 let x:unknown;try{x=JSON.parse(text);}catch{throw Error("El archivo no es JSON válido.");}
 if(!plain(x)||Object.keys(x).sort().join(",")!=="createdAt,data,format,sha256,version"||x.format!=="gliwy-local"||x.version!==1||typeof x.createdAt!=="string"||!Number.isFinite(Date.parse(x.createdAt))||typeof x.sha256!=="string"||!/^[a-f0-9]{64}$/.test(x.sha256)||!plain(x.data)||Object.entries(x.data).some(([k,v])=>!isFinancialKey(k)||typeof v!=="string")||Object.keys(x.data).length>1+20*suffixes.length)throw Error("Formato o versión de copia no admitidos.");
 const backup=x as Backup;
 if(await digest(backup)!==backup.sha256)throw Error("La huella SHA-256 no coincide. Archivo alterado o incompleto.");
 const inspection=inspectRaw(backup.data);if(!healthy(inspection))throw Error("La copia contiene inconsistencias; no se restaurará.");
 return {backup,inspection};
}
// Synchronous under coordinated locks. Roll back on storage write errors; not crash-atomic.
export function replaceRaw(storage:StoragePort,next:RawData){
 if(!healthy(inspectRaw(next)))throw Error("No se restaurará una copia inconsistente.");
 const before=collectRaw(storage);
 try{for(const k of Object.keys(before))if(!Object.hasOwn(next,k))storage.removeItem(k);
  for(const [k,v] of Object.entries(next))if(before[k]!==v)storage.setItem(k,v);
 }catch{
  try{for(const k of Object.keys(next))if(!Object.hasOwn(before,k))storage.removeItem(k);
   for(const [k,v] of Object.entries(before))storage.setItem(k,v);
  }catch{throw Error("Falló la restauración y la reversión local. Conserva la copia previa y recarga.");}
  throw Error("No se pudo restaurar; se recuperó el estado previo.");
 }
}
