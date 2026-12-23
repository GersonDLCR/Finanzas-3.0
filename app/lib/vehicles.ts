// E07-A: vehicle facts and expense metadata. Money uses integer PEN cents.
import {validDate,parseCents,currencyOf,type Catalog} from "./catalog.ts";
import {calculateItem,quantityText,type ItemInput} from "./movement-detail.ts";
import {buildEntry,type Entry,type SplitInput} from "./ledger.ts";
import {assetState} from "./assets.ts";
import {loanOpenings} from "./loans.ts";
export const fuelTypes={gasoline:"Gasolina",diesel:"Diésel",gnv:"GNV",glp:"GLP",electric:"Electricidad",other:"Otro"} as const;
export type Fuel=keyof typeof fuelTypes;
export const fuelUnits={gasoline:"gal",diesel:"gal",gnv:"m³",glp:"gal",electric:"kWh",other:"u"} as const;
export const vehicleKinds={car:"Automóvil",suv:"Camioneta / SUV",motorcycle:"Motocicleta",van:"Furgón",truck:"Camión",other:"Otro"} as const;
export const serviceKinds={preventive:"Preventivo",corrective:"Correctivo",predictive:"Predictivo"} as const;
export const documentKinds={soat:"SOAT",inspection:"Revisión técnica",insurance:"Seguro vehicular",permit:"Permiso / autorización",tax:"Impuesto vehicular",other:"Otro documento"} as const;
export type Vehicle={id:string;name:string;kind:keyof typeof vehicleKinds;brand:string;model:string;year:number;version:string;plate:string;vin:string;engine:string;color:string;transmission:string;fuels:Fuel[];date:string;km:number;assetId:string;loanId:string;archived:boolean};
export type Reading={id:string;vehicle:string;date:string;km:number;note:string;replacement?:{old:number;next:number}};
export type VehicleDoc={id:string;vehicle:string;kind:keyof typeof documentKinds;issuer:string;reference:string;issued:string;expires:string;note:string};
export type VehicleStore={vehicles:Vehicle[];readings:Reading[];documents:VehicleDoc[]};
export const emptyVehicles:VehicleStore={vehicles:[],readings:[],documents:[]};
export type FuelLine={fuel:Fuel;quantity:number;unitPrice:number;total:number;full:boolean};
export type FuelInput={fuel:Fuel;quantity:string;unitPrice:string;full:boolean};
export type Service={kind:keyof typeof serviceKinds;description:string;responsible:string;days:number;nextDate:string;nextKm:number|null};
export type VehicleExpense={id:string;name:string;type:"fuel"|"service"|"other";km:number;place:string;note:string;fuel?:FuelLine[];service?:Service};
export type VehicleExpenseInput={date:string;category:string;account:string;amount:string;splits?:SplitInput[];type:VehicleExpense["type"];km:number;place:string;note:string;fuel?:FuelInput[];service?:Service;items?:ItemInput[]};
const idOk=(s:unknown):s is string=>typeof s==="string"&&/^[a-z]+-[a-z0-9-]{1,90}$/.test(s);
const text=(s:unknown,max:number,required=false)=>{if(typeof s!=="string"||s.length>max||required&&!s.trim()||/[\u0000-\u001f\u007f]/.test(s))throw Error("Revisa los campos de texto.");return s.trim();};
const kmOk=(n:unknown):n is number=>typeof n==="number"&&Number.isInteger(n)&&n>=0&&n<=9999999;
function dateCheck(d:string,today:string){if(!validDate(d)||d>today)throw Error("Fecha inválida o futura.");}
function profile(raw:Vehicle):Vehicle{
 const {id,kind,year,fuels,date,km,archived}=raw;
 if(!idOk(id)||!Object.hasOwn(vehicleKinds,kind)||!Number.isInteger(year)||year<1900||year>2099||!Array.isArray(fuels)||!fuels.length||fuels.length>6||new Set(fuels).size!==fuels.length||fuels.some(f=>!Object.hasOwn(fuelTypes,f))||!validDate(date)||!kmOk(km)||typeof archived!=="boolean")throw Error("Ficha vehicular inválida.");
 const plate=text(raw.plate,16).toUpperCase(),vin=text(raw.vin,24).toUpperCase(),assetId=text(raw.assetId,100),loanId=text(raw.loanId,100);
 return {id,name:text(raw.name,60,true),kind,brand:text(raw.brand,40,true),model:text(raw.model,40,true),year,version:text(raw.version,40),plate,vin,engine:text(raw.engine,24),color:text(raw.color,24),transmission:text(raw.transmission,24),fuels:[...fuels],date,km,assetId,loanId,archived};
}
function reading(r:Reading):Reading{if(!idOk(r.id)||!idOk(r.vehicle)||!validDate(r.date)||!kmOk(r.km))throw Error("Lectura inválida.");if(r.replacement&&(!kmOk(r.replacement.old)||!kmOk(r.replacement.next)))throw Error("Sustitución inválida.");return {...r,note:text(r.note,160)};}
function docDate(d:string){return typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&d>="1900-01-01"&&d<="2099-12-31"&&Number.isFinite(Date.parse(d))&&new Date(d+"T00:00:00Z").toISOString().slice(0,10)===d;}
function document(d:VehicleDoc):VehicleDoc{if(!idOk(d.id)||!idOk(d.vehicle)||!Object.hasOwn(documentKinds,d.kind)||!docDate(d.issued)||!docDate(d.expires)||d.expires<d.issued)throw Error("Documento o vigencia inválidos.");return {id:d.id,vehicle:d.vehicle,kind:d.kind,issuer:text(d.issuer,60,true),reference:text(d.reference,60),issued:d.issued,expires:d.expires,note:text(d.note,160)};}
export function decodeVehicles(raw:string|null):VehicleStore{
 if(!raw)return emptyVehicles;const x=JSON.parse(raw) as VehicleStore;
 if(!x||!Array.isArray(x.vehicles)||!Array.isArray(x.readings)||!Array.isArray(x.documents)||x.vehicles.length>100||x.readings.length>2000||x.documents.length>1000)throw Error("Registro vehicular inválido.");
 const vehicles=x.vehicles.map(profile),readings=x.readings.map(reading),documents=x.documents.map(document);
 const ids=new Set<string>(),plates=new Set<string>(),vins=new Set<string>(),assets=new Set<string>(),loans=new Set<string>();
 for(const v of vehicles){if(ids.has(v.id)||v.plate&&plates.has(v.plate)||v.vin&&vins.has(v.vin)||v.assetId&&assets.has(v.assetId)||v.loanId&&loans.has(v.loanId))throw Error("Ficha duplicada.");ids.add(v.id);if(v.plate)plates.add(v.plate);if(v.vin)vins.add(v.vin);if(v.assetId)assets.add(v.assetId);if(v.loanId)loans.add(v.loanId);}
 for(const r of readings){const v=vehicles.find(v=>v.id===r.vehicle);if(!v||ids.has(r.id)||r.date<v.date||r.km<v.km)throw Error("Lectura huérfana.");ids.add(r.id);}
 for(const v of vehicles){let km=v.km;for(const r of readings.filter(r=>r.vehicle===v.id).sort((a,b)=>a.date.localeCompare(b.date)||a.km-b.km)){if(r.km<km)throw Error("Kilometraje inconsistente.");km=r.km;}}
 for(const v of vehicles){let offset=0;for(const r of readings.filter(r=>r.vehicle===v.id).slice().reverse()){if(r.replacement){if(r.km!==r.replacement.old+offset)throw Error("Sustitución inconsistente.");offset=r.km-r.replacement.next;}else if(!kmOk(r.km-offset))throw Error("Lectura física inconsistente.");}}
 for(const d of documents){if(!vehicles.some(v=>v.id===d.vehicle)||ids.has(d.id))throw Error("Documento huérfano.");ids.add(d.id);}
 return {vehicles,readings,documents};
}
export function saveVehicle(data:VehicleStore,raw:Vehicle,entries:Entry[],today:string){
 const v=profile(raw),old=data.vehicles.find(x=>x.id===v.id);dateCheck(v.date,today);
 if(old&&(old.date!==v.date||old.km!==v.km))throw Error("El kilometraje y la fecha inicial no se editan.");
 if(old&&vehicleEntries(entries,v.id).some(e=>e.vehicle!.fuel?.some(f=>!v.fuels.includes(f.fuel))))throw Error("Conserva los combustibles del historial.");
 if(v.assetId&&v.assetId!==old?.assetId){const a=assetState(v.assetId,entries);if(!a||a.disposal||a.terms.type!=="vehicle")throw Error("Vincula un vehículo patrimonial vigente.");}
 if(v.loanId&&v.loanId!==old?.loanId&&!loanOpenings(entries).some(e=>e.id===v.loanId&&e.loan?.direction==="received"))throw Error("Vincula una deuda recibida vigente.");
 return decodeVehicles(JSON.stringify({...data,vehicles:old?data.vehicles.map(x=>x.id===v.id?v:x):[...data.vehicles,v]}));
}
export function vehicleEntries(entries:Entry[],id:string){const reversed=new Set(entries.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));return entries.filter(e=>e.vehicle?.id===id&&e.kind!=="reversal"&&!reversed.has(e.id));}
export function latestMileage(v:Vehicle,data:VehicleStore,entries:Entry[]){
 const readings=[{date:v.date,km:v.km},...data.readings.filter(r=>r.vehicle===v.id),...vehicleEntries(entries,v.id).map(e=>({date:e.date,km:e.vehicle!.km}))];
 return readings.sort((a,b)=>b.date.localeCompare(a.date)||b.km-a.km)[0];
}
function vehicleFor(data:VehicleStore,id:string){const v=data.vehicles.find(x=>x.id===id);if(!v||v.archived)throw Error("Selecciona un vehículo activo.");return v;}
function validateMileage(v:Vehicle,data:VehicleStore,entries:Entry[],date:string,km:number,today:string){dateCheck(date,today);const last=latestMileage(v,data,entries);if(!kmOk(km)||!kmOk(km-meterOffset(v,data))||date<last.date||km<last.km)throw Error("La fecha y el kilometraje no pueden ser anteriores al último registro vigente.");}
export function addReading(data:VehicleStore,r:Reading,entries:Entry[],today:string){if(r.replacement)throw Error("Usa la operación de sustitución.");const v=vehicleFor(data,r.vehicle);validateMileage(v,data,entries,r.date,r.km,today);return decodeVehicles(JSON.stringify({...data,readings:[reading(r),...data.readings]}));}
export function meterOffset(v:Vehicle,data:VehicleStore){const r=data.readings.find(r=>r.vehicle===v.id&&r.replacement);return r?r.km-r.replacement!.next:0;}
export function physicalMileage(v:Vehicle,data:VehicleStore,entries:Entry[]){return latestMileage(v,data,entries).km-meterOffset(v,data);}
export function replaceMeter(data:VehicleStore,id:string,vehicle:string,date:string,old:number,next:number,note:string,entries:Entry[],today:string){
 const v=vehicleFor(data,vehicle),last=latestMileage(v,data,entries),offset=meterOffset(v,data);
 if(!kmOk(old)||!kmOk(next)||old<last.km-offset)throw Error("La lectura final del odómetro anterior no puede ser inferior a la última lectura física.");
 const km=old+offset;validateMileage(v,data,entries,date,km,today);
 return decodeVehicles(JSON.stringify({...data,readings:[reading({id,vehicle,date,km,note,replacement:{old,next}}),...data.readings]}));
}
export function addVehicleDoc(data:VehicleStore,d:VehicleDoc,today:string){vehicleFor(data,d.vehicle);if(!docDate(d.issued)||d.issued>today)throw Error("Fecha de emisión inválida o futura.");return decodeVehicles(JSON.stringify({...data,documents:[document(d),...data.documents]}));}
export function documentStatus(expires:string,today:string){const days=Math.round((Date.parse(expires)-Date.parse(today))/86400000);return {days,status:days<0?"Vencido":days===0?"Vence hoy":days<=30?"Próximo a vencer":"Vigente"};}
export function currentDocuments(data:VehicleStore,id:string){const map=new Map<VehicleDoc["kind"],VehicleDoc>();for(const d of data.documents.filter(x=>x.vehicle===id).sort((a,b)=>b.issued.localeCompare(a.issued)))if(!map.has(d.kind))map.set(d.kind,d);return [...map.values()];}
function normalizeFuel(f:FuelInput):FuelLine{if(!Object.hasOwn(fuelTypes,f.fuel)||typeof f.full!=="boolean")throw Error("Combustible inválido.");const i=calculateItem({name:fuelTypes[f.fuel]+" ("+fuelUnits[f.fuel]+")",quantity:f.quantity,unitPrice:f.unitPrice,type:"product"});return {fuel:f.fuel,quantity:i.quantity,unitPrice:i.unitPrice,total:i.total,full:f.full};}
export const fuelItems=(lines:FuelLine[]):ItemInput[]=>lines.map(f=>({name:fuelTypes[f.fuel]+" ("+fuelUnits[f.fuel]+")",quantity:quantityText(f.quantity),unitPrice:(f.unitPrice/100).toFixed(2),type:"product"}));
function validateService(s:Service,km:number,date:string):Service{if(!s||!Object.hasOwn(serviceKinds,s.kind)||!Number.isInteger(s.days)||s.days<0||s.days>365||s.nextDate!==""&&(!validDate(s.nextDate)||s.nextDate<date)||s.nextKm!==null&&(!kmOk(s.nextKm)||s.nextKm<km))throw Error("Datos de mantenimiento inválidos.");return {kind:s.kind,description:text(s.description,80,true),responsible:text(s.responsible,60),days:s.days,nextDate:s.nextDate,nextKm:s.nextKm};}
export function validateVehicleExpense(raw:VehicleExpense,entry:Entry):VehicleExpense{
 if(!raw||!idOk(raw.id)||!kmOk(raw.km)||!["fuel","service","other"].includes(raw.type)||entry.kind!=="expense"||entry.legs?.some(l=>l.currency!=="PEN"))throw Error("Gasto vehicular inválido.");
 const base={id:raw.id,name:text(raw.name,60,true),type:raw.type,km:raw.km,place:text(raw.place,80),note:text(raw.note,160)};
 if(raw.type==="fuel"){
  if(!Array.isArray(raw.fuel)||!raw.fuel.length||raw.fuel.length>6||raw.service!==undefined||new Set(raw.fuel.map(x=>x.fuel)).size!==raw.fuel.length)throw Error("Líneas de combustible inválidas.");
  const fuel=raw.fuel.map(f=>normalizeFuel({fuel:f.fuel,quantity:quantityText(f.quantity),unitPrice:(f.unitPrice/100).toFixed(2),full:f.full}));
  if(JSON.stringify(fuel)!==JSON.stringify(raw.fuel)||fuel.reduce((n,f)=>n+f.total,0)!==-entry.amount||JSON.stringify(fuelItems(fuel).map(calculateItem))!==JSON.stringify(entry.items))throw Error("Importes de combustible inconsistentes.");
  return {...base,fuel};
 }
 if(raw.fuel!==undefined||raw.type==="other"&&raw.service!==undefined)throw Error("Detalle incompatible.");
 return raw.type==="service"?{...base,service:validateService(raw.service!,raw.km,entry.date)}:base;
}
export function buildVehicleExpense(id:string,vehicleId:string,input:VehicleExpenseInput,data:VehicleStore,entries:Entry[],catalog:Catalog,today:string):Entry{
 const v=vehicleFor(data,vehicleId);validateMileage(v,data,entries,input.date,input.km,today);
 if(!id.startsWith("local-")||id.length>100)throw Error("Identificador inválido.");
 for(const a of input.splits??[{account:input.account,amount:input.amount}]){const account=catalog.accounts.find(c=>c.id===a.account);if(!account||currencyOf(account)!=="PEN")throw Error("Selecciona cuentas PEN.");}
 const fuel=input.type==="fuel"?input.fuel?.map(normalizeFuel):undefined;
 if(fuel?.some(f=>!v.fuels.includes(f.fuel)))throw Error("Combustible no configurado en la ficha.");
 const total=fuel?fuel.reduce((n,f)=>n+f.total,0):parseCents(input.amount);
 const entry=buildEntry({date:input.date,label:(input.type==="fuel"?"Abastecimiento":input.type==="service"?"Mantenimiento":"Gasto vehicular")+": "+v.name,category:input.category,account:input.account,amount:(total/100).toFixed(2),type:"expense",splits:input.splits,items:fuel?fuelItems(fuel):input.items},id,catalog);
 const meta:VehicleExpense={id:v.id,name:v.name,type:input.type,km:input.km,place:input.place,note:input.note,...(fuel?{fuel}:{}),...(input.type==="service"?{service:input.service}: {})};
 return {...entry,vehicle:validateVehicleExpense(meta,entry)};
}
export function vehicleSummary(v:Vehicle,data:VehicleStore,entries:Entry[],period:string){
 const rows=vehicleEntries(entries,v.id),month=rows.filter(e=>e.date.startsWith(period)),cost=month.reduce((n,e)=>n-e.amount,0),fuelCost=month.filter(e=>e.vehicle!.type==="fuel").reduce((n,e)=>n-e.amount,0),km=latestMileage(v,data,entries).km;
 const readings=[{date:v.date,km:v.km},...data.readings.filter(r=>r.vehicle===v.id),...rows.map(e=>({date:e.date,km:e.vehicle!.km}))],before=readings.filter(r=>r.date<period+"-01"),during=readings.filter(r=>r.date.startsWith(period));
 const distance=during.length?Math.max(...during.map(r=>r.km))-(before.length?Math.max(...before.map(r=>r.km)):Math.min(...during.map(r=>r.km))):0;
 const fuels=v.fuels.map(fuel=>{const lines=month.flatMap(e=>e.vehicle!.fuel??[]).filter(f=>f.fuel===fuel);return {fuel,quantity:lines.reduce((n,f)=>n+f.quantity,0),cost:lines.reduce((n,f)=>n+f.total,0)};});
 // Full-to-full estimate only for single-fuel vehicles; excludes the starting fill.
 let efficiency:number|null=null;
 if(v.fuels.length===1){const fills=rows.filter(e=>e.vehicle!.fuel?.length===1&&e.vehicle!.fuel[0].fuel===v.fuels[0]).slice().reverse().sort((a,b)=>a.date.localeCompare(b.date)||a.vehicle!.km-b.vehicle!.km);const full=fills.map((e,i)=>e.vehicle!.fuel![0].full?i:-1).filter(i=>i>=0);if(full.length>=2){const a=full.at(-2)!,b=full.at(-1)!,dist=fills[b].vehicle!.km-fills[a].vehicle!.km,q=fills.slice(a+1,b+1).reduce((n,e)=>n+e.vehicle!.fuel![0].quantity,0);if(dist>0&&q>0)efficiency=dist/(q/1000);}}
 return {rows,month,cost,fuelCost,km,distance,costPerKm:distance>0?cost/distance:null,fuels,efficiency};
}
