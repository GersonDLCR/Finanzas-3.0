// Local demo: exact native and PEN minor units; immutable, balanced postings.
import {defaultCatalog,parseCents,validDate,currencyOf,type Catalog} from "./catalog.ts";
import {parseRate,rateText,toPen,rateScale,maxMinor,type Currency} from "./currency.ts";
import {buildItems,itemInputs,type Item,type ItemInput} from "./movement-detail.ts";
import {rebuildCardEntry,rebuildCardReversal,type CardMeta} from "./cards.ts";
import {rebuildLoanEvent,type LoanMeta} from "./loans.ts";
import {rebuildAssetEvent,type AssetMeta} from "./assets.ts";
import {validateVehicleExpense,type VehicleExpense} from "./vehicles.ts";
import {rebuildTax,type TaxMeta} from "./tax.ts";
import {rebuildBusiness,type BusinessMeta} from "./business.ts";
import {rebuildWorkEntry,type WorkMeta} from "./work.ts";
export {accountNames,categoryNames,parseCents,validDate} from "./catalog.ts";
export type Posting={account:string;debit:number;credit:number};
export type EntryKind="income"|"expense"|"transfer"|"reversal"|"opening";
export type Leg={account:string;currency:Currency;minor:number;pen:number;rate?:number};
export type TransferFee={account:string;category:string;minor:number};
export type Entry={id:string;date:string;label:string;category:string;account:string;amount:number;kind:EntryKind;destination?:string;reversalOf?:string;postings:Posting[];legs?:Leg[];items?:Item[];fee?:TransferFee;fxCost?:number;card?:CardMeta;loan?:LoanMeta;asset?:AssetMeta;vehicle?:VehicleExpense;work?:WorkMeta;business?:BusinessMeta;tax?:TaxMeta};
export type SplitInput={account:string;amount:string;rate?:string};
export type MovementInput={date:string;label:string;category:string;account:string;amount:string;type:"income"|"expense"|"transfer";destination?:string;rate?:string;destinationAmount?:string;exchangeValue?:string;splits?:SplitInput[];items?:ItemInput[];fee?:{account:string;category:string;amount:string}};
const posting=(account:string,debit:number,credit:number):Posting=>({account,debit,credit});
const assetPosting=(leg:Leg)=>posting("Activo:"+leg.account,Math.max(0,leg.pen),Math.max(0,-leg.pen));
export function buildEntry(input:MovementInput,id:string,catalog:Catalog=defaultCatalog,history=false,fxCost?:number):Entry{
 const label=input.label.trim();
 if(!id||id.length>100||!label||label.length>100)throw new Error("Escribe un concepto de 1 a 100 caracteres.");
 if(!validDate(input.date))throw new Error("Selecciona una fecha válida desde noviembre de 2026.");
 function getAccount(id:string|undefined){
  const account=catalog.accounts.find(a=>a.id===id);
  if(!account||(!history&&account.archived)||input.date<account.openingDate)throw new Error("Selecciona una cuenta activa y una fecha igual o posterior a su apertura.");
  return account;
 }
 function valuedLeg(accountId:string,amount:string,rateInput:string|undefined,sign:number):Leg{
  const a=getAccount(accountId),currency=currencyOf(a),minor=parseCents(amount);
  const rate=currency==="PEN"?rateScale:parseRate(rateInput??"");
  const pen=toPen(minor,rate);
  return {account:a.id,currency,minor:sign*minor,pen:sign*pen,...(currency!=="PEN"?{rate}:{})};
 }
 if(fxCost!==undefined&&input.type!=="transfer")throw Error("Costo de divisa incompatible.");
 if(input.type==="transfer"){
  if(input.items!==undefined)throw Error("Las transferencias no admiten detalle de productos o servicios.");
  if(input.splits?.length)throw new Error("Una transferencia tiene solo origen y destino.");
  const from=getAccount(input.account),target=getAccount(input.destination);
  if(from.id===target.id)throw new Error("Selecciona una cuenta de destino distinta a la de origen.");
  const fromCurrency=currencyOf(from),targetCurrency=currencyOf(target),sourceMinor=parseCents(input.amount);
  let destMinor:number,pen:number,rate:number|undefined;
  if(fromCurrency===targetCurrency){
   destMinor=sourceMinor;rate=fromCurrency==="PEN"?undefined:parseRate(input.rate??"");pen=toPen(sourceMinor,rate??rateScale);
  }else{
   destMinor=parseCents(input.destinationAmount??"");
   // The actual PEN leg defines the common valuation, or the user explicitly
   // enters a common PEN equivalent for two foreign currencies. No FX P&L.
   pen=fromCurrency==="PEN"?sourceMinor:targetCurrency==="PEN"?destMinor:parseCents(input.exchangeValue??"");
  }
  if(fxCost!==undefined&&(fromCurrency==="PEN"||targetCurrency!=="PEN"||!Number.isSafeInteger(fxCost)||fxCost<=0||fxCost>maxMinor))throw Error("Costo de divisa inválido.");
  const difference=pen-(fxCost??pen);
  const legs:Leg[]=[{account:from.id,currency:fromCurrency,minor:-sourceMinor,pen:-(fxCost??pen),...(rate?{rate}:{})},{account:target.id,currency:targetCurrency,minor:destMinor,pen,...(rate?{rate}:{})}];
  let fee:TransferFee|undefined;
  if(input.fee!==undefined){
   const a=getAccount(input.fee.account),c=catalog.categories.find(c=>c.id===input.fee!.category);
   if(a.id===target.id||currencyOf(a)!=="PEN")throw Error("La comisión se paga desde una cuenta PEN distinta al destino.");
   if(!c||(!history&&c.archived)||c.type==="income")throw Error("Selecciona una categoría de gasto disponible para la comisión.");
   const minor=parseCents(input.fee.amount);fee={account:a.id,category:c.id,minor};
   legs.push({account:a.id,currency:"PEN",minor:-minor,pen:-minor});
  }
  return {id,date:input.date,label,account:from.id,kind:"transfer",category:"Transferencia",destination:target.id,amount:pen,postings:[...legs.map(assetPosting),...(fee?[posting("Gasto:"+fee.category,fee.minor,0)]:[]),...(difference>0?[posting("Ingreso:Diferencia cambiaria",0,difference)]:difference<0?[posting("Gasto:Diferencia cambiaria",-difference,0)]:[])],...(fxCost!==undefined?{fxCost}:{}),...(fromCurrency!=="PEN"||targetCurrency!=="PEN"||fee?{legs}:{}),...(fee?{fee}:{})};
 }
 if(input.fee!==undefined)throw Error("La comisión separada solo corresponde a transferencias.");
 if(input.type!=="income"&&input.type!=="expense")throw new Error("Tipo de movimiento inválido.");
 const c=catalog.categories.find(a=>a.id===input.category);
 if(!c||(!history&&c.archived)||(c.type!=="both"&&c.type!==input.type))throw new Error("Selecciona una categoría activa y compatible.");
 const income=input.type==="income",sign=income?1:-1;
 const split=input.splits;
 if(split&&(split.length<2||split.length>5||new Set(split.map(l=>l.account)).size!==split.length))throw new Error("Distribuye entre 2 y 5 cuentas distintas.");
 const legs=(split??[{account:input.account,amount:input.amount,rate:input.rate}]).map(l=>valuedLeg(l.account,l.amount,l.rate,sign));
 const total=legs.reduce((n,l)=>n+Math.abs(l.pen),0);
 if(total>maxMinor||(split&&parseCents(input.amount)!==total))throw new Error("La suma equivalente en PEN de los medios de pago debe coincidir exactamente con el total.");
 const items=buildItems(input.items,total);
 return {id,date:input.date,label,account:legs[0].account,kind:input.type,category:c.id,amount:sign*total,postings:[...legs.map(assetPosting),posting((income?"Ingreso:":"Gasto:")+c.id,income?0:total,income?total:0)],...(split||legs[0].currency!=="PEN"?{legs}:{}),...(items?{items}:{})};
}
export function isNonMonetaryLoanRevision(entry:Entry){
 const m=entry.loan;
 return entry.amount===0&&entry.postings.length===0&&entry.legs===undefined&&(entry.kind==="transfer"||entry.kind==="reversal")&&m?.action==="settle"&&m.agreement===true&&m.variant==="refinance"&&m.additional===0&&!!m.reference&&!!m.revision&&m.revision.principal>0&&m.revision.count>0&&m.allocation.capital===0&&m.allocation.interest===0&&m.allocation.fee===0&&m.allocation.insurance===0;
}
export function isBalanced(entry:Entry){
 if(isNonMonetaryLoanRevision(entry))return true;
 return entry.postings.length>=2&&entry.postings.length<=6&&entry.postings.every(p=>Number.isSafeInteger(p.debit)&&Number.isSafeInteger(p.credit)&&p.debit>=0&&p.credit>=0&&(p.debit===0)!==(p.credit===0))&&entry.postings.reduce((sum,p)=>sum+p.debit-p.credit,0)===0;
}
export function buildReversal(original:Entry,id:string,entries:Entry[],date=original.date):Entry{
 if(!validDate(date)||date<original.date)throw Error("La fecha de reversión no puede preceder al original.");
 if(date!==original.date&&(original.vehicle||original.work))throw Error("El ajuste posterior de una jornada o vehículo requiere corrección especializada.");
 if(!id.startsWith("local-")||id.length>100||id===original.id)throw new Error("Identificador inválido.");
 if(original.tax)throw Error("Revierte el honorario desde Tributación.");
 if(original.business)throw Error("Revierte la operación desde Negocios.");
 if(original.asset)throw Error("Corrige el activo desde Patrimonio.");
 if(original.loan)throw Error("Las operaciones de préstamo requieren reversión desde su módulo.");
 if(original.card)throw Error("Las operaciones de tarjeta requieren reversión especializada (pendiente).");
 if(original.kind==="reversal"||original.kind==="opening"||!original.id.startsWith("local-")||!isBalanced(original))throw new Error("Solo se pueden revertir movimientos locales originales.");
 if(entries.some(e=>e.reversalOf===original.id))throw new Error("Este movimiento ya fue revertido.");
 return {...original,id,date,kind:"reversal",label:"Reversión: "+original.label.slice(0,89),reversalOf:original.id,amount:original.destination?original.amount:-original.amount,account:original.destination??original.account,destination:original.destination?original.account:undefined,postings:original.postings.map(p=>posting(p.account,p.credit,p.debit)),...(original.legs?{legs:original.legs.map(l=>({...l,minor:-l.minor,pen:-l.pen}))}:{})};
}
const decimal=(n:number)=>(Math.abs(n)/100).toFixed(2);
function rebuild(x:Partial<Entry>,catalog:Catalog):Entry{
 if(x.fxCost!==undefined&&(x.kind!=="transfer"||x.card||x.vehicle||x.work))throw Error("Costo de divisa incompatible.");
 if(x.card!==undefined){if(x.vehicle!==undefined||x.work!==undefined||x.fee!==undefined)throw Error("Detalle incompatible.");return rebuildCardEntry(x,catalog);}
 if(typeof x.id!=="string"||!x.id.startsWith("local-")||typeof x.date!=="string"||typeof x.label!=="string"||typeof x.category!=="string"||typeof x.account!=="string"||typeof x.amount!=="number"||!Number.isSafeInteger(x.amount)||x.amount===0)throw Error("Entry");
 if(x.kind!==undefined&&x.kind!=="income"&&x.kind!=="expense"&&x.kind!=="transfer")throw Error("Kind");
 const type=x.kind??(x.amount>0?"income":"expense");
 if((type==="expense")!==(x.amount<0))throw Error("Sign");
 const base:MovementInput={date:x.date,label:x.label,category:x.category,account:x.account,amount:decimal(x.amount),type,destination:x.destination};
 if(x.legs){
  if(!Array.isArray(x.legs)||x.legs.length<1||x.legs.length>5||x.legs.some(l=>!l||typeof l.account!=="string"||!Number.isSafeInteger(l.minor)||!Number.isSafeInteger(l.pen)||!l.minor||!l.pen))throw Error("Legs");
  const leg=x.legs[0];
  if(type==="transfer"){
   if(x.legs.length!==(x.fee?3:2))throw Error("Transfer");
   base.amount=decimal(leg.minor);base.destinationAmount=decimal(x.legs[1].minor);base.exchangeValue=decimal(leg.pen);base.rate=leg.rate?rateText(leg.rate):undefined;
  }else if(x.legs.length===1){base.amount=decimal(leg.minor);base.rate=leg.rate?rateText(leg.rate):undefined;}
  else{base.splits=x.legs.map(l=>({account:l.account,amount:decimal(l.minor),rate:l.rate?rateText(l.rate):undefined}));}
 }
 if(x.items!==undefined)base.items=itemInputs(x.items);
 if(x.fee!==undefined){if(type!=="transfer"||!x.legs||!Number.isSafeInteger(x.fee.minor)||x.fee.minor<=0)throw Error("Comisión inválida.");base.fee={account:x.fee.account,category:x.fee.category,amount:decimal(x.fee.minor)};}
 const rebuilt=buildEntry(base,x.id,catalog,true,x.fxCost);
 if(rebuilt.amount!==x.amount||rebuilt.account!==x.account||(x.legs&&JSON.stringify(rebuilt.legs)!==JSON.stringify(x.legs))||(x.items!==undefined&&JSON.stringify(rebuilt.items)!==JSON.stringify(x.items))||(x.fee!==undefined&&JSON.stringify(rebuilt.fee)!==JSON.stringify(x.fee)))throw Error("Inconsistent native units");
 if(x.work!==undefined){if(x.vehicle!==undefined)throw Error("Detalle incompatible.");return rebuildWorkEntry(x.work,rebuilt,catalog,true);}
 if(x.vehicle!==undefined)return {...rebuilt,vehicle:validateVehicleExpense(x.vehicle,rebuilt)};
 return rebuilt;
}
export function decodeEntries(raw:string|null,catalog:Catalog=defaultCatalog):Entry[]{
 if(!raw)return [];
 try{
  const parsed:unknown=JSON.parse(raw);
  if(!Array.isArray(parsed)||parsed.length>1000)return [];
  const originals=new Map<string,Entry>(),reversals=new Map<string,Entry>();
  for(const item of parsed){
   if(!item||typeof item!=="object"||originals.has(item.id)||item.loan!==undefined||item.asset!==undefined||item.business!==undefined||item.tax!==undefined||item.kind==="reversal")continue;
   try{const e=rebuild(item,catalog);originals.set(e.id,e);}catch{continue;}
  }
  for(const item of parsed){
   if(!item||typeof item!=="object")continue;
   const x=item as Partial<Entry>;
   if(x.loan!==undefined||x.asset!==undefined||x.business!==undefined||x.tax!==undefined||x.kind!=="reversal"||typeof x.id!=="string"||typeof x.reversalOf!=="string"||originals.has(x.id)||reversals.has(x.id))continue;
   const original=originals.get(x.reversalOf);if(!original)continue;
   try{reversals.set(x.id,original.card?rebuildCardReversal(original,x.id,[...reversals.values()]):buildReversal(original,x.id,[...reversals.values()],x.date??original.date));}catch{continue;}
  }
  const loans:Entry[]=[];
  for(const item of [...parsed].reverse()){
   if(!item||typeof item!=="object"||item.loan===undefined||item.asset!==undefined||item.vehicle!==undefined||item.work!==undefined||item.business!==undefined||item.tax!==undefined||originals.has(item.id)||reversals.has(item.id)||loans.some(e=>e.id===item.id))continue;
   try{const e=rebuildLoanEvent(item,loans,catalog);loans.unshift(e);(e.kind==="reversal"?reversals:originals).set(e.id,e);}catch{continue;}
  }
  const assets:Entry[]=[];
  for(const item of [...parsed].reverse()){
   if(!item||typeof item!=="object"||item.asset===undefined||item.vehicle!==undefined||item.work!==undefined||item.business!==undefined||item.tax!==undefined||item.loan!==undefined||item.card!==undefined||originals.has(item.id)||reversals.has(item.id))continue;
   try{const e=rebuildAssetEvent(item,assets,catalog);assets.unshift(e);(e.kind==="reversal"?reversals:originals).set(e.id,e);}catch{continue;}
  }
  const business:Entry[]=[];
  for(const item of [...parsed].reverse()){
   if(!item||typeof item!=="object"||item.business===undefined||item.tax!==undefined||item.card!==undefined||item.loan!==undefined||item.asset!==undefined||item.vehicle!==undefined||item.work!==undefined||originals.has(item.id)||reversals.has(item.id))continue;
   try{const e=rebuildBusiness(item,business,catalog);business.unshift(e);(e.kind==="reversal"?reversals:originals).set(e.id,e);}catch{continue;}
  }
  const taxes:Entry[]=[];
  for(const item of [...parsed].reverse()){
   if(!item||typeof item!=="object"||item.tax===undefined||item.business!==undefined||item.card!==undefined||item.loan!==undefined||item.asset!==undefined||item.vehicle!==undefined||item.work!==undefined||originals.has(item.id)||reversals.has(item.id))continue;
   try{const e=rebuildTax(item,taxes,catalog);taxes.unshift(e);(e.kind==="reversal"?reversals:originals).set(e.id,e);}catch{continue;}
  }
  const seen=new Set<string>();
  return parsed.flatMap(item=>{const id=item?.id;if(typeof id!=="string"||seen.has(id))return [];const entry=originals.get(id)??reversals.get(id);if(!entry)return [];seen.add(id);return [entry];});
 }catch{return [];}
}
export function openingEntries(catalog:Catalog):Entry[]{
 return catalog.accounts.filter(a=>a.opening>0).map(a=>{
  const currency=currencyOf(a),pen=toPen(a.opening,currency==="PEN"?rateScale:a.openingRate!),leg:Leg={account:a.id,currency,minor:a.opening,pen,...(currency!=="PEN"?{rate:a.openingRate}:{})};
  return {id:"opening-"+a.id,date:a.openingDate,label:"Saldo inicial: "+a.name,category:"Apertura",account:a.id,amount:pen,kind:"opening",postings:[assetPosting(leg),posting("Patrimonio:Saldo inicial",0,pen)],...(currency!=="PEN"?{legs:[leg]}:{})};
 });
}

