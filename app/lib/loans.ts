// E05-A: contractual projections in PEN, actual disbursements and receipts/payments.
// Interest, fees and insurance are recognized when paid, not accrued in advance.
import type {Entry,Posting} from "./ledger.ts";
import {currencyOf,validDate,parseCents,type Catalog} from "./catalog.ts";
import {maxMinor} from "./currency.ts";
export type Direction="received"|"granted";
export type Frequency="daily"|"weekly"|"monthly"|"annual";
export type Method="effective"|"simple";
export type Contract={direction:Direction;party:string;principal:number;annualRate:number;method:Method;frequency:Frequency;count:number;fee:number;insurance:number;guarantee?:string};
export type Components={capital:number;interest:number;fee:number;insurance:number};
export type LoanMeta={id:string;name:string;direction:Direction;action:"open";contract:Contract}|{id:string;name:string;direction:Direction;action:"settle";allocation:Components;reference?:string};
export const frequencyLabels:Record<Frequency,string>={daily:"Diaria",weekly:"Semanal",monthly:"Mensual",annual:"Anual"};
const times:Record<Frequency,number>={daily:365,weekly:52,monthly:12,annual:1};
const fields=["insurance","fee","interest","capital"] as const;
const zero=():Components=>({capital:0,interest:0,fee:0,insurance:0});
export const total=(c:Components)=>fields.reduce((n,k)=>n+c[k],0);
const safe=(s:string,max:number)=>{if(typeof s!=="string"||!s.trim()||s.trim().length>max||/[\x00-\x1f\x7f]/.test(s))throw Error("Texto inválido.");return s.trim();};
const minor=(n:number,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=maxMinor;
const validateId=(id:string)=>{if(typeof id!=="string"||!id.startsWith("local-loan-")||id.length>100)throw Error("Identificador de préstamo inválido.");};
export function validateContract(c:Contract):Contract{
 if(!c||!["received","granted"].includes(c.direction)||!Object.hasOwn(times,c.frequency)||!["simple","effective"].includes(c.method)||!minor(c.principal,1)||!Number.isFinite(c.annualRate)||c.annualRate<0||c.annualRate>500||!Number.isInteger(c.count)||c.count<1||c.count>120||c.count>c.principal||!minor(c.fee)||!minor(c.insurance)||c.direction==="granted"&&c.insurance!==0)throw Error("Datos de préstamo inválidos (tasa 0–500%, hasta 120 cuotas).");
 return {direction:c.direction,party:safe(c.party,64),principal:c.principal,annualRate:c.annualRate,method:c.method,frequency:c.frequency,count:c.count,fee:c.fee,insurance:c.insurance,...(c.guarantee?{guarantee:safe(c.guarantee,160)}:{})};
}
export function dueDate(date:string,f:Frequency,i:number){
 const d=new Date(date+"T00:00:00Z");
 if(f==="daily"||f==="weekly")d.setUTCDate(d.getUTCDate()+i*(f==="daily"?1:7));
 else{const day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+i*(f==="annual"?12:1));const max=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,max));}
 return d.toISOString().slice(0,10);
}
export function project(date:string,raw:Contract){
 const c=validateContract(raw);if(!validDate(date))throw Error("Fecha inválida.");
 const rate=c.method==="effective"?Math.expm1(Math.log1p(c.annualRate/100)/times[c.frequency]):c.annualRate/100/times[c.frequency];
 let balance=c.principal;
 const rows=Array.from({length:c.count},(_,i)=>{const capital=Math.floor(c.principal/c.count)+(i<c.principal%c.count?1:0),interest=Math.round((c.method==="simple"?c.principal:balance)*rate),due=dueDate(date,c.frequency,i+1);balance-=capital;return {number:i+1,due,capital,interest,fee:c.fee,insurance:c.insurance,balance};});
 if(!validDate(rows.at(-1)!.due)||rows.reduce((n,r)=>n+total(r),0)>maxMinor)throw Error("Cronograma excede el horizonte o el importe admitido.");
 return rows;
}
export function activeLoanEntries(entries:readonly Entry[],asOf="2099-12-31"){const dated=entries.filter(e=>e.loan&&e.date<=asOf),reversed=new Set(dated.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));return dated.filter(e=>e.kind!=="reversal"&&!reversed.has(e.id));}
export const loanOpenings=(entries:readonly Entry[],asOf?:string)=>activeLoanEntries(entries,asOf).filter(e=>e.loan?.action==="open");
export function loanSchedule(open:Entry,entries:readonly Entry[],asOf="2099-12-31"){
 if(open.loan?.action!=="open")throw Error("Contrato no encontrado.");
 const payments=activeLoanEntries(entries,asOf).filter(e=>e.loan?.id===open.id&&e.loan.action==="settle");
 const paid=payments.reduce((s,e)=>{const m=e.loan;if(m?.action==="settle")for(const k of fields)s[k]+=m.allocation[k];return s;},zero());
 return project(open.date,open.loan.contract).map(r=>{const remaining=zero();for(const k of fields){const used=Math.min(r[k],paid[k]);remaining[k]=r[k]-used;paid[k]-=used;}return {...r,remaining,pending:total(remaining)};});
}
export function loanBalances(entries:readonly Entry[],asOf="2099-12-31"){
 return loanOpenings(entries,asOf).reduce((s,e)=>{const rows=loanSchedule(e,entries,asOf),capital=rows.reduce((n,r)=>n+r.remaining.capital,0);if(e.loan!.direction==="received")s.received+=capital;else s.granted+=capital;return s;},{received:0,granted:0});
}
function accountCheck(catalog:Catalog,account:string,date:string,history:boolean){const a=catalog.accounts.find(a=>a.id===account);if(!a||currencyOf(a)!=="PEN"||!history&&a.archived||a.openingDate>date)throw Error("Selecciona una cuenta PEN activa que ya existía en esa fecha.");}
const p=(account:string,debit:number,credit:number):Posting=>({account,debit,credit});
const loanAccount=(id:string,d:Direction)=>(d==="received"?"Pasivo:Préstamo:":"Activo:Préstamo:")+id;
export function buildLoanOpening(id:string,date:string,label:string,account:string,raw:Contract,catalog:Catalog,today:string,history=false):Entry{
 validateId(id);label=safe(label,72);const contract=validateContract(raw);project(date,contract);
 if(date>today)throw Error("La fecha de desembolso no puede ser futura.");accountCheck(catalog,account,date,history);
 const direction=contract.direction,amount=contract.principal,received=direction==="received",debt=loanAccount(id,direction);
 return {id,date,label,account,category:received?"Desembolso recibido":"Préstamo otorgado",amount:received?amount:-amount,kind:"transfer",loan:{id,name:label,direction,action:"open",contract},postings:received?[p("Activo:"+account,amount,0),p(debt,0,amount)]:[p(debt,amount,0),p("Activo:"+account,0,amount)]};
}
export function latestLoanOperation(id:string,entries:readonly Entry[]){return activeLoanEntries(entries).filter(e=>e.loan?.id===id).sort((a,b)=>b.date.localeCompare(a.date))[0];}
export function buildLoanPayment(id:string,open:Entry,date:string,account:string,value:string,reference:string,entries:readonly Entry[],catalog:Catalog,today:string,history=false):Entry{
 validateId(id);const m=open.loan;
 if(m?.action!=="open"||!loanOpenings(entries).some(e=>e.id===open.id)||id===open.id||!validDate(date)||date<open.date||date>today||entries.some(e=>e.loan?.id===open.id&&e.date>date))throw Error("Contrato o fecha inválidos. No registres pagos antes de la última operación ni en el futuro.");
 accountCheck(catalog,account,date,history);const amount=parseCents(value),allocation=zero();
 let left=amount;for(const row of loanSchedule(open,entries)){for(const k of fields){const n=Math.min(left,row.remaining[k]);allocation[k]+=n;left-=n;}}if(left)throw Error("El importe supera el saldo total pendiente.");
 const received=m.direction==="received",debt=loanAccount(m.id,m.direction),postings:Posting[]=[p("Activo:"+account,received?0:amount,received?amount:0)];
 if(allocation.capital)postings.push(p(debt,received?allocation.capital:0,received?0:allocation.capital));
 for(const [k,name] of [["interest","Intereses de préstamo"],["fee","Comisiones de préstamo"],["insurance","Seguro de préstamo"]] as const){const n=allocation[k];if(n)postings.push(p((received?"Gasto:":"Ingreso:")+name,received?n:0,received?0:n));}
 return {id,date,label:(received?"Pago: ":"Cobro: ")+m.name,account,category:received?"Pago de deuda":"Cobro de préstamo",amount:received?-amount:amount,kind:"transfer",loan:{id:m.id,name:m.name,direction:m.direction,action:"settle",allocation,...(reference?{reference:safe(reference,80)}:{})},postings};
}
export function reverseLoanEntry(original:Entry,id:string,entries:Entry[]):Entry{
 validateId(id);if(!original.loan||original.kind==="reversal"||id===original.id||latestLoanOperation(original.loan.id,entries)?.id!==original.id)throw Error("Solo se puede revertir la última operación vigente del préstamo.");
 return {...original,id,kind:"reversal",label:"Reversión: "+original.label.slice(0,89),amount:-original.amount,reversalOf:original.id,postings:original.postings.map(x=>p(x.account,x.credit,x.debit))};
}
// Recover sequentially from the immutable event log, never trust persisted postings.
export function rebuildLoanEvent(x:Partial<Entry>,entries:Entry[],catalog:Catalog):Entry{
 if(!x.loan||typeof x.id!=="string"||typeof x.date!=="string"||typeof x.account!=="string"||typeof x.label!=="string")throw Error("Operación de préstamo inválida.");
 let result:Entry;
 if(x.kind==="reversal"){const original=entries.find(e=>e.id===x.reversalOf);if(!original)throw Error("Original ausente.");result=reverseLoanEntry(original,x.id,entries);}
 else if(x.loan.action==="open")result=buildLoanOpening(x.id,x.date,x.label,x.account,x.loan.contract,catalog,x.date,true);
 else if(x.loan.action==="settle"){const open=entries.find(e=>e.id===x.loan!.id);if(!open||typeof x.amount!=="number")throw Error("Contrato ausente.");result=buildLoanPayment(x.id,open,x.date,x.account,(Math.abs(x.amount)/100).toFixed(2),x.loan.reference??"",entries,catalog,x.date,true);}
 else throw Error("Operación inválida.");
 if(JSON.stringify(x.loan)!==JSON.stringify(result.loan)||x.kind!==result.kind||x.amount!==result.amount||x.category!==result.category||x.label!==result.label||x.date!==result.date||x.account!==result.account||x.reversalOf!==result.reversalOf||x.legs!==undefined||x.items!==undefined||x.destination!==undefined||x.card!==undefined)throw Error("Historial inconsistente.");
 return result;
}
