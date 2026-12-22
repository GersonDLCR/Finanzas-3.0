// E04-A: PEN billing and payment, immutable actual charges, no bank integration.
// Foreign merchant amounts are informative; the actual PEN billed amount drives the ledger.
import {type Catalog,parseCents,validDate,currencyOf} from "./catalog.ts";
import {currencies,maxMinor,type Currency} from "./currency.ts";
import type {Entry} from "./ledger.ts";
export type Card={id:string;name:string;issuer:string;last4:string;limit:number;opened:string;cutDay:number;dueDay:number;archived:boolean};
export type ChargeType="purchase"|"interest"|"fee"|"insurance"|"membership";
export const chargeLabels:Record<ChargeType,string>={purchase:"Compra",interest:"Interés facturado",fee:"Comisión facturada",insurance:"Seguro facturado",membership:"Membresía facturada"};
export type CardMeta={id:string;name:string;action:"charge"|"payment";minor:number;chargeType?:ChargeType;installments?:number;firstCut?:string;dueDay?:number;originalCurrency?:Currency;originalMinor?:number};
export type CardInput={date:string;label:string;category:string;amount:string;type:"charge"|"payment";account?:string;chargeType?:ChargeType;installments?:number;originalCurrency?:Currency;originalAmount?:string};
const uuid=/^card-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const clean=(s:string,max:number)=>{if(typeof s!=="string"||!s.trim()||s.trim().length>max||/[\u0000-\u001f\u007f]/.test(s))throw Error("Nombre, emisor o concepto inválido.");return s.trim();};
const day=(n:number)=>Number.isInteger(n)&&n>=1&&n<=28;
export function validateCard(c:Card):Card{
 if(!c||!uuid.test(c.id)||typeof c.last4!=="string"||!/^\d{4}$/.test(c.last4)||!Number.isSafeInteger(c.limit)||c.limit<1||c.limit>maxMinor||!validDate(c.opened)||!day(c.cutDay)||!day(c.dueDay)||typeof c.archived!=="boolean")throw Error("Datos de tarjeta inválidos. Indica últimos 4 dígitos, límite y días del 1 al 28.");
 return {id:c.id,name:clean(c.name,48),issuer:clean(c.issuer,48),last4:c.last4,limit:c.limit,opened:c.opened,cutDay:c.cutDay,dueDay:c.dueDay,archived:c.archived};
}
export function decodeCards(raw:string|null):Card[]{
 if(raw===null)return [];
 const parsed=JSON.parse(raw);
 if(!Array.isArray(parsed)||parsed.length>50)throw Error("Catálogo de tarjetas inválido.");
 const cards=parsed.map(validateCard);
 if(new Set(cards.map(c=>c.id)).size!==cards.length)throw Error("Tarjetas duplicadas.");
 return cards;
}
export function cardDebt(rows:readonly Entry[],id:string,asOf="2099-12-31"){return rows.filter(e=>e.card?.id===id&&e.date<=asOf).reduce((s,e)=>s+(e.card!.action==="charge"?e.card!.minor:-e.card!.minor),0);}
export function replaceCard(cards:Card[],raw:Card,entries:Entry[]):Card[]{
 const c=validateCard(raw),old=cards.find(x=>x.id===c.id);
 if(cards.some(x=>x.id!==c.id&&x.name.toLocaleLowerCase("es")===c.name.toLocaleLowerCase("es")))throw Error("Ya existe una tarjeta con ese nombre.");
 if(!old&&cards.length>=50)throw Error("Límite de 50 tarjetas.");
 if(old&&(c.opened!==old.opened||c.cutDay!==old.cutDay||c.dueDay!==old.dueDay||c.last4!==old.last4))throw Error("Fecha, últimos dígitos y ciclo no pueden modificarse en esta demo.");
 const debt=cardDebt(entries,c.id);
 if(c.limit<debt||c.archived&&debt!==0)throw Error("La línea no puede ser menor a la deuda; solo se archivan tarjetas sin deuda.");
 return old?cards.map(x=>x.id===c.id?c:x):[...cards,c];
}
const iso=(d:Date)=>d.toISOString().slice(0,10);
export function monthDay(date:string,offset:number,day:number){const d=new Date(date+"T00:00:00Z");return iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+offset,day)));}
export function firstCut(date:string,cutDay:number){return monthDay(date,Number(date.slice(8))>cutDay?1:0,cutDay);}
export function dueForCut(cut:string,dueDay:number){return monthDay(cut,dueDay<=Number(cut.slice(8))?1:0,dueDay);}
export function installmentsOf(meta:CardMeta){
 if(meta.action!=="charge")return [];
 const count=meta.installments!,base=Math.floor(meta.minor/count),remainder=meta.minor%count,cut=meta.firstCut!;
 return Array.from({length:count},(_,i)=>{const close=monthDay(cut,i,Number(cut.slice(8)));return {number:i+1,close,due:dueForCut(close,meta.dueDay!),amount:base+(i<remainder?1:0)};});
}
function entryFromMeta(id:string,date:string,label:string,category:string,account:string,meta:CardMeta,catalog:Catalog,history=false):Entry{
 if(!id.startsWith("local-card-")||id.length>100||!validDate(date)||!uuid.test(meta.id)||!Number.isSafeInteger(meta.minor)||meta.minor<1||meta.minor>maxMinor)throw Error("Operación de tarjeta inválida.");
 label=clean(label,100);const name=clean(meta.name,48),amount=meta.minor,liability="Pasivo:"+meta.id;
 if(meta.action==="charge"){
  const c=catalog.categories.find(c=>c.id===category);
  if(!c||(!history&&c.archived)||c.type==="income"||account!==meta.id)throw Error("Categoría de gasto inválida.");
  if(!meta.chargeType||!Object.hasOwn(chargeLabels,meta.chargeType)||!Number.isInteger(meta.installments)||meta.installments!<1||meta.installments!>36||meta.installments!>amount||meta.chargeType!=="purchase"&&meta.installments!==1||!meta.firstCut||!validDate(meta.firstCut)||!day(Number(meta.firstCut.slice(8)))||meta.firstCut!==firstCut(date,Number(meta.firstCut.slice(8)))||!day(meta.dueDay!))throw Error("Fechas o cuotas inválidas.");
  if(!currencies.includes(meta.originalCurrency!)||!Number.isSafeInteger(meta.originalMinor)||meta.originalMinor!<1||meta.originalMinor!>maxMinor||(meta.originalCurrency==="PEN"&&meta.originalMinor!==amount)||meta.chargeType!=="purchase"&&meta.originalCurrency!=="PEN")throw Error("Importe original inválido.");
  if(!validDate(installmentsOf(meta).at(-1)!.due))throw Error("El cronograma supera el horizonte admitido.");
  const canonical:CardMeta={id:meta.id,name,action:"charge",minor:amount,chargeType:meta.chargeType,installments:meta.installments,firstCut:meta.firstCut,dueDay:meta.dueDay,originalCurrency:meta.originalCurrency,originalMinor:meta.originalMinor};
  return {id,date,label,category,account,amount:-amount,kind:"expense",card:canonical,postings:[{account:"Gasto:"+category,debit:amount,credit:0},{account:liability,debit:0,credit:amount}]};
 }
 if(meta.action!=="payment")throw Error("Tipo de operación de tarjeta inválido.");
 const source=catalog.accounts.find(a=>a.id===account);
 if(!source||currencyOf(source)!=="PEN"||(!history&&source.archived)||date<source.openingDate)throw Error("Selecciona una cuenta PEN activa y posterior a su apertura.");
 return {id,date,label,category:"Pago de tarjeta",account,amount,kind:"transfer",card:{id:meta.id,name,action:"payment",minor:amount},postings:[{account:liability,debit:amount,credit:0},{account:"Activo:"+account,debit:0,credit:amount}]};
}
export function buildCardEntry(card:Card,input:CardInput,id:string,entries:Entry[],catalog:Catalog,today:string):Entry{
 if(!validDate(input.date)||input.date<card.opened||input.date>today||entries.some(e=>e.card?.id===card.id&&e.date>input.date)||card.archived)throw Error("Fecha anterior a la apertura/última operación, futura o tarjeta archivada.");
 const amount=parseCents(input.amount),debt=cardDebt(entries,card.id);
 if(input.type==="charge"){
  if(debt+amount>card.limit)throw Error("El importe supera la línea disponible.");
  const type=input.chargeType??"purchase",currency=input.originalCurrency??"PEN";
  return entryFromMeta(id,input.date,input.label,input.category,card.id,{id:card.id,name:card.name,action:"charge",minor:amount,chargeType:type,installments:input.installments??1,firstCut:firstCut(input.date,card.cutDay),dueDay:card.dueDay,originalCurrency:currency,originalMinor:currency==="PEN"?amount:parseCents(input.originalAmount??"")},catalog);
 }
 if(input.type!=="payment"||amount>debt)throw Error("El pago no puede superar la deuda pendiente.");
 return entryFromMeta(id,input.date,input.label,"Pago de tarjeta",input.account??"",{id:card.id,name:card.name,action:"payment",minor:amount},catalog);
}
export function rebuildCardEntry(x:Partial<Entry>,catalog:Catalog):Entry{
 if(!x.card||typeof x.id!=="string"||typeof x.date!=="string"||typeof x.label!=="string"||typeof x.category!=="string"||typeof x.account!=="string")throw Error("Operación inválida.");
 const e=entryFromMeta(x.id,x.date,x.label,x.category,x.account,x.card,catalog,true);
 if(e.amount!==x.amount||e.kind!==x.kind||e.category!==x.category||JSON.stringify(x.card)!==JSON.stringify(e.card)||x.legs!==undefined||x.items!==undefined||x.reversalOf!==undefined||x.destination!==undefined)throw Error("Historial de tarjeta inconsistente.");
 return e;
}
export function cardSchedule(rows:readonly Entry[],id:string,asOf="2099-12-31"){
 const entries=rows.filter(e=>e.card?.id===id&&e.date<=asOf);
 let remaining=entries.filter(e=>e.card?.action==="payment").reduce((n,e)=>n+e.card!.minor,0);
 const items=entries.filter(e=>e.card?.action==="charge").flatMap(e=>installmentsOf(e.card!).map(i=>({...i,id:e.id,label:e.label,date:e.date}))).sort((a,b)=>a.due.localeCompare(b.due)||a.date.localeCompare(b.date)||a.id.localeCompare(b.id)||a.number-b.number);
 return items.map(i=>{const paid=Math.min(i.amount,remaining);remaining-=paid;return {...i,paid,pending:i.amount-paid};});
}
