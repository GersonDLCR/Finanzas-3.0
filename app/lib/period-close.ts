// Local accounting cutoff: no server authorization or tamper-proof audit is implied.
import {validDate,currencyOf,type Catalog} from "./catalog.ts";
import {isBalanced,type Entry} from "./ledger.ts";
import {movements} from "./demo.ts";
export const closeSuffix=":period-close:v1";
export type CloseRecord={through:string;at:string;reason:string;count:number};
export type PeriodClose={history:CloseRecord[];snapshot:string};
export const emptyClose:PeriodClose={history:[],snapshot:""};
export const cutoff=(state:PeriodClose)=>state.history.at(-1)?.through??"";
export function monthLastDay(month:string){
 if(!validDate(month+"-01"))throw Error("Selecciona un mes válido.");
 const [y,m]=month.split("-").map(Number);return new Date(Date.UTC(y,m,0)).toISOString().slice(0,10);
}
export function assertOpenDate(state:PeriodClose,date:string){
 if(date<=cutoff(state))throw Error("Periodo cerrado hasta "+cutoff(state)+". Registra el ajuste en un periodo abierto.");
}
export function decodePeriodClose(raw:string|null):PeriodClose{
 if(raw===null)return emptyClose;
 const x=JSON.parse(raw) as PeriodClose;
 if(!x||!Array.isArray(x.history)||!x.history.length||x.history.length>880||typeof x.snapshot!=="string"||!x.snapshot)throw Error("Registro de cierre inválido.");
 let previous="",previousCount=0;
 for(const h of x.history){
  if(!h||typeof h.through!=="string"||h.through!==monthLastDay(h.through.slice(0,7))||h.through<=previous||typeof h.at!=="string"||!Number.isFinite(Date.parse(h.at))||typeof h.reason!=="string"||h.reason.trim()!==h.reason||h.reason.length<3||h.reason.length>160||!Number.isInteger(h.count)||h.count<previousCount)throw Error("Historial de cierre inválido.");
  previous=h.through;previousCount=h.count;
 }
 return x;
}
function snapshotThrough(through:string,entries:readonly Entry[],catalog:Catalog,seeded:boolean){
 const rows=entries.filter(e=>e.date<=through).sort((a,b)=>a.id.localeCompare(b.id));
 if(rows.some(e=>!isBalanced(e)))throw Error("Asiento desequilibrado.");
 const openings=catalog.accounts.filter(a=>a.openingDate<=through).sort((a,b)=>a.id.localeCompare(b.id)).map(a=>[a.id,a.openingDate,a.opening,currencyOf(a),a.openingRate??0]);
 const seed=seeded?movements.filter(e=>e.date<=through):[];
 return {snapshot:JSON.stringify({rows,openings,seed}),count:rows.length+seed.length+openings.filter(a=>Number(a[2])>0).length};
}
export function verifyClosed(state:PeriodClose,entries:readonly Entry[],catalog:Catalog,seeded:boolean){
 if(!cutoff(state))return;
 const current=snapshotThrough(cutoff(state),entries,catalog,seeded);
 if(current.snapshot!==state.snapshot||current.count!==state.history.at(-1)?.count)throw Error("El diario o las aperturas del periodo cerrado no coinciden con el cierre registrado.");
}
export function closeThrough(state:PeriodClose,month:string,reason:string,entries:readonly Entry[],catalog:Catalog,seeded:boolean,today:string,at:string):PeriodClose{
 verifyClosed(state,entries,catalog,seeded);
 const through=monthLastDay(month),note=reason.trim();
 if(through>=today||through<=cutoff(state))throw Error("Solo se pueden cerrar meses finalizados posteriores al último cierre.");
 if(note.length<3||note.length>160||!Number.isFinite(Date.parse(at)))throw Error("Indica un motivo de 3 a 160 caracteres.");
 const {snapshot,count}=snapshotThrough(through,entries,catalog,seeded);
 return {history:[...state.history,{through,at,reason:note,count}],snapshot};
}
