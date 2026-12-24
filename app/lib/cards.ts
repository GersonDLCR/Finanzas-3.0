// E04-C: native billing, refunds, advances and cross-currency settlement; no bank integration.
// Foreign liabilities use historical PEN valuation; cross-currency settlement records the difference against actual funding valuation.
import {type Catalog,parseCents,parseOpening,validDate,currencyOf} from "./catalog.ts";
import {currencies,maxMinor,parseRate,toPen,validRate,type Currency} from "./currency.ts";
import type {Entry,Posting} from "./ledger.ts";
export type CardMember={id:string;name:string;last4:string};
export type Card={id:string;name:string;issuer:string;product?:string;last4:string;limit:number;opened:string;cutDay:number;dueDay:number;archived:boolean;currency?:Currency;members?:CardMember[];tea?:number;tcea?:number;benefit?:string;points?:number;history?:CardChange[]};
export type CardChange={date:string;limit:number;product?:string;tea?:number;tcea?:number;points:number;benefit?:string};
export type ChargeType="purchase"|"interest"|"fee"|"insurance"|"membership";
export const chargeLabels:Record<ChargeType,string>={purchase:"Compra",interest:"Interés facturado",fee:"Comisión facturada",insurance:"Seguro facturado",membership:"Membresía facturada"};
export const cardChannels={pos:"POS / presencial",internet:"Internet",other:"Otro canal"} as const;
export type CardChannel=keyof typeof cardChannels;
export type CardMeta={id:string;name:string;action:"charge"|"payment"|"refund"|"advance";minor:number;chargeType?:ChargeType;installments?:number;firstCut?:string;dueDay?:number;originalCurrency?:Currency;originalMinor?:number;currency?:Currency;pen?:number;rate?:number;refundOf?:string;sourceMinor?:number;sourcePen?:number;sourceRate?:number;member?:string;channel?:CardChannel;advanceFee?:number;advanceFeeCategory?:string};
export type CardInput={date:string;label:string;category:string;amount:string;type:"charge"|"payment"|"refund"|"advance";account?:string;chargeType?:ChargeType;installments?:number;originalCurrency?:Currency;originalAmount?:string;rate?:string;refundOf?:string;sourceAmount?:string;sourceRate?:string;member?:string;channel?:CardChannel;advanceFee?:string;advanceFeeCategory?:string};
const uuid=/^card-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const clean=(s:string,max:number)=>{if(typeof s!=="string"||!s.trim()||s.trim().length>max||/[\u0000-\u001f\u007f]/.test(s))throw Error("Nombre, emisor o concepto inválido.");return s.trim();};
const day=(n:number)=>Number.isInteger(n)&&n>=1&&n<=28;
export const cardCurrency=(c:{currency?:Currency}):Currency=>c.currency??"PEN";
export function validateCard(c:Card):Card{
 if(!c||!uuid.test(c.id)||typeof c.last4!=="string"||!/^\d{4}$/.test(c.last4)||!Number.isSafeInteger(c.limit)||c.limit<1||c.limit>maxMinor||!validDate(c.opened)||!day(c.cutDay)||!day(c.dueDay)||typeof c.archived!=="boolean"||!currencies.includes(cardCurrency(c)))throw Error("Datos de tarjeta inválidos. Indica últimos 4 dígitos, límite y días del 1 al 28.");
 if(c.members!==undefined&&(!Array.isArray(c.members)||c.members.length>10||new Set(c.members.map(m=>m.id)).size!==c.members.length||c.members.some(m=>!m||!/^member-[a-f0-9-]{36}$/.test(m.id)||!/^\d{4}$/.test(m.last4))))throw Error("Tarjetas adicionales inválidas.");
 const rateValid=(v:unknown)=>v===undefined||typeof v==="number"&&Number.isFinite(v)&&v>=0&&v<=1000;
 if(!rateValid(c.tea)||!rateValid(c.tcea)||c.points!==undefined&&(!Number.isSafeInteger(c.points)||c.points<0||c.points>1e9))throw Error("Condiciones o puntos inválidos.");
 if(c.history!==undefined&&(!Array.isArray(c.history)||c.history.length>200||c.history.some(h=>!h||!validDate(h.date)||!Number.isSafeInteger(h.limit)||h.limit<1||h.limit>maxMinor||!rateValid(h.tea)||!rateValid(h.tcea)||!Number.isSafeInteger(h.points)||h.points<0||h.points>1e9||h.benefit!==undefined&&typeof h.benefit!=="string"||h.product!==undefined&&clean(h.product,48)!==h.product)))throw Error("Historial crediticio inválido.");
 return {id:c.id,name:clean(c.name,48),issuer:clean(c.issuer,48),...(c.product?.trim()?{product:clean(c.product,48)}:{}),last4:c.last4,limit:c.limit,opened:c.opened,cutDay:c.cutDay,dueDay:c.dueDay,archived:c.archived,...(cardCurrency(c)!=="PEN"?{currency:c.currency}:{}),...(c.members?.length?{members:c.members.map(m=>({id:m.id,name:clean(m.name,48),last4:m.last4}))}:{}),...(c.tea!==undefined?{tea:c.tea}:{}),...(c.tcea!==undefined?{tcea:c.tcea}:{}),...(c.benefit?{benefit:clean(c.benefit,160)}:{}),...(c.points!==undefined?{points:c.points}:{}),...(c.history?.length?{history:c.history}: {})};
}
export function decodeCards(raw:string|null):Card[]{
 if(raw===null)return [];
 const parsed=JSON.parse(raw);
 if(!Array.isArray(parsed)||parsed.length>50)throw Error("Catálogo de tarjetas inválido.");
 const cards=parsed.map(validateCard);
 if(new Set(cards.map(c=>c.id)).size!==cards.length)throw Error("Tarjetas duplicadas.");
 for(const c of cards){
  const h=c.history??[],last=h.at(-1);
  if(h.some((v,i)=>v.date<c.opened||i>0&&v.date<h[i-1].date)||last&&(last.limit!==c.limit||last.product!==c.product||last.tea!==c.tea||last.tcea!==c.tcea||last.points!==(c.points??0)||last.benefit!==c.benefit))throw Error("Condiciones crediticias históricas incoherentes.");
 }
 return cards;
}
export function activeCardEntries(rows:readonly Entry[],id:string,asOf="2099-12-31"){
 const dated=rows.filter(e=>e.card?.id===id&&e.date<=asOf),reversed=new Set(dated.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));
 return dated.filter(e=>e.kind!=="reversal"&&!reversed.has(e.id));
}
export function cardDebt(rows:readonly Entry[],id:string,asOf="2099-12-31"){return activeCardEntries(rows,id,asOf).reduce((s,e)=>s+((e.card!.action==="charge"||e.card!.action==="advance")?e.card!.minor:-e.card!.minor),0);}
export function cardBookValue(rows:readonly Entry[],id:string){return rows.filter(e=>e.card?.id===id).flatMap(e=>e.postings).filter(p=>p.account==="Pasivo:"+id).reduce((s,p)=>s+p.credit-p.debit,0);}
export function cardDebtByCurrency(rows:readonly Entry[],asOf="2099-12-31"){return currencies.map(currency=>({currency,debt:[...new Set(rows.filter(e=>e.card&&cardCurrency(e.card)===currency).map(e=>e.card!.id))].reduce((n,id)=>n+cardDebt(rows,id,asOf),0)}));}
export function replaceCard(cards:Card[],raw:Card,entries:Entry[],date?:string):Card[]{
 let c=validateCard(raw);const old=cards.find(x=>x.id===c.id);
 if(cards.some(x=>x.id!==c.id&&x.name.toLocaleLowerCase("es")===c.name.toLocaleLowerCase("es")))throw Error("Ya existe una tarjeta con ese nombre.");
 if(!old&&cards.length>=50)throw Error("Límite de 50 tarjetas.");
 if(old&&(c.opened!==old.opened||c.cutDay!==old.cutDay||c.dueDay!==old.dueDay||c.last4!==old.last4||cardCurrency(c)!==cardCurrency(old)))throw Error("Moneda, fecha, últimos dígitos y ciclo no pueden modificarse en esta demo.");
 const debt=cardDebt(entries,c.id);
 if(c.limit<debt||c.archived&&debt!==0)throw Error("La línea no puede ser menor a la deuda; solo se archivan tarjetas sin deuda.");
 if(old?.members?.some(m=>!c.members?.some(n=>n.id===m.id&&n.name===m.name&&n.last4===m.last4)))throw Error("Las tarjetas adicionales existentes se conservan sin modificación.");
 if(date!==undefined){
  if(!validDate(date)||date<c.opened||old?.history?.some(h=>h.date>date))throw Error("Fecha de condiciones inválida.");
  const snapshot=(v:Card,d:string):CardChange=>({date:d,limit:v.limit,...(v.product?{product:v.product}:{}),...(v.tea!==undefined?{tea:v.tea}:{}),...(v.tcea!==undefined?{tcea:v.tcea}:{}),points:v.points??0,...(v.benefit?{benefit:v.benefit}:{})});
  const h=old?.history??(old?[snapshot(old,old.opened)]:[]);
  const changed=!old||old.limit!==c.limit||old.product!==c.product||old.tea!==c.tea||old.tcea!==c.tcea||(old.points??0)!==(c.points??0)||old.benefit!==c.benefit;
  c=validateCard({...c,history:changed?[...h,snapshot(c,date)]:h});
 }
 return old?cards.map(x=>x.id===c.id?c:x):[...cards,c];
}
const iso=(d:Date)=>d.toISOString().slice(0,10);
export function monthDay(date:string,offset:number,day:number){const d=new Date(date+"T00:00:00Z");return iso(new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+offset,day)));}
export function firstCut(date:string,cutDay:number){return monthDay(date,Number(date.slice(8))>cutDay?1:0,cutDay);}
export function dueForCut(cut:string,dueDay:number){return monthDay(cut,dueDay<=Number(cut.slice(8))?1:0,dueDay);}
export function installmentsOf(meta:CardMeta){
 if(meta.action!=="charge"&&meta.action!=="advance")return [];
 const count=meta.installments!,base=Math.floor(meta.minor/count),remainder=meta.minor%count,cut=meta.firstCut!;
 return Array.from({length:count},(_,i)=>{const close=monthDay(cut,i,Number(cut.slice(8)));return {number:i+1,close,due:dueForCut(close,meta.dueDay!),amount:base+(i<remainder?1:0)};});
}
function entryFromMeta(id:string,date:string,label:string,category:string,account:string,meta:CardMeta,catalog:Catalog,history=false):Entry{
 if(!id.startsWith("local-card-")||id.length>100||!validDate(date)||!uuid.test(meta.id)||!Number.isSafeInteger(meta.minor)||meta.minor<1||meta.minor>maxMinor)throw Error("Operación de tarjeta inválida.");
 label=clean(label,100);const name=clean(meta.name,48),amount=meta.minor,liability="Pasivo:"+meta.id,currency=cardCurrency(meta),pen=currency==="PEN"?amount:meta.pen!;
 if(!currencies.includes(currency)||!Number.isSafeInteger(pen)||pen<1||pen>maxMinor)throw Error("Valoración PEN inválida.");
 if(currency!=="PEN"&&(meta.action==="charge"||meta.action==="advance")&&(!validRate(meta.rate)||toPen(amount,meta.rate)!==pen))throw Error("Tipo de cambio de cargo inválido.");
 if(meta.channel!==undefined&&(meta.action!=="charge"||meta.chargeType!=="purchase"||!Object.hasOwn(cardChannels,meta.channel)))throw Error("Canal de compra inválido.");
 if((meta.advanceFee!==undefined||meta.advanceFeeCategory!==undefined)&&meta.action!=="advance")throw Error("Comisión retenida solo aplicable a una disposición.");
 if(meta.action==="charge"){
  const c=catalog.categories.find(c=>c.id===category);
  if(!c||(!history&&c.archived)||c.type==="income"||account!==meta.id)throw Error("Categoría de gasto inválida.");
  if(!meta.chargeType||!Object.hasOwn(chargeLabels,meta.chargeType)||!Number.isInteger(meta.installments)||meta.installments!<1||meta.installments!>36||meta.installments!>amount||meta.chargeType!=="purchase"&&meta.installments!==1||!meta.firstCut||!validDate(meta.firstCut)||!day(Number(meta.firstCut.slice(8)))||meta.firstCut!==firstCut(date,Number(meta.firstCut.slice(8)))||!day(meta.dueDay!))throw Error("Fechas o cuotas inválidas.");
  if(!currencies.includes(meta.originalCurrency!)||!Number.isSafeInteger(meta.originalMinor)||meta.originalMinor!<1||meta.originalMinor!>maxMinor||(meta.originalCurrency===currency&&meta.originalMinor!==amount)||meta.chargeType!=="purchase"&&meta.originalCurrency!==currency)throw Error("Importe original inválido.");
  if(!validDate(installmentsOf(meta).at(-1)!.due))throw Error("El cronograma supera el horizonte admitido.");
  const canonical:CardMeta={id:meta.id,name,action:"charge",minor:amount,chargeType:meta.chargeType,installments:meta.installments,firstCut:meta.firstCut,dueDay:meta.dueDay,originalCurrency:meta.originalCurrency,originalMinor:meta.originalMinor,...(currency!=="PEN"?{currency,pen,rate:meta.rate}:{}),...(meta.member?{member:clean(meta.member,64)}:{}),...(meta.channel?{channel:meta.channel}:{})};
  return {id,date,label,category,account,amount:-pen,kind:"expense",card:canonical,postings:[{account:"Gasto:"+category,debit:pen,credit:0},{account:liability,debit:0,credit:pen}]};
 }
 if(meta.action==="refund"){
  const c=catalog.categories.find(c=>c.id===category);
  if(!c||c.type==="income"||account!==meta.id||typeof meta.refundOf!=="string"||!meta.refundOf.startsWith("local-card-")||meta.refundOf.length>100||meta.refundOf===id)throw Error("Compra original de devolución inválida.");
  return {id,date,label,category,account,amount:pen,kind:"expense",card:{id:meta.id,name,action:"refund",minor:amount,refundOf:meta.refundOf,...(currency!=="PEN"?{currency,pen}:{})},postings:[{account:liability,debit:pen,credit:0},{account:"Gasto:"+category,debit:0,credit:pen}]};
 }
 const source=catalog.accounts.find(a=>a.id===account);
 if(!source||(!history&&source.archived)||date<source.openingDate)throw Error("Selecciona una cuenta activa y posterior a su apertura.");
 const sourceCurrency=currencyOf(source);
 if(meta.action==="advance"){
  if(sourceCurrency!==currency||meta.installments!==1||!meta.firstCut||!validDate(meta.firstCut)||!day(Number(meta.firstCut.slice(8)))||meta.firstCut!==firstCut(date,Number(meta.firstCut.slice(8)))||!day(meta.dueDay!)||!validDate(installmentsOf(meta)[0].due))throw Error("Cuenta o ciclo de disposición inválido.");
  const fee=meta.advanceFee??0;
  if(!Number.isSafeInteger(fee)||fee<0||fee>=amount||fee===0&&meta.advanceFeeCategory!==undefined)throw Error("La comisión retenida debe ser menor que la deuda bruta.");
  const net=amount-fee,netPen=currency==="PEN"?net:toPen(net,meta.rate!),feePen=pen-netPen;
  if(fee){
   const c=catalog.categories.find(c=>c.id===meta.advanceFeeCategory);
   if(!c||(!history&&c.archived)||c.type==="income"||feePen<=0)throw Error("Categoría o valoración de comisión retenida inválida.");
  }
  return {id,date,label,category:"Disposición de efectivo",account,amount:pen,kind:"transfer",card:{id:meta.id,name,action:"advance",minor:amount,installments:1,firstCut:meta.firstCut,dueDay:meta.dueDay,...(currency!=="PEN"?{currency,pen,rate:meta.rate}:{}),...(fee?{advanceFee:fee,advanceFeeCategory:meta.advanceFeeCategory}:{})},postings:[{account:"Activo:"+account,debit:netPen,credit:0},{account:liability,debit:0,credit:pen},...(fee?[{account:"Gasto:"+meta.advanceFeeCategory,debit:feePen,credit:0}]:[])],...(currency!=="PEN"?{legs:[{account,currency,minor:net,pen:netPen}]}:{})};
 }
 if(meta.action!=="payment")throw Error("Tipo de operación de tarjeta inválido.");
 const cross=sourceCurrency!==currency,sourceMinor=cross?meta.sourceMinor!:amount,sourcePen=cross?meta.sourcePen!:pen;
 if(!Number.isSafeInteger(sourceMinor)||sourceMinor<1||sourceMinor>maxMinor||!Number.isSafeInteger(sourcePen)||sourcePen<1||sourcePen>maxMinor||cross&&(sourceCurrency==="PEN"?sourcePen!==sourceMinor:!validRate(meta.sourceRate)||toPen(sourceMinor,meta.sourceRate)!==sourcePen))throw Error("Importe o valoración de la cuenta de origen inválida.");
 const postings:Posting[]=[{account:liability,debit:pen,credit:0},{account:"Activo:"+account,debit:0,credit:sourcePen}];
 if(sourcePen>pen)postings.push({account:"Gasto:Diferencia cambiaria",debit:sourcePen-pen,credit:0});
 if(sourcePen<pen)postings.push({account:"Ingreso:Diferencia cambiaria",debit:0,credit:pen-sourcePen});
 return {id,date,label,category:"Pago de tarjeta",account,amount:pen,kind:"transfer",card:{id:meta.id,name,action:"payment",minor:amount,...(currency!=="PEN"?{currency,pen}:{}),...(cross?{sourceMinor,sourcePen,...(sourceCurrency!=="PEN"?{sourceRate:meta.sourceRate}:{})}:{})},postings,...(sourceCurrency!=="PEN"||cross?{legs:[{account,currency:sourceCurrency,minor:-sourceMinor,pen:-sourcePen}]}:{})};
}
export function buildCardEntry(card:Card,input:CardInput,id:string,entries:Entry[],catalog:Catalog,today:string):Entry{
 if(!validDate(input.date)||input.date<card.opened||input.date>today||entries.some(e=>e.card?.id===card.id&&e.date>input.date)||card.archived)throw Error("Fecha anterior a la apertura/última operación, futura o tarjeta archivada.");
 const amount=parseCents(input.amount),debt=cardDebt(entries,card.id),billing=cardCurrency(card);
 if(input.channel!==undefined&&(input.type!=="charge"||(input.chargeType??"purchase")!=="purchase"))throw Error("El canal corresponde a una compra.");
 if(input.type!=="advance"&&(input.advanceFee||input.advanceFeeCategory))throw Error("La comisión retenida corresponde a una disposición.");
 if(input.type==="charge"||input.type==="advance"){
  if(debt+amount>card.limit)throw Error("El importe supera la línea disponible.");
  const rate=billing==="PEN"?undefined:parseRate(input.rate??""),valuation=rate?{currency:billing,rate,pen:toPen(amount,rate)}:{};
  if(input.type==="advance"){const fee=input.advanceFee?.trim()?parseOpening(input.advanceFee):0;return entryFromMeta(id,input.date,input.label,"Disposición de efectivo",input.account??"",{id:card.id,name:card.name,action:"advance",minor:amount,installments:1,firstCut:firstCut(input.date,card.cutDay),dueDay:card.dueDay,...valuation,...(fee?{advanceFee:fee,advanceFeeCategory:input.advanceFeeCategory}:{})},catalog);}
  const type=input.chargeType??"purchase",currency=input.originalCurrency??billing;
  const member=input.member?card.members?.find(m=>m.id===input.member):undefined;
  if(input.member&&!member)throw Error("Tarjeta adicional no encontrada.");
  return entryFromMeta(id,input.date,input.label,input.category,card.id,{id:card.id,name:card.name,action:"charge",minor:amount,chargeType:type,installments:input.installments??1,firstCut:firstCut(input.date,card.cutDay),dueDay:card.dueDay,originalCurrency:currency,originalMinor:currency===billing?amount:parseCents(input.originalAmount??""),...valuation,...(member?{member:member.name+" · "+member.last4}:{}),...(input.channel?{channel:input.channel}:{})},catalog);
 }
 if(input.type!=="payment"&&input.type!=="refund"||amount>debt)throw Error("El importe no puede superar la deuda pendiente.");
 const book=cardBookValue(entries,card.id);
 const pen=billing==="PEN"?amount:amount===debt?book:Number((BigInt(book)*BigInt(amount)+BigInt(Math.floor(debt/2)))/BigInt(debt));
 if(billing!=="PEN"&&(pen<1||amount<debt&&pen>=book))throw Error("Importe demasiado pequeño para distribuir el valor PEN. Usa un importe mayor.");
 const valuation=billing!=="PEN"?{currency:billing,pen}:{};
 if(input.type==="refund"){
  const valid=activeCardEntries(entries,card.id),original=valid.find(e=>e.id===input.refundOf&&e.card?.action==="charge"&&e.card.chargeType==="purchase");
  if(!original||amount>refundRemaining(entries,card.id,original.id))throw Error("La devolución supera el saldo de la compra original o la compra no está vigente.");
  return entryFromMeta(id,input.date,input.label,original.category,card.id,{id:card.id,name:card.name,action:"refund",minor:amount,refundOf:original.id,...valuation},catalog);
 }
 const source=catalog.accounts.find(a=>a.id===input.account);
 if(!source)throw Error("Cuenta de origen inválida.");
 const sourceCurrency=currencyOf(source),cross=sourceCurrency!==billing;
 const sourceMinor=cross?parseCents(input.sourceAmount??""):amount,sourceRate=cross&&sourceCurrency!=="PEN"?parseRate(input.sourceRate??""):undefined;
 const sourcePen=cross?(sourceRate?toPen(sourceMinor,sourceRate):sourceMinor):pen;
 return entryFromMeta(id,input.date,input.label,"Pago de tarjeta",source.id,{id:card.id,name:card.name,action:"payment",minor:amount,...valuation,...(cross?{sourceMinor,sourcePen,...(sourceRate?{sourceRate}:{})}:{})},catalog);
}
export function rebuildCardEntry(x:Partial<Entry>,catalog:Catalog):Entry{
 if(!x.card||typeof x.id!=="string"||typeof x.date!=="string"||typeof x.label!=="string"||typeof x.category!=="string"||typeof x.account!=="string")throw Error("Operación inválida.");
 const e=entryFromMeta(x.id,x.date,x.label,x.category,x.account,x.card,catalog,true);
 if(e.amount!==x.amount||e.kind!==x.kind||e.category!==x.category||JSON.stringify(x.card)!==JSON.stringify(e.card)||JSON.stringify(x.legs)!==JSON.stringify(e.legs)||x.items!==undefined||x.reversalOf!==undefined||x.destination!==undefined)throw Error("Historial de tarjeta inconsistente.");
 return e;
}
export function refundRemaining(rows:readonly Entry[],id:string,originalId:string){const active=activeCardEntries(rows,id),original=active.find(e=>e.id===originalId&&e.card?.action==="charge"&&e.card.chargeType==="purchase");return original?Math.max(0,original.card!.minor-active.filter(e=>e.card?.action==="refund"&&e.card.refundOf===originalId).reduce((n,e)=>n+e.card!.minor,0)):0;}
export function cardSchedule(rows:readonly Entry[],id:string,asOf="2099-12-31"){
 const entries=activeCardEntries(rows,id,asOf);
 let remaining=entries.filter(e=>e.card?.action==="payment").reduce((n,e)=>n+e.card!.minor,0);
 const items=entries.filter(e=>e.card?.action==="charge"||e.card?.action==="advance").flatMap(e=>{let refund=entries.filter(r=>r.card?.action==="refund"&&r.card.refundOf===e.id).reduce((n,r)=>n+r.card!.minor,0);return installmentsOf(e.card!).reverse().map(i=>{const applied=Math.min(i.amount,refund);refund-=applied;return {...i,amount:i.amount-applied,id:e.id,label:e.label,date:e.date};}).filter(i=>i.amount>0);}).sort((a,b)=>a.due.localeCompare(b.due)||a.date.localeCompare(b.date)||a.id.localeCompare(b.id)||a.number-b.number);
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
 if((original.card.action==="payment"||original.card.action==="refund")&&cardDebt(entries,card.id)+original.card.minor>card.limit)throw Error("La reversión superaría la línea de crédito actual.");
 return rebuildCardReversal(original,id,entries);
}

