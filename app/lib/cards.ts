// E04-B: native billing, same-currency settlement at carrying value, no bank integration.
// Foreign carrying amounts use historical manual PEN valuation; no realized FX calculation.
import {type Catalog,parseCents,validDate,currencyOf} from "./catalog.ts";
import {currencies,maxMinor,parseRate,toPen,validRate,type Currency} from "./currency.ts";
import type {Entry} from "./ledger.ts";
export type Card={id:string;name:string;issuer:string;last4:string;limit:number;opened:string;cutDay:number;dueDay:number;archived:boolean;currency?:Currency};
export type ChargeType="purchase"|"interest"|"fee"|"insurance"|"membership";
export const chargeLabels:Record<ChargeType,string>={purchase:"Compra",interest:"Interés facturado",fee:"Comisión facturada",insurance:"Seguro facturado",membership:"Membresía facturada"};
export type CardMeta={id:string;name:string;action:"charge"|"payment";minor:number;chargeType?:ChargeType;installments?:number;firstCut?:string;dueDay?:number;originalCurrency?:Currency;originalMinor?:number;currency?:Currency;pen?:number;rate?:number};
export type CardInput={date:string;label:string;category:string;amount:string;type:"charge"|"payment";account?:string;chargeType?:ChargeType;installments?:number;originalCurrency?:Currency;originalAmount?:string;rate?:string};
const uuid=/^card-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const clean=(s:string,max:number)=>{if(typeof s!=="string"||!s.trim()||s.trim().length>max||/[\u0000-\u001f\u007f]/.test(s))throw Error("Nombre, emisor o concepto inválido.");return s.trim();};
const day=(n:number)=>Number.isInteger(n)&&n>=1&&n<=28;
export const cardCurrency=(c:{currency?:Currency}):Currency=>c.currency??"PEN";
export function validateCard(c:Card):Card{
 if(!c||!uuid.test(c.id)||typeof c.last4!=="string"||!/^\d{4}$/.test(c.last4)||!Number.isSafeInteger(c.limit)||c.limit<1||c.limit>maxMinor||!validDate(c.opened)||!day(c.cutDay)||!day(c.dueDay)||typeof c.archived!=="boolean"||!currencies.includes(cardCurrency(c)))throw Error("Datos de tarjeta inválidos. Indica últimos 4 dígitos, límite y días del 1 al 28.");
 return {id:c.id,name:clean(c.name,48),issuer:clean(c.issuer,48),last4:c.last4,limit:c.limit,opened:c.opened,cutDay:c.cutDay,dueDay:c.dueDay,archived:c.archived,...(cardCurrency(c)!=="PEN"?{currency:c.currency}:{})};
}
export function decodeCards(raw:string|null):Card[]{
 if(raw===null)return [];
 const parsed=JSON.parse(raw);
 if(!Array.isArray(parsed)||parsed.length>50)throw Error("Catálogo de tarjetas inválido.");
 const cards=parsed.map(validateCard);
 if(new Set(cards.map(c=>c.id)).size!==cards.length)throw Error("Tarjetas duplicadas.");
 return cards;
}
export function activeCardEntries(rows:readonly Entry[],id:string,asOf="2099-12-31"){
 const dated=rows.filter(e=>e.card?.id===id&&e.date<=asOf),reversed=new Set(dated.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));
 return dated.filter(e=>e.kind!=="reversal"&&!reversed.has(e.id));
}
export function cardDebt(rows:readonly Entry[],id:string,asOf="2099-12-31"){return activeCardEntries(rows,id,asOf).reduce((s,e)=>s+(e.card!.action==="charge"?e.card!.minor:-e.card!.minor),0);}
export function cardBookValue(rows:readonly Entry[],id:string){return rows.filter(e=>e.card?.id===id).flatMap(e=>e.postings).filter(p=>p.account==="Pasivo:"+id).reduce((s,p)=>s+p.credit-p.debit,0);}
export function cardDebtByCurrency(rows:readonly Entry[],asOf="2099-12-31"){return currencies.map(currency=>({currency,debt:[...new Set(rows.filter(e=>e.card&&cardCurrency(e.card)===currency).map(e=>e.card!.id))].reduce((n,id)=>n+cardDebt(rows,id,asOf),0)}));}
export function replaceCard(cards:Card[],raw:Card,entries:Entry[]):Card[]{
 const c=validateCard(raw),old=cards.find(x=>x.id===c.id);
 if(cards.some(x=>x.id!==c.id&&x.name.toLocaleLowerCase("es")===c.name.toLocaleLowerCase("es")))throw Error("Ya existe una tarjeta con ese nombre.");
 if(!old&&cards.length>=50)throw Error("Límite de 50 tarjetas.");
 if(old&&(c.opened!==old.opened||c.cutDay!==old.cutDay||c.dueDay!==old.dueDay||c.last4!==old.last4||cardCurrency(c)!==cardCurrency(old)))throw Error("Moneda, fecha, últimos dígitos y ciclo no pueden modificarse en esta demo.");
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
 label=clean(label,100);const name=clean(meta.name,48),amount=meta.minor,liability="Pasivo:"+meta.id,currency=cardCurrency(meta),pen=currency==="PEN"?amount:meta.pen!;
 if(!currencies.includes(currency)||!Number.isSafeInteger(pen)||pen<1||pen>maxMinor)throw Error("Valoración PEN inválida.");
 if(currency!=="PEN"&&meta.action==="charge"&&(!validRate(meta.rate)||toPen(amount,meta.rate)!==pen))throw Error("Tipo de cambio de cargo inválido.");
 if(meta.action==="charge"){
  const c=catalog.categories.find(c=>c.id===category);
  if(!c||(!history&&c.archived)||c.type==="income"||account!==meta.id)throw Error("Categoría de gasto inválida.");
  if(!meta.chargeType||!Object.hasOwn(chargeLabels,meta.chargeType)||!Number.isInteger(meta.installments)||meta.installments!<1||meta.installments!>36||meta.installments!>amount||meta.chargeType!=="purchase"&&meta.installments!==1||!meta.firstCut||!validDate(meta.firstCut)||!day(Number(meta.firstCut.slice(8)))||meta.firstCut!==firstCut(date,Number(meta.firstCut.slice(8)))||!day(meta.dueDay!))throw Error("Fechas o cuotas inválidas.");
  if(!currencies.includes(meta.originalCurrency!)||!Number.isSafeInteger(meta.originalMinor)||meta.originalMinor!<1||meta.originalMinor!>maxMinor||(meta.originalCurrency===currency&&meta.originalMinor!==amount)||meta.chargeType!=="purchase"&&meta.originalCurrency!==currency)throw Error("Importe original inválido.");
  if(!validDate(installmentsOf(meta).at(-1)!.due))throw Error("El cronograma supera el horizonte admitido.");
  const canonical:CardMeta={id:meta.id,name,action:"charge",minor:amount,chargeType:meta.chargeType,installments:meta.installments,firstCut:meta.firstCut,dueDay:meta.dueDay,originalCurrency:meta.originalCurrency,originalMinor:meta.originalMinor,...(currency!=="PEN"?{currency,pen,rate:meta.rate}:{})};
  return {id,date,label,category,account,amount:-pen,kind:"expense",card:canonical,postings:[{account:"Gasto:"+category,debit:pen,credit:0},{account:liability,debit:0,credit:pen}]};
 }
 if(meta.action!=="payment")throw Error("Tipo de operación de tarjeta inválido.");
 const source=catalog.accounts.find(a=>a.id===account);
 if(!source||currencyOf(source)!==currency||(!history&&source.archived)||date<source.openingDate)throw Error("Selecciona una cuenta activa en la moneda de facturación y posterior a su apertura.");
 return {id,date,label,category:"Pago de tarjeta",account,amount:pen,kind:"transfer",card:{id:meta.id,name,action:"payment",minor:amount,...(currency!=="PEN"?{currency,pen}:{})},postings:[{account:liability,debit:pen,credit:0},{account:"Activo:"+account,debit:0,credit:pen}],...(currency!=="PEN"?{legs:[{account,currency,minor:-amount,pen:-pen}]}:{})};
}
export function buildCardEntry(card:Card,input:CardInput,id:string,entries:Entry[],catalog:Catalog,today:string):Entry{
 if(!validDate(input.date)||input.date<card.opened||input.date>today||entries.some(e=>e.card?.id===card.id&&e.date>input.date)||card.archived)throw Error("Fecha anterior a la apertura/última operación, futura o tarjeta archivada.");
 const amount=parseCents(input.amount),debt=cardDebt(entries,card.id),billing=cardCurrency(card);
 if(input.type==="charge"){
  if(debt+amount>card.limit)throw Error("El importe supera la línea disponible.");
  const type=input.chargeType??"purchase",currency=input.originalCurrency??billing,rate=billing==="PEN"?undefined:parseRate(input.rate??"");
  return entryFromMeta(id,input.date,input.label,input.category,card.id,{id:card.id,name:card.name,action:"charge",minor:amount,chargeType:type,installments:input.installments??1,firstCut:firstCut(input.date,card.cutDay),dueDay:card.dueDay,originalCurrency:currency,originalMinor:currency===billing?amount:parseCents(input.originalAmount??""),...(rate?{currency:billing,rate,pen:toPen(amount,rate)}:{})},catalog);
 }
 if(input.type!=="payment"||amount>debt)throw Error("El pago no puede superar la deuda pendiente.");
 const book=cardBookValue(entries,card.id);
 const pen=billing==="PEN"?amount:amount===debt?book:Number((BigInt(book)*BigInt(amount)+BigInt(Math.floor(debt/2)))/BigInt(debt));
 if(billing!=="PEN"&&(pen<1||amount<debt&&pen>=book))throw Error("Importe demasiado pequeño para distribuir el valor PEN. Usa un importe mayor.");
 return entryFromMeta(id,input.date,input.label,"Pago de tarjeta",input.account??"",{id:card.id,name:card.name,action:"payment",minor:amount,...(billing!=="PEN"?{currency:billing,pen}:{})},catalog);
}
export function rebuildCardEntry(x:Partial<Entry>,catalog:Catalog):Entry{
 if(!x.card||typeof x.id!=="string"||typeof x.date!=="string"||typeof x.label!=="string"||typeof x.category!=="string"||typeof x.account!=="string")throw Error("Operación inválida.");
 const e=entryFromMeta(x.id,x.date,x.label,x.category,x.account,x.card,catalog,true);
 if(e.amount!==x.amount||e.kind!==x.kind||e.category!==x.category||JSON.stringify(x.card)!==JSON.stringify(e.card)||JSON.stringify(x.legs)!==JSON.stringify(e.legs)||x.items!==undefined||x.reversalOf!==undefined||x.destination!==undefined)throw Error("Historial de tarjeta inconsistente.");
 return e;
}
export function cardSchedule(rows:readonly Entry[],id:string,asOf="2099-12-31"){
 const entries=activeCardEntries(rows,id,asOf);
 let remaining=entries.filter(e=>e.card?.action==="payment").reduce((n,e)=>n+e.card!.minor,0);
 const items=entries.filter(e=>e.card?.action==="charge").flatMap(e=>installmentsOf(e.card!).map(i=>({...i,id:e.id,label:e.label,date:e.date}))).sort((a,b)=>a.due.localeCompare(b.due)||a.date.localeCompare(b.date)||a.id.localeCompare(b.id)||a.number-b.number);
 return items.map(i=>{const paid=Math.min(i.amount,remaining);remaining-=paid;return {...i,paid,pending:i.amount-paid};});
}


