import {validDate,type Catalog,currencyOf} from "./catalog.ts";
import {type Entry} from "./ledger.ts";
import {type VehicleStore,type Vehicle,latestMileage} from "./vehicles.ts";
export const fileKinds={insurance:"Seguro / póliza",fine:"Multa / papeleta / impuesto",claim:"Siniestro / accidente / robo",plan:"Plan de mantenimiento",manual:"Manual de fabricante",improvement:"Mejora vehicular",rental:"Alquiler / taquilla"} as const;
export type FileKind=keyof typeof fileKinds;
export type FleetFile={id:string;vehicle:string;kind:FileKind;title:string;date:string;due:string;provider:string;reference:string;detail:string;estimate:number;dueKm:number|null;closed:boolean;closedDate?:string};
export type Tire={id:string;vehicle:string;name:string;size:string;dot:string;date:string;depth:number|null;price:number};
export type TireAction="mount"|"move"|"remove"|"inspect"|"service"|"retire";
export const tireActions:Record<TireAction,string>={mount:"Montar",move:"Rotar / cambiar posición",remove:"Desmontar",inspect:"Inspeccionar",service:"Servicio / reparación",retire:"Dar de baja"};
export const positions={frontLeft:"Delantero izquierdo",frontRight:"Delantero derecho",rearLeft:"Trasero izquierdo",rearRight:"Trasero derecho",front:"Delantero",rear:"Trasero",spare:"Repuesto",axle2Left:"Eje adicional izquierdo",axle2Right:"Eje adicional derecho",axle2InnerLeft:"Eje adicional interior izquierdo",axle2InnerRight:"Eje adicional interior derecho"} as const;
export type Position=keyof typeof positions;
export type TireEvent={id:string;tire:string;date:string;km:number;action:TireAction;position:Position|"";swap:boolean;swapWith?:string;depth:number|null;note:string};
export type FleetLink={id:string;target:string;entry:string};
export type FleetStore={tires:Tire[];events:TireEvent[];files:FleetFile[];links:FleetLink[]};
export const emptyFleet:FleetStore={tires:[],events:[],files:[],links:[]};
const idOk=(s:unknown):s is string=>typeof s==="string"&&/^[a-z]+-[a-z0-9-]{1,90}$/.test(s);
const clean=(s:unknown,n:number,required=false)=>{if(typeof s!=="string"||s.length>n||required&&!s.trim()||/[\u0000-\u001F\u007F]/.test(s))throw Error("Texto inválido.");return s.trim();};
const cents=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0&&n<=9999999999;
const kmOk=(n:unknown):n is number=>typeof n==="number"&&Number.isInteger(n)&&n>=0&&n<=9999999;
const depthOk=(n:unknown)=>n===null||typeof n==="number"&&Number.isFinite(n)&&n>=0&&n<=50&&Math.round(n*10)===n*10;
const iso=(s:string)=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&s>="1900-01-01"&&s<="2099-12-31"&&Number.isFinite(Date.parse(s))&&new Date(s+"T00:00:00Z").toISOString().slice(0,10)===s;
function vehicleFor(vs:VehicleStore,id:string,allowArchived=false){const v=vs.vehicles.find(v=>v.id===id);if(!v||v.archived&&!allowArchived)throw Error("Vehículo no disponible.");return v;}
type TireState={tire:Tire;position:Position|"";retired:boolean;km:number;installedAt:number|null;depth:number|null;last:TireEvent|null};
const allowedPositions=(v:Vehicle)=>v.kind==="motorcycle"?["front","rear","spare"]:v.kind==="truck"?["frontLeft","frontRight","rearLeft","rearRight","spare","axle2Left","axle2Right","axle2InnerLeft","axle2InnerRight"]:["frontLeft","frontRight","rearLeft","rearRight","spare"];
export function tirePositions(v:Vehicle){return allowedPositions(v) as Position[];}
function tireShape(t:Tire){if(!idOk(t.id)||!idOk(t.vehicle)||!iso(t.date)||!depthOk(t.depth)||!cents(t.price))throw Error("Neumático inválido.");return {...t,name:clean(t.name,60,true),size:clean(t.size,32,true),dot:clean(t.dot,32)};}
function fileShape(f:FleetFile){if(!idOk(f.id)||!idOk(f.vehicle)||!Object.hasOwn(fileKinds,f.kind)||!iso(f.date)||f.due!==""&&(!iso(f.due)||f.due<f.date)||!cents(f.estimate)||f.dueKm!==null&&!kmOk(f.dueKm)||typeof f.closed!=="boolean"||f.closed&&(!f.closedDate||!iso(f.closedDate)||f.closedDate<f.date)||!f.closed&&f.closedDate!==undefined)throw Error("Expediente inválido.");return {...f,title:clean(f.title,80,true),provider:clean(f.provider,80),reference:clean(f.reference,100),detail:clean(f.detail,600)};}
function eventShape(e:TireEvent){if(!idOk(e.id)||!idOk(e.tire)||!validDate(e.date)||!kmOk(e.km)||!Object.hasOwn(tireActions,e.action)||e.position!==""&&!Object.hasOwn(positions,e.position)||typeof e.swap!=="boolean"||e.swapWith!==undefined&&(!e.swap||!idOk(e.swapWith))||!depthOk(e.depth)||e.action==="inspect"&&e.depth===null)throw Error("Evento de neumático inválido.");return {...e,note:clean(e.note,160)};}
export function tireStates(data:FleetStore,vs:VehicleStore,vehicle:string,currentKm:number):TireState[]{
 vehicleFor(vs,vehicle,true);const states=data.tires.filter(t=>t.vehicle===vehicle).map(t=>({tire:t,position:"" as Position|"",retired:false,km:0,installedAt:null as number|null,depth:t.depth,last:null as TireEvent|null}));
 const move=(s:TireState,pos:Position|"",km:number)=>{if(s.installedAt!==null)s.km+=km-s.installedAt;s.position=pos;s.installedAt=pos&&pos!=="spare"?km:null;};
 let lastDate="",lastKm=0;
 for(const e of data.events){const s=states.find(s=>s.tire.id===e.tire);if(!s)continue;
  if(s.retired||e.date<s.tire.date||e.date<lastDate||e.km<lastKm)throw Error("Historial de neumáticos inconsistente.");
  if(e.action==="mount"||e.action==="move"){
   if(!e.position||e.position===s.position||e.action==="mount"&&s.position||e.action==="move"&&!s.position)throw Error("Posición o montaje inválido.");
   const other=states.find(x=>x.position===e.position);
   if(other){if(e.action!=="move"||!e.swap||e.swapWith!==other.tire.id)throw Error("La posición está ocupada.");move(other,s.position,e.km);other.last=e;}else if(e.swap)throw Error("No hay neumático para intercambiar.");
   move(s,e.position,e.km);
  }else{
   if(e.position||e.swap)throw Error("Posición no aplicable.");
   if(e.action==="remove"){if(!s.position)throw Error("El neumático no está montado.");move(s,"",e.km);}
   if(e.action==="retire"){if(s.position)throw Error("Desmonta el neumático antes de darlo de baja.");s.retired=true;}
  }
  if(e.depth!==null)s.depth=e.depth;s.last=e;lastDate=e.date;lastKm=e.km;
 }
 return states.map(s=>({...s,km:s.km+(s.installedAt===null?0:Math.max(0,currentKm-s.installedAt))}));
}
export function decodeFleet(raw:string|null,vs:VehicleStore):FleetStore{
 if(!raw)return emptyFleet;const x=JSON.parse(raw) as FleetStore;
 if(!x||!Array.isArray(x.tires)||!Array.isArray(x.events)||!Array.isArray(x.files)||!Array.isArray(x.links)||x.tires.length>400||x.events.length>3000||x.files.length>1500||x.links.length>2000)throw Error("Registro vehicular avanzado inválido.");
 const data={tires:x.tires.map(tireShape),events:x.events.map(eventShape),files:x.files.map(fileShape),links:x.links},ids=new Set<string>(),used=new Set<string>();
 for(const r of [...data.tires,...data.events,...data.files,...data.links]){if(!idOk(r.id)||ids.has(r.id))throw Error("Registro duplicado.");ids.add(r.id);}
 for(const t of data.tires)vehicleFor(vs,t.vehicle,true);
 for(const f of data.files)vehicleFor(vs,f.vehicle,true);
 for(const e of data.events)if(!data.tires.some(t=>t.id===e.tire))throw Error("Evento huérfano.");
 for(const l of data.links){if(typeof l.entry!=="string"||!l.entry.startsWith("local-")||l.entry.length>100||used.has(l.entry)||!data.tires.some(t=>t.id===l.target)&&!data.files.some(f=>f.id===l.target))throw Error("Vínculo inválido.");used.add(l.entry);}
 for(const v of vs.vehicles)tireStates(data,vs,v.id,0);
 return data;
}
const checked=(d:FleetStore,vs:VehicleStore)=>decodeFleet(JSON.stringify(d),vs);
export function addTire(data:FleetStore,vs:VehicleStore,t:Tire,today:string){vehicleFor(vs,t.vehicle);if(t.date>today)throw Error("Fecha futura.");return checked({...data,tires:[...data.tires,t]},vs);}
export function addTireEvent(data:FleetStore,vs:VehicleStore,e:TireEvent,entries:Entry[],today:string){const tire=data.tires.find(t=>t.id===e.tire);if(!tire)throw Error("Neumático inexistente.");const v=vehicleFor(vs,tire.vehicle),last=latestMileage(v,vs,entries);if(e.position&&!allowedPositions(v).includes(e.position))throw Error("Posición incompatible con la carrocería.");if(e.date>today||e.date<v.date||e.km<v.km||e.km>last.km)throw Error("Registra primero el kilometraje acumulado del vehículo.");const other=e.swap?tireStates(data,vs,v.id,last.km).find(t=>t.position===e.position):undefined;return checked({...data,events:[...data.events,{...e,...(other?{swapWith:other.tire.id}:{})}]},vs);}
export function addFleetFile(data:FleetStore,vs:VehicleStore,f:FleetFile,today:string){vehicleFor(vs,f.vehicle);if(f.date>today||f.closed)throw Error("Fecha futura o estado inválido.");return checked({...data,files:[f,...data.files]},vs);}
export function closeFleetFile(data:FleetStore,vs:VehicleStore,id:string,today:string){const f=data.files.find(f=>f.id===id);if(!f||f.closed)throw Error("Expediente no disponible.");vehicleFor(vs,f.vehicle);return checked({...data,files:data.files.map(x=>x.id===id?{...x,closed:true,closedDate:today}:x)},vs);}
export function availableLinks(data:FleetStore,vs:VehicleStore,target:string,entries:Entry[],catalog:Catalog){
 const t=data.tires.find(t=>t.id===target),f=data.files.find(f=>f.id===target),v=vs.vehicles.find(v=>v.id===(t?.vehicle??f?.vehicle));if(!v)return [];
 const reversed=new Set(entries.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));
 return entries.filter(e=>!reversed.has(e.id)&&!data.links.some(l=>l.entry===e.id)&&!e.tax&&!e.business&&!e.card&&!e.loan&&!e.asset&&e.kind!=="reversal"&&e.id.startsWith("local-")&&(!e.vehicle||e.vehicle.id===v.id)&&(!e.legs||e.legs.every(l=>l.currency==="PEN"))&&(!catalog.accounts.find(a=>a.id===e.account)||currencyOf(catalog.accounts.find(a=>a.id===e.account)!)==="PEN")&&(e.kind==="expense"||e.kind==="income"&&(f?.kind==="claim"||f?.kind==="rental"))&&e.date>=(t?.date??f!.date));
}
export function addFleetLink(data:FleetStore,vs:VehicleStore,l:FleetLink,entries:Entry[],catalog:Catalog){const target=data.tires.find(t=>t.id===l.target)??data.files.find(t=>t.id===l.target);if(!target)throw Error("Registro no disponible.");vehicleFor(vs,target.vehicle);if(!availableLinks(data,vs,l.target,entries,catalog).some(e=>e.id===l.entry))throw Error("Movimiento no disponible, moneda incompatible o ya vinculado.");return checked({...data,links:[...data.links,l]},vs);}
export function linkedAmounts(data:FleetStore,target:string,entries:Entry[]){const reversed=new Set(entries.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));const rows=data.links.filter(l=>l.target===target).map(l=>entries.find(e=>e.id===l.entry)).filter((e):e is Entry=>!!e);const active=rows.filter(e=>!reversed.has(e.id));return {rows,reversed,expense:active.filter(e=>e.kind==="expense").reduce((n,e)=>n-e.amount,0),income:active.filter(e=>e.kind==="income").reduce((n,e)=>n+e.amount,0)};}
