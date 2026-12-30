"use client";
import { useSyncExternalStore } from "react";
import { buildMovementWithHistory,assertFxHistory,buildReversal,decodeEntries,type Entry,type MovementInput } from "./ledger";
import { allows,workspaceKey,type Role } from "./workspaces";
import { assertSpace } from "./local-spaces";
import {readPeriodClose} from "./local-period-close";
import {assertOpenDate,verifyClosed} from "./period-close";
import {readCatalog} from "./local-catalog";
import type {Catalog} from "./catalog";
import {decodeOperations,confirmOccurrence,todayLima} from "./operations";
import {readGuarantees} from "./local-collateral";
import {assertGuaranteeHistory} from "./loan-collateral";
import {readCards} from "./local-cards";
import {buildCardEntry,reverseCardEntry,assertCardHistory,type CardInput} from "./cards";
import {buildLoanOpening,buildLoanPayment,reverseLoanEntry,type Contract,type RefinanceTerms,type LoanPaymentOptions} from "./loans";
const EMPTY:Entry[]=[];
const cached=new Map<string,{raw:string|null;rows:Entry[];catalog:Catalog}>();
const listeners=new Set<()=>void>();
function getSnapshot(key:string,catalog:Catalog){
 try{const raw=localStorage.getItem(key),old=cached.get(key);if(old&&old.raw===raw&&old.catalog===catalog)return old.rows;
 const rows=decodeEntries(raw,catalog);cached.set(key,{raw,rows,catalog});return rows;}catch{return EMPTY;}
}
function subscribe(listener:()=>void){
 listeners.add(listener);
 const onStorage=(e:StorageEvent)=>{if(e.key===null||e.key==="gliwy:local-demo:v1"||e.key?.startsWith("gliwy:space:"))listener();};
 window.addEventListener("storage",onStorage);
 return ()=>{listeners.delete(listener);window.removeEventListener("storage",onStorage);};
}
export function useLocalDemo(workspaceId:string,catalog:Catalog){
 const key=workspaceKey(workspaceId);
 return useSyncExternalStore(subscribe,()=>getSnapshot(key,catalog),()=>EMPTY);
}
async function commit(workspaceId:string,role:Role,action:"post"|"reverse",make:(all:Entry[],catalog:Catalog)=>Entry):Promise<Entry>{
 if(!allows(role,action))throw new Error("El rol de prueba no permite esta operación.");
 assertSpace(workspaceId);
 if(!navigator.locks)throw new Error("Tu navegador no admite guardado coordinado. Usa una versión actualizada.");
 const key=workspaceKey(workspaceId);
 return navigator.locks.request(key,()=>{
  assertSpace(workspaceId);
  const catalog=readCatalog(workspaceId),raw=localStorage.getItem(key),all=decodeEntries(raw,catalog);
  if(raw){
   let parsed:unknown;
   try{parsed=JSON.parse(raw);}catch{throw new Error("Almacenamiento local dañado; no se sobrescribirá.");}
   if(!Array.isArray(parsed)||parsed.length!==all.length||parsed.some((p,i)=>p.id!==all[i].id||p.amount!==all[i].amount||p.kind!==undefined&&p.kind!==all[i].kind||p.postings!==undefined&&JSON.stringify(p.postings)!==JSON.stringify(all[i].postings)))throw new Error("Almacenamiento local con inconsistencias; no se sobrescribirá.");
  }
  const closed=readPeriodClose(workspaceId);verifyClosed(closed,all,catalog,workspaceId==="personal");
  const entry=make(all,catalog),existing=all.find(e=>e.id===entry.id);
  if(existing){if(JSON.stringify(existing)===JSON.stringify(entry))return existing;throw new Error("El identificador ya pertenece a otra operación.");}
  assertOpenDate(closed,entry.date);
  assertFxHistory([entry,...all],catalog);
  assertGuaranteeHistory(readGuarantees(workspaceId),[entry,...all]);
  if(all.length>=1000)throw new Error("La demostración admite hasta 1000 movimientos nuevos por espacio.");
  try{localStorage.setItem(key,JSON.stringify([entry,...all]));}catch{throw new Error("No se pudo guardar en este navegador. Verifica el almacenamiento local.");}
  listeners.forEach(fn=>fn());return entry;
 });
}
export function saveDemoMovement(input:MovementInput,id:string,workspaceId:string,role:Role){return commit(workspaceId,role,"post",(all,catalog)=>buildMovementWithHistory(input,id,catalog,all));}
export function reverseDemoMovement(originalId:string,id:string,workspaceId:string,role:Role,date?:string){return commit(workspaceId,role,"reverse",all=>{
 const existing=all.find(e=>e.id===id);
 if(existing?.reversalOf===originalId&&(!date||existing.date===date))return existing;
 const original=all.find(e=>e.id===originalId);
 if(!original)throw new Error("Movimiento original no encontrado en este espacio.");
 if(date&&date!==original.date&&date>todayLima())throw Error("Selecciona una fecha de reversión no futura.");
 return buildReversal(original,id,all,date);
});}

