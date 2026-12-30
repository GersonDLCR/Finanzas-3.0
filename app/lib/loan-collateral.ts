// Local auxiliary registry: an asset link is not an accounting acquisition,
// valuation of collateral, or proof of an enforceable security interest.
import type {Entry} from "./ledger.ts";
import {validDate} from "./catalog.ts";
import {assetState} from "./assets.ts";
import {loanOpenings,loanSchedule} from "./loans.ts";
export const collateralSuffix=":loan-collateral:v1";
export type Guarantee={id:string;loan:string;date:string;kind:"asset"|"person";asset?:string;alias?:string;reference:string;release?:{date:string;reference:string}};
const idPattern=/^guarantee-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const text=(v:unknown,max:number)=>{if(typeof v!=="string"||!v.trim()||v.trim().length>max||/[\x00-\x1f\x7f]/.test(v))throw Error("Indica un alias o referencia válidos.");return v.trim();};
function canonical(raw:Guarantee):Guarantee{
 if(!raw||!idPattern.test(raw.id)||typeof raw.loan!=="string"||!raw.loan.startsWith("local-loan-")||raw.loan.length>100||!validDate(raw.date)||!["asset","person"].includes(raw.kind))throw Error("Garantía inválida.");
 if(raw.kind==="asset"&&(typeof raw.asset!=="string"||!raw.asset.startsWith("local-")||raw.asset.length>100||raw.alias!==undefined)||raw.kind==="person"&&raw.asset!==undefined)throw Error("Tipo de garantía incoherente.");
 const release=raw.release;
 if(release!==undefined&&(!release||!validDate(release.date)||release.date<raw.date))throw Error("Fecha de liberación inválida.");
 return {id:raw.id,loan:raw.loan,date:raw.date,kind:raw.kind,...(raw.kind==="asset"?{asset:raw.asset}:{alias:text(raw.alias,64)}),reference:text(raw.reference,80),...(release?{release:{date:release.date,reference:text(release.reference,80)}}:{})};
}
export function decodeGuarantees(raw:string|null):Guarantee[]{
 if(raw===null)return [];
 const value=JSON.parse(raw);
 if(!Array.isArray(value)||value.length>500)throw Error("Expedientes de garantías inválidos.");
 const rows=value.map(canonical);
 if(new Set(rows.map(g=>g.id)).size!==rows.length)throw Error("Identificadores de garantías duplicados.");
 return rows;
}
export function assertGuaranteeHistory(rows:readonly Guarantee[],entries:Entry[]){
 const loans=loanOpenings(entries);
 for(const g of rows){
  const loan=loans.find(e=>e.id===g.loan);
  if(!loan||loan.date>g.date)throw Error("La garantía conserva un vínculo a un contrato histórico; no se puede revertir su alta.");
  if(g.kind==="asset"){
   const asset=assetState(g.asset!,entries);
   if(loan.loan?.direction!=="received"||!asset||asset.open.date>g.date)throw Error("Garantía sin bien patrimonial histórico válido; no se puede revertir su alta.");
   if(asset.disposal&&asset.disposal.date<g.date||asset.events.some(e=>["sell","writeoff"].includes(e.asset!.action)&&e.date>=g.date&&(!g.release||e.date<g.release.date)))throw Error("No se puede vender o dar de baja un bien con garantía sin liberación registrada en esa fecha.");
  }
 }
 for(let i=0;i<rows.length;i++)for(let j=i+1;j<rows.length;j++){
  const a=rows[i],b=rows[j];if(a.kind!=="asset"||b.kind!=="asset"||a.asset!==b.asset)continue;
  if((!a.release||a.release.date>b.date)&&(!b.release||b.release.date>a.date))throw Error("Una garantía patrimonial se superpone con otra del mismo bien.");
 }
}
export function addGuarantee(rows:Guarantee[],raw:Guarantee,entries:Entry[],today:string){
 const g=canonical(raw);if(g.release||g.date>today||rows.length>=500||rows.some(v=>v.id===g.id))throw Error("Garantía duplicada o fecha futura.");
 const loan=loanOpenings(entries).find(e=>e.id===g.loan);
 if(!loan||loan.date>g.date||!loanSchedule(loan,entries).some(r=>r.pending>0))throw Error("Selecciona un contrato vigente con saldo pendiente.");
 if(g.kind==="asset"){
  const asset=assetState(g.asset!,entries);
  if(!asset||asset.disposal||asset.open.date>g.date||rows.some(v=>v.asset===g.asset&&!v.release))throw Error("Bien inexistente, dado de baja o ya vinculado a una garantía vigente.");
 }else if(rows.some(v=>v.loan===g.loan&&v.kind==="person"&&!v.release&&v.alias?.toLocaleLowerCase("es")===g.alias?.toLocaleLowerCase("es")))throw Error("Ya existe un garante vigente con ese alias.");
 const next=[g,...rows];assertGuaranteeHistory(next,entries);return next;
}
export function releaseGuarantee(rows:Guarantee[],id:string,date:string,reference:string,entries:Entry[],today:string){
 const old=rows.find(g=>g.id===id);
 if(!old||old.release||date>today)throw Error("Garantía no vigente o liberación futura.");
 const g=canonical({...old,release:{date,reference}}),next=rows.map(v=>v.id===id?g:v);
 assertGuaranteeHistory(next,entries);return next;
}
