// E05-B: native-currency contracts, historical PEN valuation and versioned prepayments.
// Interest, fees and insurance are recognized when paid, not accrued in advance.
import type {Entry,Posting} from "./ledger.ts";
import {currencyOf,validDate,parseCents,parseOpening,type Catalog} from "./catalog.ts";
import {maxMinor,currencies,validRate,toPen,rateScale,nativeMoney,type Currency} from "./currency.ts";
export type Direction="received"|"granted";
export type Frequency="daily"|"weekly"|"fortnightly"|"monthly"|"annual"|"custom";
export type Method="effective"|"simple";
export type Contract={direction:Direction;party:string;principal:number;annualRate:number;method:Method;frequency:Frequency;count:number;fee:number;insurance:number;guarantee?:string;currency?:Currency;rate?:number;customSchedule?:PactInstallment[]};
export type Components={capital:number;interest:number;fee:number;insurance:number};
export type PactInstallment=Components&{due:string};
export type PrepayMode="reduce-installment"|"reduce-term";
export type PaymentTrace={recordedAt:string;occurredAt?:string};
export type LoanPaymentOptions={agreement?:true;trace?:PaymentTrace;allocation?:Components;moraReference?:true;prepayMode?:PrepayMode;advanceCount?:number};
export type LoanMeta={id:string;name:string;direction:Direction;action:"open";contract:Contract}|{id:string;name:string;direction:Direction;action:"settle";allocation:Components;reference?:string;currency?:Currency;variant?:"prepay"|"mora"|"refinance";allocationMode?:"explicit"|"advance";advanceCount?:number;prepayMode?:PrepayMode;moraReference?:true;agreement?:true;trace?:PaymentTrace;mora?:number;additional?:number;revision?:{principal:number;count:number;terms?:RefinanceTerms}};
export type RefinanceTerms=Pick<Contract,"annualRate"|"method"|"frequency"|"fee"|"insurance"|"customSchedule">;
export const frequencyLabels:Record<Frequency,string>={daily:"Diaria",weekly:"Semanal",fortnightly:"Cada 15 días",monthly:"Mensual",annual:"Anual",custom:"Cronograma pactado"};
export const loanNativeAmount=(m:LoanMeta)=>m.action==="open"?m.contract.principal:m.variant==="mora"?m.mora!:m.variant==="refinance"?m.additional!:total(m.allocation);
export const loanCurrency=(m:LoanMeta):Currency=>m.action==="open"?m.contract.currency??"PEN":m.currency??"PEN";
const times:Record<Exclude<Frequency,"custom">,number>={daily:365,weekly:52,fortnightly:24,monthly:12,annual:1};
const fields=["insurance","fee","interest","capital"] as const;
const zero=():Components=>({capital:0,interest:0,fee:0,insurance:0});
export const total=(c:Components)=>fields.reduce((n,k)=>n+c[k],0);
const safe=(s:string,max:number)=>{if(typeof s!=="string"||!s.trim()||s.trim().length>max||/[\x00-\x1f\x7f]/.test(s))throw Error("Texto inválido.");return s.trim();};
const minor=(n:number,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=maxMinor;
const validateId=(id:string)=>{if(typeof id!=="string"||!id.startsWith("local-loan-")||id.length>100)throw Error("Identificador de préstamo inválido.");};
export function validateContract(c:Contract):Contract{
 if(!c||!["received","granted"].includes(c.direction)||!Object.hasOwn(frequencyLabels,c.frequency)||!["simple","effective"].includes(c.method)||!minor(c.principal,1)||!Number.isFinite(c.annualRate)||c.annualRate<0||c.annualRate>500||!Number.isInteger(c.count)||c.count<1||c.count>120||c.count>c.principal||!minor(c.fee)||!minor(c.insurance)||c.direction==="granted"&&c.insurance!==0)throw Error("Datos de préstamo inválidos (tasa 0–500%, hasta 120 cuotas).");
 if(!currencies.includes(c.currency??"PEN")||(c.currency??"PEN")!=="PEN"&&!validRate(c.rate))throw Error("Moneda o tipo de cambio inválido.");
 if((c.currency??"PEN")!=="PEN")toPen(c.principal,c.rate!);
 let customSchedule:PactInstallment[]|undefined;
 if(c.frequency==="custom"){
  if(c.annualRate!==0||c.method!=="simple"||c.fee!==0||c.insurance!==0||!Array.isArray(c.customSchedule)||c.customSchedule.length!==c.count)throw Error("El cronograma pactado contiene sus propios importes, no cargos o tasas automáticas.");
  customSchedule=c.customSchedule.map((r,i,all)=>{
   if(!r||!validDate(r.due)||i>0&&r.due<=all[i-1].due||fields.some(k=>!minor(r[k]))||total(r)<=0||c.direction==="granted"&&r.insurance!==0)throw Error("Cuotas pactadas inválidas: fechas estrictamente crecientes e importes no negativos.");
   return {due:r.due,capital:r.capital,interest:r.interest,fee:r.fee,insurance:r.insurance};
  });
  if(customSchedule.reduce((n,r)=>n+r.capital,0)!==c.principal||customSchedule.reduce((n,r)=>n+total(r),0)>maxMinor)throw Error("La suma del capital pactado debe coincidir con el desembolso y el total debe estar dentro del límite.");
 }else if(c.customSchedule!==undefined)throw Error("El cronograma explícito requiere frecuencia pactada.");

 return {direction:c.direction,party:safe(c.party,64),principal:c.principal,annualRate:c.annualRate,method:c.method,frequency:c.frequency,count:c.count,fee:c.fee,insurance:c.insurance,...(c.guarantee?{guarantee:safe(c.guarantee,160)}:{}),...((c.currency??"PEN")!=="PEN"?{currency:c.currency,rate:c.rate}:{}),...(customSchedule?{customSchedule}:{})};
}
export function dueDate(date:string,f:Frequency,i:number){
 const d=new Date(date+"T00:00:00Z");
 if(f==="custom")throw Error("Los vencimientos pactados son fechas explícitas.");
 if(f==="daily"||f==="weekly"||f==="fortnightly")d.setUTCDate(d.getUTCDate()+i*(f==="daily"?1:f==="weekly"?7:15));
 else{const day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+i*(f==="annual"?12:1));const max=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,max));}
 return d.toISOString().slice(0,10);
}
export function project(date:string,raw:Contract){
 const c=validateContract(raw);if(!validDate(date))throw Error("Fecha inválida.");
 if(c.frequency==="custom"){let balance=c.principal;if(c.customSchedule![0].due<=date)throw Error("El primer vencimiento pactado debe ser posterior al desembolso.");return c.customSchedule!.map((r,i)=>{balance-=r.capital;return {...r,number:i+1,balance};});}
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
 const events=activeLoanEntries(entries,asOf).filter(e=>e.loan?.id===open.id&&e.loan.action==="settle");
 const revisionIndex=events.findIndex(e=>e.loan?.action==="settle"&&(e.loan.variant==="prepay"||e.loan.variant==="refinance"));
 const rev=revisionIndex>=0?events[revisionIndex]:undefined,revision=rev?.loan?.action==="settle"?rev.loan.revision:undefined;
 if(revision&&revision.principal===0)return [];
 const base=revision?revisionContract(open.loan.contract,revision):open.loan.contract;
 const payments=revision?events.slice(0,revisionIndex):events;
 const paid=payments.reduce((s,e)=>{const m=e.loan;if(m?.action==="settle"&&!m.variant)for(const k of fields)s[k]+=m.allocation[k];return s;},zero());
 return project(rev?.date??open.date,base).map(r=>{const remaining=zero();for(const k of fields){const used=Math.min(r[k],paid[k]);remaining[k]=r[k]-used;paid[k]-=used;}return {...r,remaining,pending:total(remaining)};});
}
// Preview and posting use the same arithmetic. Only untouched future installments
// can be replaced or prepaid; original dates and postings remain in the event log.
function futureUnpaid(open:Entry,entries:readonly Entry[],date:string){
 if(open.loan?.action!=="open"||!validDate(date)||date<open.date||!loanOpenings(entries).some(e=>e.id===open.id)||entries.some(e=>e.loan?.id===open.id&&e.date>date))throw Error("Contrato o fecha de operación inválidos.");
 const rows=loanSchedule(open,entries).filter(r=>r.pending>0);
 if(!rows.length||rows.some(r=>r.due<=date||r.pending!==total(r)))throw Error("Se requieren cuotas futuras completas, sin vencidas, exigibles hoy ni parcialmente pagadas.");
 return rows;
}
export function revisionContract(base:Contract,revision:{principal:number;count:number;terms?:RefinanceTerms}):Contract{
 return {...base,principal:revision.principal,count:revision.count,...(revision.terms?{...revision.terms,customSchedule:revision.terms.customSchedule}: {})};
}
function currentTerms(open:Entry,entries:readonly Entry[]):RefinanceTerms|undefined{
 const recent=activeLoanEntries(entries).find(e=>e.loan?.id===open.id&&e.loan.action==="settle"&&e.loan.revision?.terms);
 return recent?.loan?.action==="settle"?recent.loan.revision?.terms:undefined;
}
export function quoteRevision(open:Entry,entries:readonly Entry[],date:string,variant:"prepay"|"refinance",amount:number,newTerms?:RefinanceTerms&{count:number}){
 const rows=futureUnpaid(open,entries,date),m=open.loan!;
 if(m.action!=="open"||!minor(amount,variant==="prepay"?1:0))throw Error("Importe de revisión inválido.");
 const capital=rows.reduce((n,r)=>n+r.remaining.capital,0),principal=capital+(variant==="prepay"?-amount:amount);
 if(!capital||!minor(principal)||principal===0&&variant!=="prepay")throw Error("Capital nuevo no válido.");
 if(principal===0){if(newTerms)throw Error("La liquidación total no contiene cuotas nuevas.");return {capital,principal,oldTotal:rows.reduce((n,r)=>n+r.pending,0),revision:{principal:0,count:0},plan:[],futureTotal:0};}
 if(!newTerms)throw Error("Indica todas las nuevas condiciones pactadas.");
 const {count,annualRate,method,frequency,fee,insurance,customSchedule}=newTerms;
 const next=validateContract({...m.contract,principal,count,annualRate,method,frequency,fee,insurance,customSchedule});
 const terms:RefinanceTerms={annualRate:next.annualRate,method:next.method,frequency:next.frequency,fee:next.fee,insurance:next.insurance,...(next.customSchedule?{customSchedule:next.customSchedule}:{})};
 const plan=project(date,next);
 return {capital,principal,oldTotal:rows.reduce((n,r)=>n+r.pending,0),revision:{principal,count,terms},plan,futureTotal:plan.reduce((n,r)=>n+total(r),0)};
}
function canonicalTrace(trace:PaymentTrace|undefined,date:string){
 if(trace===undefined)return undefined;
 if(!trace||typeof trace.recordedAt!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(trace.recordedAt)||!Number.isFinite(Date.parse(trace.recordedAt))||new Date(trace.recordedAt).toISOString()!==trace.recordedAt||Date.parse(trace.recordedAt)<Date.parse(date+"T00:00:00-05:00"))throw Error("Fecha de registro inválida.");
 if(trace.occurredAt!==undefined&&(typeof trace.occurredAt!=="string"||!/^([01]\d|2[0-3]):[0-5]\d$/.test(trace.occurredAt)||Date.parse(date+"T"+trace.occurredAt+":00-05:00")>Date.parse(trace.recordedAt)))throw Error("Hora real declarada inválida o posterior al registro.");
 return {recordedAt:trace.recordedAt,...(trace.occurredAt!==undefined?{occurredAt:trace.occurredAt}:{})};
}
export function comparePrepayment(open:Entry,entries:readonly Entry[],date:string,amount:number){
 const rows=futureUnpaid(open,entries,date),m=open.loan!;
 if(m.action!=="open"||(currentTerms(open,entries)?.frequency??m.contract.frequency)==="custom")throw Error("La amortización de un cronograma pactado requiere una nueva versión explícita.");
 const contract=m.contract,capital=rows.reduce((n,r)=>n+r.remaining.capital,0);
 if(!minor(amount,1)||amount>capital)throw Error("El importe no puede exceder el capital pendiente.");
 const principal=capital-amount,terms=currentTerms(open,entries);
 const oldTotal=rows.reduce((n,r)=>n+r.pending,0);
 function make(mode:PrepayMode){
  const count=principal===0?0:mode==="reduce-term"?Number((BigInt(principal)*BigInt(rows.length)+BigInt(capital)-BigInt(1))/BigInt(capital)):Math.min(principal,rows.length);
  const revision={principal,count:Math.min(principal,count),...(terms?{terms}:{})};
  const plan=principal?project(date,revisionContract(contract,revision)):[];
  const futureTotal=plan.reduce((n,r)=>n+total(r),0);
  return {revision,first:plan.length?total(plan[0]):0,last:plan.at(-1)?.due??null,futureTotal,totalWithPrepayment:amount+futureTotal};
 }
 return {capital,principal,original:{count:rows.length,first:rows[0].pending,last:rows.at(-1)!.due,total:oldTotal},reduceInstallment:make("reduce-installment"),reduceTerm:make("reduce-term")};
}
export function quoteAdvance(open:Entry,entries:readonly Entry[],date:string,count:number){
 const rows=futureUnpaid(open,entries,date);
 if(!Number.isInteger(count)||count<1||count>rows.length)throw Error("El número de cuotas por adelantar no es válido.");
 const selected=rows.slice(0,count),allocation=zero();
 for(const row of selected)for(const k of fields)allocation[k]+=row.remaining[k];
 return {count,allocation,amount:total(allocation),first:selected[0].due,last:selected.at(-1)!.due,remainingCount:rows.length-count};
}
export function loanBalances(entries:readonly Entry[],asOf="2099-12-31"){
 return loanOpenings(entries,asOf).filter(e=>loanCurrency(e.loan!)==="PEN").reduce((s,e)=>{const rows=loanSchedule(e,entries,asOf),capital=rows.reduce((n,r)=>n+r.remaining.capital,0);if(e.loan!.direction==="received")s.received+=capital;else s.granted+=capital;return s;},{received:0,granted:0});
}
export function loanBalancesByCurrency(entries:readonly Entry[],asOf="2099-12-31"){return currencies.map(currency=>({currency,...loanOpenings(entries,asOf).filter(e=>loanCurrency(e.loan!)===currency).reduce((s,e)=>{const capital=loanSchedule(e,entries,asOf).reduce((n,r)=>n+r.remaining.capital,0);s[e.loan!.direction]+=capital;return s;},{received:0,granted:0})}));}
export function estimatedTcea(date:string,c:Contract){
 const rows=project(date,c);
 if(c.frequency==="custom"){
  const npv=(logRate:number)=>rows.reduce((n,x)=>n+total(x)*Math.exp(-logRate*(Date.parse(x.due)-Date.parse(date))/86400000/365),-c.principal);
  if(npv(0)<=0)return 0;
  let lo=0,hi=1;while(npv(hi)>0&&hi<700)hi=Math.min(700,hi*2);
  if(npv(hi)>0)return Infinity;
  for(let i=0;i<90;i++){const mid=(lo+hi)/2;if(npv(mid)>0)lo=mid;else hi=mid;}
  return Math.expm1((lo+hi)/2)*100;
 }
 const npv=(r:number)=>rows.reduce((n,x,i)=>n+total(x)/Math.pow(1+r,i+1),-c.principal);let lo=0,hi=1;while(npv(hi)>0&&hi<1e8)hi*=2;for(let i=0;i<90;i++){const mid=(lo+hi)/2;if(npv(mid)>0)lo=mid;else hi=mid;}return Math.max(0,Math.expm1(Math.log1p((lo+hi)/2)*times[c.frequency])*100);
}
function accountCheck(catalog:Catalog,account:string,date:string,history:boolean,currency:Currency){const a=catalog.accounts.find(a=>a.id===account);if(!a||currencyOf(a)!==currency||!history&&a.archived||a.openingDate>date)throw Error("Selecciona una cuenta activa de la misma moneda que ya existía en esa fecha.");}
const p=(account:string,debit:number,credit:number):Posting=>({account,debit,credit});
const loanAccount=(id:string,d:Direction)=>(d==="received"?"Pasivo:Préstamo:":"Activo:Préstamo:")+id;
export function buildLoanOpening(id:string,date:string,label:string,account:string,raw:Contract,catalog:Catalog,today:string,history=false):Entry{
 validateId(id);label=safe(label,72);const contract=validateContract(raw);project(date,contract);
 if(date>today)throw Error("La fecha de desembolso no puede ser futura.");const currency=contract.currency??"PEN";accountCheck(catalog,account,date,history,currency);
 const direction=contract.direction,amount=contract.principal,received=direction==="received",debt=loanAccount(id,direction),pen=currency==="PEN"?amount:toPen(amount,contract.rate!);
 return {id,date,label,account,category:received?"Desembolso recibido":"Préstamo otorgado",amount:received?pen:-pen,kind:"transfer",loan:{id,name:label,direction,action:"open",contract},postings:received?[p("Activo:"+account,pen,0),p(debt,0,pen)]:[p(debt,pen,0),p("Activo:"+account,0,pen)],...(currency!=="PEN"?{legs:[{account,currency,minor:received?amount:-amount,pen:received?pen:-pen,rate:contract.rate}]}:{})};
}
export function latestLoanOperation(id:string,entries:readonly Entry[]){return activeLoanEntries(entries).filter(e=>e.loan?.id===id).sort((a,b)=>b.date.localeCompare(a.date))[0];}
export function buildLoanPayment(id:string,open:Entry,date:string,account:string,value:string,reference:string,entries:readonly Entry[],catalog:Catalog,today:string,history=false,variant?:"prepay"|"mora"|"refinance",newTerms?:RefinanceTerms&{count:number},options?:LoanPaymentOptions):Entry{
 validateId(id);if(variant!==undefined&&variant!=="prepay"&&variant!=="mora"&&variant!=="refinance")throw Error("Operación inválida.");const m=open.loan;
 if(m?.action!=="open"||!loanOpenings(entries).some(e=>e.id===open.id)||id===open.id||!validDate(date)||date<open.date||date>today||entries.some(e=>e.loan?.id===open.id&&e.date>date))throw Error("Contrato o fecha inválidos. No registres pagos antes de la última operación ni en el futuro.");
 const currency=loanCurrency(m);accountCheck(catalog,account,date,history,currency);const agreement=options?.agreement,trace=canonicalTrace(options?.trace,date),amount=agreement===true&&variant==="refinance"?parseOpening(value):parseCents(value),allocation=zero(),rows=loanSchedule(open,entries),capitalBefore=rows.reduce((n,r)=>n+r.remaining.capital,0);
 const explicit=options?.allocation,prepayMode=options?.prepayMode,advanceCount=options?.advanceCount,checkMora=variant==="mora"&&(!history||options?.moraReference===true);
 if(prepayMode!==undefined&&(variant!=="prepay"||!["reduce-installment","reduce-term"].includes(prepayMode))||advanceCount!==undefined&&(variant!==undefined||explicit!==undefined))throw Error("Modalidad de pago incompatible.");
 if(options?.moraReference!==undefined&&(variant!=="mora"||options.moraReference!==true)||explicit!==undefined&&variant!==undefined)throw Error("Forma de aplicación incompatible.");
 if(agreement!==undefined&&(agreement!==true||variant!=="prepay"&&variant!=="refinance"||prepayMode!==undefined||!reference.trim()))throw Error("La revisión pactada requiere una referencia y modalidad válida.");
 if(agreement&&entries.some(e=>e.kind!=="reversal"&&e.loan?.id===m.id&&e.loan.action==="settle"&&e.loan.agreement&&e.loan.reference?.normalize("NFKC").toLocaleLowerCase("es")===safe(reference,80).normalize("NFKC").toLocaleLowerCase("es")))throw Error("La referencia del acuerdo ya fue registrada.");
 if(!agreement&&((currentTerms(open,entries)?.frequency??m.contract.frequency)==="custom"&&(variant==="prepay"||variant==="refinance")||newTerms?.frequency==="custom"))throw Error("La modificación de un cronograma pactado requiere una nueva versión explícita; no se recalcula automáticamente.");
 let revision: {principal:number;count:number;terms?:RefinanceTerms}|undefined;
 if(agreement){const q=quoteRevision(open,entries,date,variant as "prepay"|"refinance",amount,newTerms);revision=q.revision;if(variant==="prepay")allocation.capital=amount;}
 else if(variant==="prepay"){
  const comparison=comparePrepayment(open,entries,date,amount);
  allocation.capital=amount;revision=(prepayMode==="reduce-term"?comparison.reduceTerm:comparison.reduceInstallment).revision;
 }else if(variant==="refinance"){
  const unpaid=rows.filter(r=>r.pending>0);if(!capitalBefore||unpaid.some(r=>r.due<=date||r.pending!==total(r))||!newTerms)throw Error("La refinanciación requiere capital pendiente, nuevas condiciones y ninguna cuota exigible o parcial.");
  const {count,annualRate,method,frequency,fee,insurance}=newTerms,terms={annualRate,method,frequency,fee,insurance};revision={principal:capitalBefore+amount,count,terms};project(date,revisionContract(m.contract,revision));
 }else if(variant==="mora"){
  if(!rows.some(r=>r.due<date&&r.pending>0))throw Error("Registra el interés moratorio solo cuando hay cuotas vencidas pendientes.");
  if(checkMora){
   if(!reference.trim())throw Error("Indica una referencia única del cargo de mora confirmado.");
   const ref=safe(reference,80).normalize("NFKC").toLocaleLowerCase("es");
   if(entries.some(e=>e.kind!=="reversal"&&e.id!==id&&e.loan?.id===m.id&&e.loan.action==="settle"&&e.loan.variant==="mora"&&e.loan.reference?.normalize("NFKC").trim().toLocaleLowerCase("es")===ref))throw Error("Esta referencia de mora ya fue registrada en el contrato. No se duplica el cargo.");
  }
 }else if(advanceCount!==undefined){
  const quote=quoteAdvance(open,entries,date,advanceCount);if(quote.amount!==amount)throw Error("El importe debe coincidir con las cuotas completas seleccionadas.");Object.assign(allocation,quote.allocation);
 }else if(explicit!==undefined){
  if(!explicit||fields.some(k=>!minor(explicit[k]))||total(explicit)!==amount)throw Error("La suma de los componentes del pago debe coincidir exactamente con el importe real.");
  for(const k of fields){if(explicit[k]>rows.reduce((n,r)=>n+r.remaining[k],0))throw Error("Un componente supera su saldo contractual pendiente.");allocation[k]=explicit[k];}
 }else{
  let left=amount;for(const row of rows){for(const k of fields){const n=Math.min(left,row.remaining[k]);allocation[k]+=n;left-=n;}}if(left)throw Error("El importe supera el saldo total pendiente.");
 }
 const evidence={...(agreement?{agreement:true as const}:{}),...(trace?{trace}:{})};
 const received=m.direction==="received",debt=loanAccount(m.id,m.direction);
 const valuePen=(n:number)=>currency==="PEN"?n:Number((BigInt(n)*BigInt(m.contract.rate!)+BigInt(rateScale/2))/BigInt(rateScale));
 const capitalPen=valuePen(capitalBefore)-valuePen(capitalBefore-allocation.capital);
 const values=[["interest","Intereses de préstamo"],["fee","Comisiones de préstamo"],["insurance","Seguro de préstamo"]] as const;
 const extras:{name:string;pen:number}[]=values.map(([k,name])=>({name,pen:valuePen(allocation[k])}));if(variant==="mora")extras.push({name:"Intereses moratorios",pen:valuePen(amount)});
 if(variant==="refinance"){const pen=valuePen(capitalBefore+amount)-valuePen(capitalBefore);if(!minor(pen,agreement&&amount===0?0:1))throw Error("Equivalente PEN inválido.");return {id,date,label:(amount===0?"Reprogramación: ":"Refinanciación: ")+m.name,account,category:amount===0?"Reprogramación sin desembolso":"Refinanciación con capital adicional",amount:amount===0?0:received?pen:-pen,kind:"transfer",loan:{id:m.id,name:m.name,direction:m.direction,action:"settle",allocation,...(reference?{reference:safe(reference,80)}:{}),...(currency!=="PEN"?{currency}:{}),variant,additional:amount,revision,...evidence},postings:amount===0?[]:received?[p("Activo:"+account,pen,0),p(debt,0,pen)]:[p(debt,pen,0),p("Activo:"+account,0,pen)],...(currency!=="PEN"&&amount!==0?{legs:[{account,currency,minor:received?amount:-amount,pen:received?pen:-pen}]}:{})};}
 const pen=capitalPen+extras.reduce((n,x)=>n+x.pen,0);
 if(!minor(pen,1))throw Error("Equivalente PEN inválido.");
 const postings:Posting[]=[p("Activo:"+account,received?0:pen,received?pen:0)];
 if(capitalPen)postings.push(p(debt,received?capitalPen:0,received?0:capitalPen));
 for(const x of extras)if(x.pen)postings.push(p((received?"Gasto:":"Ingreso:")+x.name,received?x.pen:0,received?0:x.pen));
 return {id,date,label:(variant==="prepay"?"Amortización: ":variant==="mora"?"Mora: ":received?"Pago: ":"Cobro: ")+m.name,account,category:variant==="prepay"?"Amortización anticipada":variant==="mora"?"Interés moratorio":received?"Pago de deuda":"Cobro de préstamo",amount:received?-pen:pen,kind:"transfer",loan:{id:m.id,name:m.name,direction:m.direction,action:"settle",allocation,...(reference?{reference:safe(reference,80)}:{}),...(currency!=="PEN"?{currency}:{}),...(variant?{variant}:{}),...(explicit!==undefined?{allocationMode:"explicit" as const}:{}),...(advanceCount!==undefined?{allocationMode:"advance" as const,advanceCount}:{}),...(prepayMode!==undefined?{prepayMode}:{}),...(checkMora?{moraReference:true as const}:{}),...(variant==="mora"?{mora:amount}:{}),...(revision?{revision}:{}),...evidence},postings,...(currency!=="PEN"?{legs:[{account,currency,minor:received?-amount:amount,pen:received?-pen:pen}]}:{})};
}
export function reverseLoanEntry(original:Entry,id:string,entries:Entry[]):Entry{
 validateId(id);if(!original.loan||original.kind==="reversal"||id===original.id||latestLoanOperation(original.loan.id,entries)?.id!==original.id)throw Error("Solo se puede revertir la última operación vigente del préstamo.");
 return {...original,id,kind:"reversal",label:"Reversión: "+original.label.slice(0,89),amount:original.amount===0?0:-original.amount,reversalOf:original.id,postings:original.postings.map(x=>p(x.account,x.credit,x.debit)),...(original.legs?{legs:original.legs.map(l=>({...l,minor:-l.minor,pen:-l.pen}))}:{})};
}
// Recover sequentially from the immutable event log, never trust persisted postings.
export function rebuildLoanEvent(x:Partial<Entry>,entries:Entry[],catalog:Catalog):Entry{
 if(!x.loan||typeof x.id!=="string"||typeof x.date!=="string"||typeof x.account!=="string"||typeof x.label!=="string")throw Error("Operación de préstamo inválida.");
 let result:Entry;
 if(x.kind==="reversal"){const original=entries.find(e=>e.id===x.reversalOf);if(!original)throw Error("Original ausente.");result=reverseLoanEntry(original,x.id,entries);}
 else if(x.loan.action==="open")result=buildLoanOpening(x.id,x.date,x.label,x.account,x.loan.contract,catalog,x.date,true);
 else if(x.loan.action==="settle"){const open=entries.find(e=>e.id===x.loan!.id);if(!open||typeof x.amount!=="number")throw Error("Contrato ausente.");result=buildLoanPayment(x.id,open,x.date,x.account,((x.loan.variant==="mora"?x.loan.mora!:x.loan.variant==="refinance"?x.loan.additional!:total(x.loan.allocation))/100).toFixed(2),x.loan.reference??"",entries,catalog,x.date,true,x.loan.variant,x.loan.revision?.terms?{...x.loan.revision.terms,count:x.loan.revision.count}:undefined,{...(x.loan.allocationMode==="explicit"?{allocation:x.loan.allocation}:{}),...(x.loan.moraReference===true?{moraReference:true as const}:{}),...(x.loan.prepayMode!==undefined?{prepayMode:x.loan.prepayMode}:{}),...(x.loan.allocationMode==="advance"?{advanceCount:x.loan.advanceCount}:{} ),...(x.loan.agreement!==undefined?{agreement:x.loan.agreement}:{}),...(x.loan.trace!==undefined?{trace:x.loan.trace}:{})});}
 else throw Error("Operación inválida.");
 if(JSON.stringify(x.loan)!==JSON.stringify(result.loan)||x.kind!==result.kind||x.amount!==result.amount||x.category!==result.category||x.label!==result.label||x.date!==result.date||x.account!==result.account||x.reversalOf!==result.reversalOf||JSON.stringify(x.legs)!==JSON.stringify(result.legs)||x.items!==undefined||x.destination!==undefined||x.card!==undefined)throw Error("Historial inconsistente.");
 return result;
}