export function postOccurrence(workspaceId:string,role:Role,ruleId:string,due:string,rate:string){
 return commit(workspaceId,role,"post",(all,catalog)=>{
  const rules=decodeOperations(localStorage.getItem(workspaceKey(workspaceId)+":operations:v1"),catalog).rules;
  const rule=rules.find(r=>r.id===ruleId);
  if(!rule)throw Error("Regla no encontrada.");
  return confirmOccurrence(rule,due,rate,all,catalog,todayLima());
 });
}

export function postCardOperation(workspaceId:string,role:Role,cardId:string,input:CardInput,id:string){
 return commit(workspaceId,role,"post",(all,catalog)=>{
  const cards=readCards(workspaceId),card=cards.find(c=>c.id===cardId);
  assertCardHistory(all,cards);
  if(!card)throw Error("Tarjeta no encontrada.");
  const existing=all.find(e=>e.id===id);
  if(existing){
   const rebuilt=buildCardEntry(card,input,id,all.filter(e=>e.id!==id),catalog,todayLima());
   if(JSON.stringify(existing)===JSON.stringify(rebuilt))return existing;
   throw Error("El identificador ya pertenece a otra operación.");
  }
  const entry=buildCardEntry(card,input,id,all,catalog,todayLima());assertCardHistory([entry,...all],cards);return entry;
 });
}

export function reverseCardOperation(workspaceId:string,role:Role,originalId:string,id:string){return commit(workspaceId,role,"reverse",(all)=>{const existing=all.find(e=>e.id===id);if(existing?.reversalOf===originalId)return existing;const original=all.find(e=>e.id===originalId),cards=readCards(workspaceId),card=cards.find(c=>c.id===original?.card?.id);if(!original||!card)throw Error("Operación no encontrada.");assertCardHistory(all,cards);const entry=reverseCardEntry(card,original,id,all);assertCardHistory([entry,...all],cards);return entry;});}

export function postLoanOpening(space:string,role:Role,id:string,date:string,label:string,account:string,contract:Contract){return commit(space,role,"post",(_,catalog)=>buildLoanOpening(id,date,label,account,contract,catalog,todayLima()));}
export function postLoanPayment(space:string,role:Role,id:string,openId:string,date:string,account:string,amount:string,reference:string,variant?:"prepay"|"mora"|"refinance",terms?:RefinanceTerms&{count:number},options?:LoanPaymentOptions){if((variant==="prepay"||variant==="refinance")&&!allows(role,"reverse"))throw Error("La modificación del contrato requiere permiso reforzado.");return commit(space,role,"post",(all,catalog)=>{const open=all.find(e=>e.id===openId);if(!open)throw Error("Contrato no encontrado.");return buildLoanPayment(id,open,date,account,amount,reference,all.filter(e=>e.id!==id),catalog,todayLima(),false,variant,terms,options);});}
export function reverseLoanOperation(space:string,role:Role,id:string,originalId:string){return commit(space,role,"reverse",all=>{const existing=all.find(e=>e.id===id);if(existing?.reversalOf===originalId)return existing;const original=all.find(e=>e.id===originalId);if(!original)throw Error("Movimiento no encontrado.");return reverseLoanEntry(original,id,all);});}