// Reversal is restricted to the most recent active operation; no historical reallocation.
export function latestCardOperation(rows:readonly Entry[],id:string){return activeCardEntries(rows,id).sort((a,b)=>b.date.localeCompare(a.date))[0];}
export function rebuildCardReversal(original:Entry,id:string,existing:Entry[]):Entry{
 if(!original.card||original.kind==="reversal"||!id.startsWith("local-card-")||id.length>100||id===original.id||existing.some(e=>e.reversalOf===original.id))throw Error("Reversión de tarjeta inválida o duplicada.");
 return {...original,id,kind:"reversal",label:"Reversión: "+original.label.slice(0,89),amount:-original.amount,reversalOf:original.id,postings:original.postings.map(p=>({account:p.account,debit:p.credit,credit:p.debit})),...(original.legs?{legs:original.legs.map(l=>({...l,minor:-l.minor,pen:-l.pen}))}:{})};
}
export function reverseCardEntry(card:Card,original:Entry,id:string,entries:Entry[]){
 if(card.archived||original.card?.id!==card.id||latestCardOperation(entries,card.id)?.id!==original.id)throw Error("Solo se permite revertir la última operación vigente de una tarjeta activa.");
 if(original.card.action==="payment"&&cardDebt(entries,card.id)+original.card.minor>card.limit)throw Error("La reversión superaría la línea de crédito actual.");
 return rebuildCardReversal(original,id,entries);
}
