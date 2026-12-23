// E08: operating shifts and explicit cash receipts. Integer PEN cents.
import {validDate,parseCents,currencyOf,type Catalog} from "./catalog.ts";
import {buildEntry,type Entry} from "./ledger.ts";
import type {VehicleStore} from "./vehicles.ts";
import {maxMinor} from "./currency.ts";
export const activityKinds={taxi:"Taxi / transporte",employment:"Empleo",independent:"Independiente",business:"Negocio"} as const;
export type Channel={id:string;name:string;trips:number;gross:number;commission:number;discount:number;bonus:number;note:string};
export type Shift={id:string;name:string;kind:keyof typeof activityKinds;vehicle:string;date:string;start:string;endDate:string;end:string;breakMinutes:number;kmStart:number|null;kmEnd:number|null;channels:Channel[];note:string};
export type WorkLink={id:string;shift:string;entry:string};
export type WorkStore={shifts:Shift[];links:WorkLink[]};
export const emptyWork:WorkStore={shifts:[],links:[]};
export type WorkMeta={shift:string;name:string;action:"receipt"|"cost";channel?:string;channelName?:string;commission?:number;commissionCategory?:string};
const idOk=(s:unknown):s is string=>typeof s==="string"&&/^[a-z]+-[a-z0-9-]{1,90}$/.test(s);
const clean=(s:unknown,n:number,required=false)=>{if(typeof s!=="string"||s.length>n||required&&!s.trim()||/[\u0000-\u001f\u007f]/.test(s))throw Error("Texto inválido.");return s.trim();};
const cents=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0&&n<=maxMinor;
const whole=(n:unknown,max:number):n is number=>typeof n==="number"&&Number.isInteger(n)&&n>=0&&n<=max;
const dateTime=(d:string,t:string)=>{if(!validDate(d)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(t))throw Error("Fecha u hora inválida.");return Date.parse(d+"T"+t+":00Z")/60000;};
export function shiftMinutes(s:Shift){return dateTime(s.endDate,s.end)-dateTime(s.date,s.start)-s.breakMinutes;}
export const channelDue=(c:Channel)=>c.gross+c.bonus-c.discount-c.commission;
export function percentageCents(gross:number,percent:number){if(!cents(gross)||!Number.isInteger(percent)||percent<0||percent>10000)throw Error("Porcentaje inválido.");return Math.round(gross*percent/10000);}
function channelShape(c:Channel):Channel{
 if(!idOk(c.id)||!whole(c.trips,9999)||![c.gross,c.commission,c.discount,c.bonus].every(cents)||c.discount>c.gross+c.bonus||c.commission>c.gross+c.bonus-c.discount||channelDue(c)<=0||c.gross+c.bonus>maxMinor)throw Error("El canal debe tener saldo neto positivo y valores válidos.");
 return {...c,name:clean(c.name,60,true),note:clean(c.note,160)};
}
function shiftShape(s:Shift):Shift{
 if(!idOk(s.id)||!Object.hasOwn(activityKinds,s.kind)||typeof s.vehicle!=="string"||s.vehicle!==""&&!idOk(s.vehicle)||!whole(s.breakMinutes,1439)||!Array.isArray(s.channels)||s.channels.length>12||new Set(s.channels.map(c=>c.id)).size!==s.channels.length)throw Error("Jornada inválida.");
 const duration=dateTime(s.endDate,s.end)-dateTime(s.date,s.start);
 if(duration<=0||duration>1440||s.breakMinutes>=duration)throw Error("La jornada debe durar entre 1 minuto y 24 horas, descontando pausas válidas.");
 if((s.kmStart===null)!==(s.kmEnd===null)||s.kmStart!==null&&(!whole(s.kmStart,9999999)||!whole(s.kmEnd,9999999)||s.kmEnd<s.kmStart))throw Error("Kilometraje inicial y final inválidos.");
 const channels=s.channels.map(channelShape);
 if(channels.reduce((n,c)=>n+c.gross+c.bonus,0)>maxMinor)throw Error("Total de jornada fuera de límite.");
 if(new Set(channels.map(c=>c.name.toLocaleLowerCase("es"))).size!==channels.length)throw Error("No repitas el mismo canal en una jornada.");
 return {...s,name:clean(s.name,60,true),channels,note:clean(s.note,200)};
}
export function decodeWork(raw:string|null):WorkStore{
 if(!raw)return emptyWork;const x=JSON.parse(raw) as WorkStore;
 if(!x||!Array.isArray(x.shifts)||!Array.isArray(x.links)||x.shifts.length>1000||x.links.length>2000)throw Error("Registro de trabajo inválido.");
 const shifts=x.shifts.map(shiftShape),ids=new Set<string>(),linked=new Set<string>();
 for(const s of shifts){if(ids.has(s.id))throw Error("Jornada duplicada.");ids.add(s.id);}
 const ordered=shifts.slice().sort((a,b)=>dateTime(a.date,a.start)-dateTime(b.date,b.start));
 for(let i=1;i<ordered.length;i++)if(dateTime(ordered[i].date,ordered[i].start)<dateTime(ordered[i-1].endDate,ordered[i-1].end))throw Error("Las jornadas no pueden superponerse.");
 for(const l of x.links){if(!idOk(l.id)||ids.has(l.id)||!shifts.some(s=>s.id===l.shift)||typeof l.entry!=="string"||!l.entry.startsWith("local-")||l.entry.length>100||linked.has(l.entry))throw Error("Vínculo inválido.");linked.add(l.entry);ids.add(l.id);}
 return {shifts,links:x.links};
}
export function addShift(d:WorkStore,s:Shift,vs:VehicleStore,today:string){
 if(s.endDate>today||s.date>today)throw Error("Registra jornadas ya realizadas.");
 if(s.vehicle){const v=vs.vehicles.find(v=>v.id===s.vehicle);if(!v||v.archived||s.date<v.date)throw Error("Vehículo no disponible en esa fecha.");if(s.kmStart===null||s.kmStart<v.km)throw Error("Ingresa el kilometraje acumulado del vehículo.");}
 return decodeWork(JSON.stringify({...d,shifts:[s,...d.shifts]}));
}
const active=(entries:Entry[])=>{const reversed=new Set(entries.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));return entries.filter(e=>e.kind!=="reversal"&&!reversed.has(e.id));};
export function receiptsFor(entries:Entry[],shift:string,channel:string){return active(entries).filter(e=>e.work?.action==="receipt"&&e.work.shift===shift&&e.work.channel===channel);}
export function channelBalance(s:Shift,c:Channel,entries:Entry[]){const rows=receiptsFor(entries,s.id,c.id),collected=rows.reduce((n,e)=>n+e.amount,0),withheld=rows.reduce((n,e)=>n+(e.work!.commission??0),0);return {rows,collected,withheld,remaining:channelDue(c)-collected,remainingCommission:c.commission-withheld};}
function shiftFor(d:WorkStore,id:string){const s=d.shifts.find(s=>s.id===id);if(!s)throw Error("Jornada no encontrada.");return s;}
function penAccount(c:Catalog,a:string){const account=c.accounts.find(x=>x.id===a);if(!account||currencyOf(account)!=="PEN")throw Error("Selecciona una cuenta PEN.");}
export function rebuildWorkEntry(meta:WorkMeta,base:Entry,catalog:Catalog,history=false):Entry{
 if(!meta||!idOk(meta.shift)||!["receipt","cost"].includes(meta.action)||base.legs||base.items||base.vehicle||base.card||base.loan||base.asset)throw Error("Detalle de trabajo incompatible.");
 penAccount(catalog,base.account);const name=clean(meta.name,60,true);
 if(meta.action==="cost"){
  if(base.kind!=="expense"||meta.channel!==undefined||meta.commission!==undefined||meta.commissionCategory!==undefined||meta.channelName!==undefined)throw Error("Gasto de jornada inválido.");
  return {...base,work:{shift:meta.shift,name,action:"cost"}};
 }
 if(base.kind!=="income"||!idOk(meta.channel)||!cents(meta.commission)||base.amount+meta.commission>maxMinor)throw Error("Cobro de trabajo inválido.");
 const channelName=clean(meta.channelName,60,true),commissionCategory=meta.commissionCategory??"";
 const cat=catalog.categories.find(c=>c.id===commissionCategory);
 if(meta.commission&&(!cat||cat.type==="income"||!history&&cat.archived)||!meta.commission&&commissionCategory)throw Error("Categoría de comisión inválida.");
 const postings=base.postings.map(p=>p.account.startsWith("Ingreso:")?{...p,credit:p.credit+meta.commission!}:p);
 if(meta.commission)postings.splice(1,0,{account:"Gasto:"+commissionCategory,debit:meta.commission,credit:0});
 return {...base,postings,work:{shift:meta.shift,name,action:"receipt",channel:meta.channel,channelName,commission:meta.commission,commissionCategory}};
}
export type ReceiptInput={date:string;account:string;category:string;channel:string;net:string;commission:string;commissionCategory:string};
export function buildReceipt(id:string,shiftId:string,input:ReceiptInput,d:WorkStore,entries:Entry[],catalog:Catalog,today:string){
 const s=shiftFor(d,shiftId),c=s.channels.find(c=>c.id===input.channel);if(!c||input.date<s.endDate||input.date>today)throw Error("Fecha de cobro anterior al cierre de jornada o futura.");
 const net=parseCents(input.net),commission=input.commission.trim()==="0"||/^0+(?:[.,]0+)?$/.test(input.commission.trim())?0:parseCents(input.commission),b=channelBalance(s,c,entries);
 if(net>b.remaining||commission>b.remainingCommission||net===b.remaining&&commission!==b.remainingCommission)throw Error("El cobro o la comisión excede el saldo; el último cobro debe liquidar la comisión restante.");
 const base=buildEntry({date:input.date,label:"Cobro "+s.name+" · "+c.name.slice(0,24),category:input.category,account:input.account,amount:input.net,type:"income"},id,catalog);
 return rebuildWorkEntry({shift:s.id,name:s.name,action:"receipt",channel:c.id,channelName:c.name,commission,commissionCategory:commission?input.commissionCategory:""},base,catalog);
}
export function buildWorkCost(id:string,shiftId:string,input:{date:string;label:string;account:string;category:string;amount:string},d:WorkStore,catalog:Catalog,today:string){
 const s=shiftFor(d,shiftId);if(input.date<s.date||input.date>today)throw Error("Fecha de gasto inválida.");const base=buildEntry({...input,type:"expense"},id,catalog);
 return rebuildWorkEntry({shift:s.id,name:s.name,action:"cost"},base,catalog);
}
export function eligibleWorkCosts(d:WorkStore,shiftId:string,entries:Entry[],catalog:Catalog){
 const s=shiftFor(d,shiftId);
 return active(entries).filter(e=>e.id.startsWith("local-")&&e.kind==="expense"&&!e.work&&!e.business&&!e.card&&!e.loan&&!e.asset&&!d.links.some(l=>l.entry===e.id)&&e.date>=s.date&&e.date<=s.endDate&&(!e.vehicle||e.vehicle.id===s.vehicle)&&catalog.accounts.some(a=>a.id===e.account&&currencyOf(a)==="PEN")&&(!e.legs||e.legs.every(l=>l.currency==="PEN")));
}
export function addWorkLink(d:WorkStore,l:WorkLink,entries:Entry[],catalog:Catalog){if(!eligibleWorkCosts(d,l.shift,entries,catalog).some(e=>e.id===l.entry))throw Error("Gasto incompatible o ya asignado a otra jornada.");return decodeWork(JSON.stringify({...d,links:[l,...d.links]}));}
export function shiftSummary(s:Shift,d:WorkStore,entries:Entry[]){
 const rows=active(entries),costs=rows.filter(e=>e.work?.shift===s.id&&e.work.action==="cost"||d.links.some(l=>l.shift===s.id&&l.entry===e.id)),expense=costs.reduce((n,e)=>n-e.amount,0),fuel=costs.filter(e=>e.vehicle?.type==="fuel").reduce((n,e)=>n-e.amount,0),channels=s.channels.map(c=>({...c,...channelBalance(s,c,entries),due:channelDue(c)})),gross=s.channels.reduce((n,c)=>n+c.gross+c.bonus,0),discount=s.channels.reduce((n,c)=>n+c.discount,0),commission=s.channels.reduce((n,c)=>n+c.commission,0),collected=channels.reduce((n,c)=>n+c.collected,0),withheld=channels.reduce((n,c)=>n+c.withheld,0),due=gross-discount-commission,minutes=shiftMinutes(s),km=s.kmStart===null?null:s.kmEnd!-s.kmStart;
 return {s,channels,costs,gross,discount,commission,collected,withheld,due,remaining:due-collected,expense,fuel,net:collected-expense,expected:due-expense,minutes,km,trips:s.channels.reduce((n,c)=>n+c.trips,0)};
}
export function workReport(d:WorkStore,entries:Entry[],from:string,to:string,vehicle=""){
 const rows=d.shifts.filter(s=>s.date>=from&&s.date<=to&&(!vehicle||s.vehicle===vehicle)).map(s=>shiftSummary(s,d,entries)),sum=(f:(s:ReturnType<typeof shiftSummary>)=>number)=>rows.reduce((n,r)=>n+f(r),0);
 const minutes=sum(s=>s.minutes),km=sum(s=>s.km??0),net=sum(s=>s.net),distanceNet=sum(s=>s.km!==null&&s.km>0?s.net:0),group=new Map<string,{name:string;trips:number;due:number;collected:number;commission:number}>();
 for(const r of rows)for(const c of r.channels){const key=c.name.toLocaleLowerCase("es"),old=group.get(key)??{name:c.name,trips:0,due:0,collected:0,commission:0};group.set(key,{...old,trips:old.trips+c.trips,due:old.due+c.due,collected:old.collected+c.collected,commission:old.commission+c.commission});}
 return {rows,minutes,km,net,gross:sum(s=>s.gross),commission:sum(s=>s.commission),discount:sum(s=>s.discount),due:sum(s=>s.due),collected:sum(s=>s.collected),remaining:sum(s=>s.remaining),expense:sum(s=>s.expense),fuel:sum(s=>s.fuel),expected:sum(s=>s.expected),trips:sum(s=>s.trips),perHour:minutes?Math.round(net*60/minutes):null,perKm:km?Math.round(distanceNet/km):null,channels:[...group.values()]};
}
export function workScenario(km:number,efficiency:number,price:number,gross:number,commission:number,other:number){if(![km,efficiency,price,gross,commission,other].every(Number.isFinite)||km<0||efficiency<=0||price<0||gross<0||commission<0||commission>100||other<0)return null;const fuel=Math.round(km/efficiency*price*100),fees=Math.round(gross*commission),net=Math.round(gross*100)-fuel-fees-Math.round(other*100);return [fuel,fees,net].every(Number.isSafeInteger)?{fuel,fees,net}:null;}