import {buildAssetOpening,buildAssetEvent,reverseAssetEntry,type AssetTerms,type AssetAction,type AssetExit} from "./assets";
export const postAssetOpening=(space:string,role:Role,id:string,date:string,name:string,account:string,terms:AssetTerms)=>commit(space,role,"post",(_,c)=>buildAssetOpening(id,date,name,account,terms,c,todayLima()));
export const postAssetEvent=(space:string,role:Role,id:string,asset:string,action:Exclude<AssetAction,"open">,date:string,account:string,amount:string,exit?:AssetExit)=>commit(space,role,"post",(all,c)=>buildAssetEvent(id,asset,action,date,account,amount,all.filter(e=>e.id!==id),c,todayLima(),false,exit));
export const reverseAssetOperation=(space:string,role:Role,id:string,original:string)=>commit(space,role,"reverse",all=>{const existing=all.find(e=>e.id===id);if(existing?.reversalOf===original)return existing;const e=all.find(e=>e.id===original);if(!e)throw Error("Operación no encontrada.");return reverseAssetEntry(e,id,all);});

import {readVehicles} from "./local-vehicles";
import {buildVehicleExpense,type VehicleExpenseInput} from "./vehicles";
export const postVehicleExpense=(space:string,role:Role,id:string,vehicle:string,input:VehicleExpenseInput)=>commit(space,role,"post",(all,c)=>buildVehicleExpense(id,vehicle,input,readVehicles(space),all.filter(e=>e.id!==id),c,todayLima()));

import {readWork} from "./local-work";
import {buildReceipt,buildWorkCost,type ReceiptInput} from "./work";
export const postWorkReceipt=(s:string,r:Role,id:string,shift:string,input:ReceiptInput)=>commit(s,r,"post",(all,c)=>buildReceipt(id,shift,input,readWork(s),all.filter(e=>e.id!==id),c,todayLima()));
export const postWorkCost=(s:string,r:Role,id:string,shift:string,input:{date:string;label:string;account:string;category:string;amount:string})=>commit(s,r,"post",(_,c)=>buildWorkCost(id,shift,input,readWork(s),c,todayLima()));

import {readBusiness} from "./local-business";
import {buildBusinessInvoice,buildSettlement,reverseBusiness,type Invoice,type Settlement} from "./business";
export const postBusinessInvoice=(s:string,r:Role,id:string,date:string,input:Invoice)=>commit(s,r,"post",(all,c)=>buildBusinessInvoice(id,date,input,all.filter(e=>e.id!==id),c,todayLima(),readBusiness(s)));
export const postBusinessSettlement=(s:string,r:Role,id:string,date:string,input:Settlement)=>commit(s,r,"post",(all,c)=>buildSettlement(id,date,input,all.filter(e=>e.id!==id),c,todayLima()));
export const reverseBusinessOperation=(s:string,r:Role,id:string,original:string)=>commit(s,r,"reverse",all=>{const existing=all.find(e=>e.id===id);if(existing?.reversalOf===original)return existing;const e=all.find(e=>e.id===original);if(!e)throw Error("Documento no encontrado.");return reverseBusiness(id,e,all);});

import {readTax} from "./local-tax";
import {buildHonorIssue,buildHonorCollection,reverseTax,type Honorarium,type HonorCollection} from "./tax";
export const postHonorIssue=(s:string,r:Role,id:string,date:string,input:Honorarium)=>commit(s,r,"post",(all,c)=>buildHonorIssue(id,date,input,all.filter(e=>e.id!==id),c,todayLima(),readTax(s)));
export const postHonorCollection=(s:string,r:Role,id:string,date:string,input:HonorCollection)=>commit(s,r,"post",(all,c)=>buildHonorCollection(id,date,input,all.filter(e=>e.id!==id),c,todayLima()));
export const reverseHonorOperation=(s:string,r:Role,id:string,original:string)=>commit(s,r,"reverse",all=>{const existing=all.find(e=>e.id===id);if(existing?.reversalOf===original)return existing;const e=all.find(e=>e.id===original);if(!e)throw Error("Honorario no encontrado.");return reverseTax(id,e,all);});

import {buildAgendaLoanPayment,type AgendaLoanDue} from "./agenda-payment";
export const postAgendaLoanPayment=(space:string,role:Role,id:string,expected:AgendaLoanDue,date:string,account:string,amount:string,reference:string)=>commit(space,role,"post",(all,c)=>buildAgendaLoanPayment(id,expected,date,account,amount,reference,all,c,todayLima()));