export function loanDescription(m:LoanMeta){const fmt=(n:number)=>nativeMoney(n,loanCurrency(m));if(m.action==="open")return m.contract.party+" · "+fmt(m.contract.principal);const reference=m.reference?" · Ref. "+m.reference:"";if(m.variant==="mora")return "Mora pagada/cobrada "+fmt(m.mora!)+reference;if(m.variant==="refinance")return (m.additional===0?"Reprogramación sin desembolso":"Capital adicional "+fmt(m.additional!))+" · Nuevo capital "+fmt(m.revision!.principal)+" · "+m.revision!.count+" cuotas"+reference;if(m.variant==="prepay")return (m.agreement?"Nueva versión pactada · ":m.prepayMode==="reduce-term"?"Reducir plazo · ":m.prepayMode==="reduce-installment"?"Reducir importe de cuotas · ":"")+"Capital amortizado "+fmt(m.allocation.capital)+" · Nuevo capital "+fmt(m.revision!.principal)+" · "+m.revision!.count+" cuotas"+reference;return (m.allocationMode==="explicit"?"Aplicación pactada · ":m.allocationMode==="advance"?"Adelanto de "+m.advanceCount+" cuota(s) · ":"")+"Capital "+fmt(m.allocation.capital)+" · Interés "+fmt(m.allocation.interest)+" · Comisión "+fmt(m.allocation.fee)+" · Seguro "+fmt(m.allocation.insurance)+reference;}