export function cardCycleOverview(rows:readonly Entry[],id:string,asOf:string){
 const schedule=cardSchedule(rows,id,asOf);
 const pending=schedule.reduce((n,r)=>n+r.pending,0);
 const billed=schedule.filter(r=>r.close<=asOf).reduce((n,r)=>n+r.pending,0);
 const overdue=schedule.filter(r=>r.due<asOf).reduce((n,r)=>n+r.pending,0);
 return {pending,billed,overdue,unbilled:pending-billed};
}
// Replay insertion order, not accounting date: a later reversal may have the
// original posting date, but its applicability depends on what was active then.
// Historical credit limits are not inferred from current terms.
export function assertCardHistory(rows:readonly Entry[],cards:readonly Card[]){
 const prior:Entry[]=[];
 for(const e of [...rows].reverse()){
  if(!e.card)continue;
  const m=e.card,c=cards.find(c=>c.id===m.id);
  if(!c||cardCurrency(c)!==cardCurrency(m)||e.date<c.opened)throw Error("Referencia de tarjeta inválida.");
  const debt=cardDebt(prior,c.id),book=cardBookValue(prior,c.id);
  if(e.kind==="reversal"){
   const original=latestCardOperation(prior,c.id);
   if(!original||original.id!==e.reversalOf||JSON.stringify(rebuildCardReversal(original,e.id,prior))!==JSON.stringify(e))throw Error("Reversión de tarjeta fuera de secuencia.");
  }else{
   if((m.action==="charge"||m.action==="advance")&&(m.firstCut!==firstCut(e.date,c.cutDay)||m.dueDay!==c.dueDay))throw Error("Ciclo histórico incoherente.");
   if(m.member&&!c.members?.some(member=>member.name+" · "+member.last4===m.member))throw Error("Tarjeta adicional histórica desconocida.");
   if(prior.some(p=>p.card?.id===c.id&&p.date>e.date))throw Error("Operación de tarjeta retroactiva.");
   if(m.action==="payment"||m.action==="refund"){
    if(m.minor>debt||debt<=0)throw Error("Abono o devolución supera la deuda histórica.");
    if(m.action==="refund"){
     const purchase=activeCardEntries(prior,c.id).find(p=>p.id===m.refundOf&&p.card?.action==="charge"&&p.card.chargeType==="purchase");
     if(!purchase||purchase.category!==e.category||m.minor>refundRemaining(prior,c.id,purchase.id))throw Error("Devolución sin compra vigente o superior al saldo reembolsable.");
    }
    if(cardCurrency(c)!=="PEN"){
     const expected=m.minor===debt?book:Number((BigInt(book)*BigInt(m.minor)+BigInt(Math.floor(debt/2)))/BigInt(debt));
     if(expected!==m.pen||expected<=0||m.minor<debt&&expected>=book)throw Error("Valor histórico del pasivo incoherente.");
    }
   }
  }
  prior.unshift(e);
  if(cardDebt(prior,c.id)<0||cardBookValue(prior,c.id)<0)throw Error("Pasivo de tarjeta negativo.");
 }
 for(const c of cards){
  const debt=cardDebt(prior,c.id);
  if(debt>c.limit||c.archived&&debt!==0||cardSchedule(prior,c.id).reduce((n,i)=>n+i.pending,0)!==debt)throw Error("Deuda, línea o cronograma de tarjeta incoherentes.");
 }
}
