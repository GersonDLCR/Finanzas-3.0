// E10: local documentary control, configurable simulations and honorarium ledger.
import {validDate,currencyOf,type Catalog} from "./catalog.ts";
import {maxMinor} from "./currency.ts";
import {isBalanced,type Entry,type Posting} from "./ledger.ts";
export const regimes={fourth:"Cuarta categoría",rus:"Nuevo RUS",rer:"Régimen Especial (RER)",rmt:"Régimen MYPE Tributario",general:"Régimen General",other:"Otro / pendiente"} as const;
export type Profile={name:string;ruc:string;regime:keyof typeof regimes;activity:string};
export type TaxRule={id:string;from:string;igv:number;withholding:number;threshold:number;uit:number;source:string};
export type Suspension={id:string;from:string;to:string;reference:string};
export type Evidence={id:string;date:string;type:"purchase"|"sale";document:string;party:string;reference:string;base:number;rate:number;eligible:boolean;business:string;note:string};
export type Obligation={id:string;period:string;due:string;kind:"igv"|"income"|"fourth"|"rus"|"other";name:string;amount:number;reference:string};
export type TaxPayment={id:string;obligation:string;date:string;amount:number;reference:string;entry:string;voided:boolean};
export type TaxStore={profile:Profile;rules:TaxRule[];suspensions:Suspension[];evidence:Evidence[];obligations:Obligation[];payments:TaxPayment[]};
export const demoRule:TaxRule={id:"rule-demo",from:"2026-11-01",igv:1800,withholding:800,threshold:150000,uit:0,source:"Supuestos de demostración no verificados; sustituir con fuente oficial y fecha de vigencia."};
export const emptyTax:TaxStore={profile:{name:"",ruc:"",regime:"other",activity:""},rules:[demoRule],suspensions:[],evidence:[],obligations:[],payments:[]};
export const obligationKinds={igv:"IGV",income:"Impuesto a la renta",fourth:"Cuarta categoría",rus:"Nuevo RUS",other:"Otra obligación"} as const;
export type Honorarium={action:"issue";reference:string;client:string;concept:string;due:string;gross:number;category:string;agent:boolean;rule:TaxRule;suspension:string};
export type HonorCollection={action:"collect";issue:string;gross:number;withheld:number;account:string;reference:string};
export type TaxMeta=Honorarium|HonorCollection;
const idOk=(v:unknown):v is string=>typeof v==="string"&&/^[a-z]+-[a-z0-9-]{1,90}$/.test(v);
const cents=(v:unknown):v is number=>typeof v==="number"&&Number.isSafeInteger(v)&&v>=0&&v<=maxMinor;
const rateOk=(v:unknown):v is number=>typeof v==="number"&&Number.isInteger(v)&&v>=0&&v<=10000;
const clean=(v:unknown,n:number,required=true)=>{if(typeof v!=="string"||v.length>n||required&&!v.trim()||/[\u0000-\u001f\u007f]/.test(v))throw Error("Texto inválido.");return v.trim();};
export const percentAmount=(amount:number,rate:number)=>Number((BigInt(amount)*BigInt(rate)+BigInt(5000))/BigInt(10000));
function ruleShape(r:TaxRule):TaxRule{if(!idOk(r.id)||!validDate(r.from)||!rateOk(r.igv)||!rateOk(r.withholding)||!cents(r.threshold)||!cents(r.uit))throw Error("Parámetros tributarios inválidos.");return {id:r.id,from:r.from,igv:r.igv,withholding:r.withholding,threshold:r.threshold,uit:r.uit,source:clean(r.source,200)};}
const periodOk=(p:string)=>/^\d{4}-(0[1-9]|1[0-2])$/.test(p)&&p>="2026-11"&&p<="2099-12";
export function decodeTax(raw:string|null):TaxStore{
 if(!raw)return emptyTax;const d=JSON.parse(raw) as TaxStore;
 if(!d?.profile||!Object.hasOwn(regimes,d.profile.regime)||typeof d.profile.ruc!=="string"||d.profile.ruc&&!/^\d{11}$/.test(d.profile.ruc)||![d.rules,d.suspensions,d.evidence,d.obligations,d.payments].every(a=>Array.isArray(a)&&a.length<=1000))throw Error("Registro tributario inválido.");
 const profile={name:clean(d.profile.name,80,false),ruc:d.profile.ruc,regime:d.profile.regime,activity:clean(d.profile.activity,100,false)};
 const rules=d.rules.map(ruleShape),ids=new Set<string>(),dates=new Set<string>();if(!rules.length)throw Error("Faltan parámetros.");
 for(const r of rules){if(dates.has(r.from))throw Error("Ya existe una versión para esa fecha.");dates.add(r.from);}
 const suspensions=d.suspensions.map(s=>{if(!validDate(s.from)||!validDate(s.to)||s.to<s.from||s.to.slice(0,4)!==s.from.slice(0,4))throw Error("Suspensión fuera de periodo anual.");return {...s,reference:clean(s.reference,80)};});
 const ordered=suspensions.slice().sort((a,b)=>a.from.localeCompare(b.from));for(let i=1;i<ordered.length;i++)if(ordered[i].from<=ordered[i-1].to)throw Error("Suspensiones superpuestas.");
 const evidence=d.evidence.map(e=>{if(!validDate(e.date)||!["purchase","sale"].includes(e.type)||!cents(e.base)||!e.base||!rateOk(e.rate)||typeof e.eligible!=="boolean"||e.type==="sale"&&e.eligible||typeof e.business!=="string"||e.business&&!idOk(e.business)||e.base+percentAmount(e.base,e.rate)>maxMinor)throw Error("Comprobante inválido.");return {...e,document:clean(e.document,40),party:clean(e.party,80),reference:clean(e.reference,40),note:clean(e.note,160,false)};});
 const evkeys=evidence.map(e=>[e.type,e.party.toLowerCase(),e.document.toLowerCase(),e.reference.toLowerCase()].join("|"));if(new Set(evkeys).size!==evkeys.length||new Set(evidence.filter(e=>e.business).map(e=>e.business)).size!==evidence.filter(e=>e.business).length)throw Error("Comprobante o vínculo duplicado.");
 const obligations=d.obligations.map(o=>{if(!periodOk(o.period)||!validDate(o.due)||o.due.slice(0,7)<o.period||!Object.hasOwn(obligationKinds,o.kind)||!cents(o.amount)||!o.amount)throw Error("Obligación inválida.");return {...o,name:clean(o.name,80),reference:clean(o.reference,80,false)};});
 const payments=d.payments.map(p=>{const o=obligations.find(o=>o.id===p.obligation);if(!o||!validDate(p.date)||p.date.slice(0,7)<o.period||!cents(p.amount)||!p.amount||typeof p.voided!=="boolean"||typeof p.entry!=="string"||p.entry&&!idOk(p.entry))throw Error("Pago tributario inválido.");return {...p,reference:clean(p.reference,80)};});
 for(const o of obligations)if(payments.filter(p=>p.obligation===o.id&&!p.voided).reduce((n,p)=>n+p.amount,0)>o.amount)throw Error("Pago excede obligación.");
 const links=payments.filter(p=>p.entry).map(p=>p.entry);if(new Set(links).size!==links.length)throw Error("Movimiento ya vinculado.");
 for(const r of [...rules,...suspensions,...evidence,...obligations,...payments]){if(!idOk(r.id)||ids.has(r.id))throw Error("Identificador duplicado.");ids.add(r.id);}
 return {profile,rules,suspensions,evidence,obligations,payments};
}
export const saveTax=(d:TaxStore)=>decodeTax(JSON.stringify(d));
export function ruleAt(d:TaxStore,date:string){return d.rules.filter(r=>r.from<=date).sort((a,b)=>b.from.localeCompare(a.from))[0];}
export function suspensionAt(d:TaxStore,date:string){return d.suspensions.find(s=>s.from<=date&&date<=s.to);}
export const withholdingEstimate=(gross:number,agent:boolean,rule:TaxRule,suspended:boolean)=>agent&&!suspended&&gross>rule.threshold?percentAmount(gross,rule.withholding):0;
export const activeTax=(all:Entry[])=>{const reversed=new Set(all.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));return all.filter(e=>e.tax&&e.kind!=="reversal"&&!reversed.has(e.id));};
export function honorBalance(issue:Entry,all:Entry[]){const d=issue.tax;if(d?.action!=="issue")return {gross:0,net:0,withheld:0,pending:0};const payments=activeTax(all).filter(e=>e.tax?.action==="collect"&&e.tax.issue===issue.id).map(e=>e.tax as HonorCollection);const gross=payments.reduce((n,p)=>n+p.gross,0),withheld=payments.reduce((n,p)=>n+p.withheld,0);return {gross,net:gross-withheld,withheld,pending:d.gross-gross};}
const p=(account:string,debit:number,credit:number):Posting=>({account,debit,credit});
function base(id:string,date:string,label:string,category:string,account:string,amount:number,kind:Entry["kind"],tax:TaxMeta,postings:Posting[]):Entry{const e={id,date,label,category,account,amount,kind,tax,postings};if(!isBalanced(e))throw Error("Asiento de honorarios inválido.");return e;}
function dateCheck(id:string,date:string,today:string){if(!idOk(id)||!id.startsWith("local-")||!validDate(date)||date>today)throw Error("Fecha o identificador inválido.");}
const ar=(id:string)=>"Activo:Honorarios:"+id;
export const withholdingAccount="Activo:Retenciones cuarta";
export function buildHonorIssue(id:string,date:string,d:Honorarium,all:Entry[],c:Catalog,today:string,store?:TaxStore,history=false){
 dateCheck(id,date,today);if(d.action!=="issue"||!validDate(d.due)||d.due<date||!cents(d.gross)||!d.gross||typeof d.agent!=="boolean"||typeof d.suspension!=="string"||d.suspension&&!idOk(d.suspension))throw Error("Honorario inválido.");
 const reference=clean(d.reference,40),client=clean(d.client,80),concept=clean(d.concept,100),rule=ruleShape(d.rule),cat=c.categories.find(x=>x.id===d.category);
 if(rule.from>date||!cat||!history&&cat.archived||cat.type==="expense")throw Error("Parámetros o categoría incompatibles.");
 if(store&&(JSON.stringify(ruleAt(store,date))!==JSON.stringify(rule)||d.suspension!==(suspensionAt(store,date)?.id??"")))throw Error("Actualiza los parámetros de emisión.");
 if(activeTax(all).some(e=>e.tax?.action==="issue"&&e.tax.reference.toLowerCase()===reference.toLowerCase()))throw Error("Referencia de honorario duplicada.");
 return base(id,date,"Honorario "+reference+" · "+client.slice(0,40),d.category,id,d.gross,"income",{...d,reference,client,concept,rule},[p(ar(id),d.gross,0),p("Ingreso:"+d.category,0,d.gross)]);
}
export function buildHonorCollection(id:string,date:string,d:HonorCollection,all:Entry[],c:Catalog,today:string,history=false){
 dateCheck(id,date,today);const issue=activeTax(all).find(e=>e.id===d.issue&&e.tax?.action==="issue"),x=issue?.tax as Honorarium|undefined;
 if(d.action!=="collect"||!issue||!x||date<issue.date||!cents(d.gross)||!d.gross||!cents(d.withheld)||d.withheld>=d.gross||d.gross>honorBalance(issue,all).pending||activeTax(all).some(e=>e.tax?.action==="collect"&&e.tax.issue===issue.id&&e.date>date))throw Error("Cobro inválido, fuera de orden o excede saldo.");
 const a=c.accounts.find(a=>a.id===d.account);if(!a||currencyOf(a)!=="PEN"||!history&&a.archived||date<a.openingDate)throw Error("Selecciona una cuenta PEN válida.");
 const net=d.gross-d.withheld,postings=[p("Activo:"+d.account,net,0)];if(d.withheld)postings.push(p(withholdingAccount,d.withheld,0));postings.push(p(ar(issue.id),0,d.gross));
 return base(id,date,"Cobro honorario "+x.reference,x.category,d.account,net,"transfer",{...d,reference:clean(d.reference,80,false)},postings);
}
export function reverseTax(id:string,original:Entry,all:Entry[]):Entry{
 const x=original.tax;if(!idOk(id)||!id.startsWith("local-")||!x||!activeTax(all).some(e=>e.id===original.id))throw Error("Movimiento tributario no disponible.");
 const issue=x.action==="issue"?original.id:x.issue;
 if(activeTax(all).find(e=>e.id===issue||e.tax?.action==="collect"&&e.tax.issue===issue)?.id!==original.id)throw Error("Revierte primero el último cobro vigente del honorario.");
 return {...original,id,kind:"reversal",reversalOf:original.id,label:"Reversión: "+original.label.slice(0,89),amount:-original.amount,postings:original.postings.map(a=>p(a.account,a.credit,a.debit))};
}
export function rebuildTax(raw:Entry,all:Entry[],c:Catalog){
 if(raw.kind==="reversal"){const e=all.find(e=>e.id===raw.reversalOf);if(!e)throw Error("Reversión huérfana.");return reverseTax(raw.id,e,all);}
 const d=raw.tax!,e=d.action==="issue"?buildHonorIssue(raw.id,raw.date,d,all,c,raw.date,undefined,true):buildHonorCollection(raw.id,raw.date,d,all,c,raw.date,true);
 if(e.amount!==raw.amount||e.kind!==raw.kind||e.account!==raw.account||e.category!==raw.category)throw Error("Honorario inconsistente.");return e;
}
export function addEvidence(d:TaxStore,e:Evidence,all:Entry[],today:string){
 if(e.date>today)throw Error("Fecha de comprobante futura.");
 if(e.business){const row=all.find(x=>x.id===e.business);if(!row||row.business?.action!==e.type||row.kind==="reversal"||all.some(x=>x.reversalOf===row.id)||row.date!==e.date||Math.abs(row.amount)!==e.base+percentAmount(e.base,e.rate))throw Error("Vínculo comercial incompatible: fecha, tipo y total deben coincidir.");}
 return saveTax({...d,evidence:[e,...d.evidence]});
}
export function eligibleTaxPayment(e:Entry,amount:number,all:Entry[],d:TaxStore,c:Catalog,date:string){
 if(e.date!==date||e.kind!=="expense"||e.tax||e.business||e.card||e.loan||e.asset||e.vehicle||e.work||e.legs||all.some(x=>x.reversalOf===e.id)||d.payments.some(p=>p.entry===e.id))return false;
 return c.accounts.some(a=>a.id===e.account&&currencyOf(a)==="PEN")&&e.amount===-amount;
}
export function addTaxPayment(d:TaxStore,p:TaxPayment,all:Entry[],c:Catalog,today:string){
 if(p.date>today||p.voided)throw Error("Fecha de pago futura o pago anulado.");
 if(p.entry&&!all.some(e=>e.id===p.entry&&eligibleTaxPayment(e,p.amount,all,d,c,p.date)))throw Error("Movimiento de pago incompatible o ya vinculado.");
 return saveTax({...d,payments:[p,...d.payments]});
}
export const obligationPending=(o:Obligation,d:TaxStore,all:Entry[])=>o.amount-d.payments.filter(p=>p.obligation===o.id&&!p.voided&&(!p.entry||all.some(e=>e.id===p.entry&&!all.some(x=>x.reversalOf===e.id)))).reduce((n,p)=>n+p.amount,0);
export function taxSummary(d:TaxStore,all:Entry[],period:string){
 const rows=activeTax(all),issues=rows.filter(e=>e.tax?.action==="issue"),collections=rows.filter(e=>e.tax?.action==="collect"&&e.date.startsWith(period)),gross=collections.reduce((n,e)=>n+(e.tax as HonorCollection).gross,0),withheld=collections.reduce((n,e)=>n+(e.tax as HonorCollection).withheld,0),issued=issues.filter(e=>e.date.startsWith(period)).reduce((n,e)=>n+e.amount,0),pending=issues.reduce((n,e)=>n+honorBalance(e,all).pending,0);
 const evidence=d.evidence.filter(e=>e.date.startsWith(period)&&(!e.business||all.some(x=>x.id===e.business&&!all.some(r=>r.reversalOf===x.id)))),debit=evidence.filter(e=>e.type==="sale").reduce((n,e)=>n+percentAmount(e.base,e.rate),0),credit=evidence.filter(e=>e.type==="purchase"&&e.eligible).reduce((n,e)=>n+percentAmount(e.base,e.rate),0);
 return {issued,gross,withheld,net:gross-withheld,pending,debit,credit,igv:debit-credit,issues,collections,evidence};
}
export function incomeScenario(gross:number,deduction:number,rate:number,credits:number){if(![gross,deduction,credits].every(cents)||!rateOk(rate))throw Error("Escenario inválido.");const taxable=Math.max(0,gross-deduction),tax=percentAmount(taxable,rate);return {taxable,tax,remaining:tax-credits};}

export function voidTaxPayment(d:TaxStore,id:string){if(!d.payments.some(p=>p.id===id&&!p.voided))throw Error("Pago no disponible.");return saveTax({...d,payments:d.payments.map(p=>p.id===id?{...p,voided:true}:p)});}