// Weighted carrying cost for a sale to PEN, in integer minor units. Only
// histories whose preceding disposals agree with weighted cost are eligible.
function proportionalCost(native:number,pen:number,units:number){
 if(!Number.isSafeInteger(native)||!Number.isSafeInteger(pen)||native<=0||pen<=0||units<=0||units>native)throw Error("Saldo de divisa insuficiente o costo histórico no verificable.");
 const cost=Number((BigInt(pen)*BigInt(units)+BigInt(Math.floor(native/2)))/BigInt(native));
 if(cost<=0||cost>maxMinor||units<native&&cost===pen)throw Error("El costo proporcional no se puede representar en céntimos de PEN.");
 return cost;
}
function costBefore(account:string,units:number,prior:readonly Entry[],catalog:Catalog){
 const a=catalog.accounts.find(a=>a.id===account);
 if(!a||currencyOf(a)==="PEN")throw Error("Cuenta de divisa inválida.");
 let native=a.opening,pen=toPen(a.opening,a.openingRate??rateScale);
 const code="Activo:"+account;
 for(const e of prior){
  const legs=e.legs?.filter(l=>l.account===account)??[];
  const posted=e.postings.filter(p=>p.account===code).reduce((n,p)=>n+p.debit-p.credit,0);
  if(!legs.length){if(posted!==0)throw Error("El historial de la divisa tiene partidas sin unidades nativas.");continue;}
  const delta=legs.reduce((n,l)=>n+l.minor,0),value=legs.reduce((n,l)=>n+l.pen,0);
  if(value!==posted||delta===0||Math.sign(delta)!==Math.sign(value))throw Error("Historial de divisa incoherente.");
  if(delta<0&&proportionalCost(native,pen,-delta)!==-value)throw Error("Una salida anterior no coincide con el costo promedio. No se puede verificar la venta de divisa.");
  native+=delta;pen+=value;
  if(!Number.isSafeInteger(native)||!Number.isSafeInteger(pen)||native<0||pen<0||(native===0)!==(pen===0))throw Error("Historial de divisa incoherente.");
 }
 return proportionalCost(native,pen,units);
}
// Entries are stored newest inserted first. Accounting dates take priority;
// same-day order is insertion order, including reversals.
const chronological=(rows:readonly Entry[])=>[...rows].reverse().sort((a,b)=>a.date.localeCompare(b.date));
export function assertFxHistory(rows:readonly Entry[],catalog:Catalog){
 const ordered=chronological(rows);
 for(let i=0;i<ordered.length;i++){
  const e=ordered[i];
  if(e.fxCost===undefined||e.kind==="reversal")continue;
  const leg=e.legs?.[0];
  if(e.kind!=="transfer"||!leg||costBefore(e.account,-leg.minor,ordered.slice(0,i),catalog)!==e.fxCost)throw Error("El movimiento alteraría el costo histórico de una venta de divisa registrada.");
 }
}
export function buildMovementWithHistory(input:MovementInput,id:string,catalog:Catalog,rows:readonly Entry[]){
 const draft=buildEntry(input,id,catalog);
 const first=draft.legs?.[0],second=draft.legs?.[1];
 if(draft.kind!=="transfer"||!first||!second||first.currency==="PEN"||second.currency!=="PEN")return draft;
 const existing=rows.find(e=>e.id===id);
 if(existing?.fxCost!==undefined)return buildEntry(input,id,catalog,false,existing.fxCost);
 const prior=chronological(rows.filter(e=>e.id!==id&&e.date<=draft.date));
 const cost=costBefore(first.account,-first.minor,prior,catalog);
 const entry=buildEntry(input,id,catalog,false,cost);
 assertFxHistory([entry,...rows],catalog);
 return entry;
}
