// E11: read-only consolidation from the registered source modules.
import {validDate,currencyOf,categoryLabel,parseCents,type Catalog} from "./catalog.ts";
import {currencies,type Currency} from "./currency.ts";
import {type Entry} from "./ledger.ts";
import {movements,summarize,movementIncome,movementExpense,effectiveRows,type DemoMovement} from "./demo.ts";
import {type Card,cardCurrency,cardSchedule} from "./cards.ts";
import {loanOpenings,loanSchedule,loanCurrency} from "./loans.ts";
import {type VehicleStore,latestMileage,currentDocuments,vehicleEntries,documentKinds} from "./vehicles.ts";
import {type FleetStore} from "./fleet.ts";
import {type Operations,nextOccurrence,accountMovement} from "./operations.ts";
import {type Planning,currentBudgets,budgetStatus,spendFor,goalReserved,goalSchedule} from "./planning.ts";
import {activeBusiness,outstanding,stockState,type BusinessStore} from "./business.ts";
import {activeTax,honorBalance,obligationPending,type TaxStore} from "./tax.ts";
import {type WorkStore,channelBalance} from "./work.ts";
import {netWorth,type Valuation} from "./assets.ts";
export const sources={recurrentes:"Recurrentes",tarjetas:"Tarjetas",prestamos:"Préstamos por cobrar",deudas:"Deudas",vehiculos:"Vehículos",presupuesto:"Presupuesto",ahorros:"Metas de ahorro",negocios:"Negocios",tributacion:"Tributación",trabajo:"Trabajo y taxi",manual:"Personalizados"} as const;
export type Source=keyof typeof sources;
import {firstAgendaLoanDue,type AgendaLoanDue} from "./agenda-payment.ts";
export type AgendaEvent={id:string;source:Source;title:string;date:string;detail:string;amount?:number;currency?:Currency;direction?:"in"|"out"|"reference";entry?:string;urgent?:boolean;kmRemaining?:number;loanDue?:AgendaLoanDue};
export type Reminder={id:string;title:string;date:string;note:string;entry:string;done:boolean};
import {canonicalDocument,type DocumentRef} from "./document-reference.ts";
export type {DocumentRef} from "./document-reference.ts";
export type InsightStore={horizon:number;enabled:Source[];read:string[];reminders:Reminder[];documents:DocumentRef[];sourceHorizons?:Partial<Record<Source,number>>;kmThreshold?:number};
export const emptyInsights:InsightStore={horizon:30,enabled:Object.keys(sources) as Source[],read:[],reminders:[],documents:[]};
const idOk=(v:unknown):v is string=>typeof v==="string"&&/^[a-z]+-[a-z0-9-]{1,90}$/.test(v);
const clean=(v:unknown,n:number,required=true)=>{if(typeof v!=="string"||v.length>n||required&&!v.trim()||/[\u0000-\u001f\u007f]/.test(v))throw Error("Texto inválido.");return v.trim();};
export function decodeInsights(raw:string|null):InsightStore{
 if(!raw)return emptyInsights;const d=JSON.parse(raw) as InsightStore;
 if(!d||!Number.isInteger(d.horizon)||d.horizon<1||d.horizon>365||!Array.isArray(d.enabled)||new Set(d.enabled).size!==d.enabled.length||d.enabled.some(s=>!Object.hasOwn(sources,s))||!Array.isArray(d.read)||d.read.length>5000||d.read.some(x=>typeof x!=="string"||!x||x.length>450)||new Set(d.read).size!==d.read.length||!Array.isArray(d.reminders)||d.reminders.length>500||!Array.isArray(d.documents)||d.documents.length>500)throw Error("Agenda inconsistente.");
 const horizons=d.sourceHorizons;if(horizons!==undefined&&(horizons===null||typeof horizons!=="object"||Array.isArray(horizons)||Object.entries(horizons).some(([k,v])=>!Object.hasOwn(sources,k)||!Number.isInteger(v)||v<1||v>365)))throw Error("Anticipaciones por fuente inválidas.");
 if(d.kmThreshold!==undefined&&(!Number.isInteger(d.kmThreshold)||d.kmThreshold<1||d.kmThreshold>10000))throw Error("Umbral de kilometraje inválido.");
 const ids=new Set<string>();for(const r of [...d.reminders,...d.documents]){if(!idOk(r.id)||ids.has(r.id)||!validDate(r.date)||typeof r.entry!=="string"||r.entry&&!idOk(r.entry))throw Error("Referencia inválida.");ids.add(r.id);}
 return {horizon:d.horizon,...(horizons!==undefined?{sourceHorizons:horizons}:{}),...(d.kmThreshold!==undefined?{kmThreshold:d.kmThreshold}:{}),enabled:d.enabled,read:d.read,reminders:d.reminders.map(r=>{if(typeof r.done!=="boolean")throw Error("Recordatorio inválido.");return {...r,title:clean(r.title,80),note:clean(r.note,160,false)};}),documents:d.documents.map(canonicalDocument)};
}
export const saveInsights=(d:InsightStore)=>decodeInsights(JSON.stringify(d));
export function eventFingerprint(e:AgendaEvent){return [e.id,e.date,e.amount??"",e.currency??"",e.urgent?1:0,e.kmRemaining??""].join("|");}
export const daysUntil=(date:string,today:string)=>Math.round((Date.parse(date+"T00:00:00Z")-Date.parse(today+"T00:00:00Z"))/86400000);
export function eventStatus(e:AgendaEvent,today:string,horizon:number,kmThreshold=500){
 const days=e.date?daysUntil(e.date,today):null;
 return days!==null&&days<0||e.kmRemaining!==undefined&&e.kmRemaining<0?"Vencido":days===0||e.kmRemaining===0?"Vence hoy / límite":e.urgent||days!==null&&days<=horizon||e.kmRemaining!==undefined&&e.kmRemaining<=kmThreshold?"Atención":days===null?"Sin fecha":"Programado";
}
export const alertStatus=(e:AgendaEvent,settings:InsightStore,today:string)=>eventStatus(e,today,settings.sourceHorizons?.[e.source]??settings.horizon,settings.kmThreshold??500);
export function alertReadKey(e:AgendaEvent,settings:InsightStore,today:string){return eventFingerprint(e)+"|"+alertStatus(e,settings,today);}
export function alertEvents(rows:AgendaEvent[],settings:InsightStore,today:string){return rows.filter(e=>settings.enabled.includes(e.source)&&!["Programado","Sin fecha"].includes(alertStatus(e,settings,today)));}
type Inputs={entries:Entry[];catalog:Catalog;seeded:boolean;today:string;cards:Card[];vehicles:VehicleStore;fleet:FleetStore;operations:Operations;planning:Planning;business:BusinessStore;tax:TaxStore;work:WorkStore;settings:InsightStore};
export function buildAgenda(x:Inputs):AgendaEvent[]{
 const {entries,catalog,seeded,today,cards,vehicles,fleet,operations,planning,business,tax,work,settings}=x, rows:AgendaEvent[]=[];
 for(const r of operations.rules.filter(r=>!r.paused)){const date=nextOccurrence(r,entries),a=catalog.accounts.find(a=>a.id===r.account);if(date&&a)rows.push({id:"rec:"+r.id+":"+date,source:"recurrentes",title:r.label,date,detail:"Próxima ocurrencia sin confirmar",amount:parseCents(r.amount),currency:currencyOf(a),direction:r.type==="income"?"in":"out"});}
 for(const c of cards){const groups=new Map<string,number>();for(const i of cardSchedule(entries,c.id,today))if(i.pending>0)groups.set(i.due,(groups.get(i.due)??0)+i.pending);for(const [date,amount] of groups)rows.push({id:"card:"+c.id+":"+date,source:"tarjetas",title:c.name,date,detail:"Cuotas pendientes del ciclo",amount,currency:cardCurrency(c),direction:"out"});}
 for(const e of loanOpenings(entries,today)){const l=e.loan!,first=firstAgendaLoanDue(e.id,entries,today);for(const r of loanSchedule(e,entries,today))if(r.pending>0)rows.push({id:"loan:"+e.id+":"+r.number+":"+r.due,source:l.direction==="received"?"deudas":"prestamos",title:l.name,date:r.due,detail:"Cuota "+r.number+" (capital, interés y cargos pactados)",amount:r.pending,currency:loanCurrency(l),direction:l.direction==="received"?"out":"in",entry:e.id,...(first?.number===r.number&&first.date===r.due?{loanDue:first}:{})});}
 for(const v of vehicles.vehicles.filter(v=>!v.archived)){
  const km=latestMileage(v,vehicles,entries).km;
  for(const d of currentDocuments(vehicles,v.id))rows.push({id:"vehicle-doc:"+d.id,source:"vehiculos",title:v.name+" · "+documentKinds[d.kind],date:d.expires,detail:d.reference||"Vencimiento documental"});
  const services=vehicleEntries(entries,v.id).filter(e=>e.vehicle?.service).sort((a,b)=>b.date.localeCompare(a.date)),seen=new Set<string>();
  for(const e of services){const s=e.vehicle!.service!,key=s.description.toLowerCase();if(seen.has(key))continue;seen.add(key);if(s.nextDate||s.nextKm!==null)rows.push({id:"service:"+e.id,source:"vehiculos",title:v.name+" · "+s.description,date:s.nextDate,detail:"Mantenimiento programado"+(s.nextKm===null?"":" · "+s.nextKm+" km"),...(s.nextKm!==null?{kmRemaining:s.nextKm-km}:{}),entry:e.id});}
  for(const f of fleet.files.filter(f=>f.vehicle===v.id&&!f.closed&&(f.due||f.dueKm!==null)))rows.push({id:"fleet:"+f.id,source:"vehiculos",title:v.name+" · "+f.title,date:f.due,detail:"Expediente vehicular"+(f.dueKm===null?"":" · "+f.dueKm+" km"),...(f.dueKm!==null?{kmRemaining:f.dueKm-km}:{}),...(f.estimate?{amount:f.estimate,currency:"PEN",direction:"reference"}:{})});
 }
 for(const g of planning.goals.filter(g=>!g.archived)){const pending=g.target-goalReserved(planning,g.id),a=catalog.accounts.find(a=>a.id===g.account);if(pending>0&&a)rows.push({id:"goal:"+g.id,source:"ahorros",title:g.name,date:g.deadline,detail:"Importe por reservar para completar la meta",amount:pending,currency:currencyOf(a),direction:"reference"});const plan=goalSchedule(planning,g,today);if(plan.next&&a&&pending>0)rows.push({id:"goal-contribution:"+g.id,source:"ahorros",title:"Aporte previsto · "+g.name,date:plan.next.date,detail:"Aporte informativo pendiente; no es un cargo ni reserva automática",amount:plan.next.pending,currency:currencyOf(a),direction:"reference"});}
 for(const b of currentBudgets(planning).filter(b=>b.active&&(b.period===today.slice(0,7)||b.period===today.slice(0,4)))){const spent=spendFor(b.period,b.category,entries,catalog,seeded),s=budgetStatus(b,spent);if(s.status!=="ok")rows.push({id:"budget:"+b.id,source:"presupuesto",title:b.category==="*"?"Presupuesto general":categoryLabel(catalog,b.category),date:"",detail:"Consumo "+s.percent.toFixed(1)+"% del límite · "+b.period,amount:spent,currency:"PEN",direction:"reference",urgent:true});}
 for(const e of activeBusiness(entries)){const d=e.business!;if(d.action==="settlement")continue;const amount=outstanding(e,entries);if(amount>0)rows.push({id:"invoice:"+e.id,source:"negocios",title:d.reference+" · "+d.partyName,date:d.due,detail:d.action==="sale"?"Venta por cobrar":"Compra por pagar",amount,currency:"PEN",direction:d.action==="sale"?"in":"out",entry:e.id});}
 const stocks=stockState(entries);
 for(const p of business.products.filter(p=>!p.archived&&p.kind==="product")){const q=stocks.get(p.id)?.quantity??0;if(q<=p.minimum)rows.push({id:"stock:"+p.id+":"+q,source:"negocios",title:p.name,date:"",detail:"Stock "+q+" / mínimo "+p.minimum+" "+p.unit,urgent:true});}
 for(const e of activeTax(entries)){const d=e.tax!;if(d.action!=="issue")continue;const amount=honorBalance(e,entries).pending;if(amount>0)rows.push({id:"honor:"+e.id,source:"tributacion",title:d.reference+" · "+d.client,date:d.due,detail:"Honorario bruto por cobrar",amount,currency:"PEN",direction:"in",entry:e.id});}
 for(const o of tax.obligations){const amount=obligationPending(o,tax,entries);if(amount>0)rows.push({id:"tax:"+o.id,source:"tributacion",title:o.name,date:o.due,detail:"Obligación manual · "+o.period,amount,currency:"PEN",direction:"out"});}
 for(const s of tax.suspensions.filter(s=>s.to>=today))rows.push({id:"suspension:"+s.id,source:"tributacion",title:"Fin de suspensión registrada",date:s.to,detail:s.reference});
 for(const s of work.shifts){for(const c of s.channels){const amount=channelBalance(s,c,entries).remaining;if(amount>0)rows.push({id:"shift:"+s.id+":"+c.id,source:"trabajo",title:s.name+" · "+c.name,date:"",detail:"Cobro pendiente de jornada "+s.date+" (sin fecha confirmada)",amount,currency:"PEN",direction:"in",urgent:true});}}
 for(const r of settings.reminders.filter(r=>!r.done))rows.push({id:"reminder:"+r.id,source:"manual",title:r.title,date:r.date,detail:r.note||"Recordatorio personal",...(r.entry?{entry:r.entry}:{})});
 return rows.sort((a,b)=>(a.date||"9999").localeCompare(b.date||"9999")||a.title.localeCompare(b.title));
}
export const reportModules={general:"Movimientos generales",trabajo:"Trabajo y taxi",tarjetas:"Tarjetas",prestamos:"Préstamos y deudas",vehiculos:"Vehículos",patrimonio:"Patrimonio",negocios:"Negocios",tributacion:"Tributación"} as const;
export type ReportModule=keyof typeof reportModules;
export function rowModule(e:DemoMovement):ReportModule{return e.tax?"tributacion":e.business?"negocios":e.asset?"patrimonio":e.vehicle?"vehiculos":e.loan?"prestamos":e.card?"tarjetas":e.work?"trabajo":"general";}
export function monthRange(from:string,to:string){if(!validDate(from+"-01")||!validDate(to+"-01")||from>to)return [];const a=new Date(from+"-01T00:00:00Z"),months:string[]=[];while(a.toISOString().slice(0,7)<=to){if(months.length===24)return [];months.push(a.toISOString().slice(0,7));a.setUTCMonth(a.getUTCMonth()+1);}return months;}
export function monthEnd(m:string){const [y,n]=m.split("-").map(Number);return new Date(Date.UTC(y,n,0)).toISOString().slice(0,10);}
export function historicalReport(from:string,to:string,entries:Entry[],catalog:Catalog,seeded:boolean,module:ReportModule|"all",values:Valuation[]=[],cutoff=validDate(to+"-01")?monthEnd(to):""){
 const months=validDate(cutoff)&&cutoff.startsWith(to)?monthRange(from,to):[],filtered=(r:DemoMovement)=>module==="all"||rowModule(r)===module;
 const all=[...entries,...(seeded?movements:[])].filter(e=>e.date<=cutoff),reversed=new Set(all.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));
 const rows=all.filter(e=>months.includes(e.date.slice(0,7))&&filtered(e)).sort((a,b)=>b.date.localeCompare(a.date));
 const active=effectiveRows(all).filter(e=>months.includes(e.date.slice(0,7))&&filtered(e)),income=active.reduce((n,e)=>n+movementIncome(e),0),expense=active.reduce((n,e)=>n+movementExpense(e),0);
 const series=months.map(month=>{const rs=active.filter(e=>e.date.startsWith(month)),inc=rs.reduce((n,e)=>n+movementIncome(e),0),exp=rs.reduce((n,e)=>n+movementExpense(e),0);return {month,income:inc,expense:exp,net:inc-exp};});
 const modules=Object.keys(reportModules).map(k=>{const rs=active.filter(e=>rowModule(e)===k);return {module:k as ReportModule,income:rs.reduce((n,e)=>n+movementIncome(e),0),expense:rs.reduce((n,e)=>n+movementExpense(e),0),count:rs.length};});
 const expenses=new Map<string,number>();for(const e of active){if(e.postings){for(const p of e.postings.filter(x=>x.account.startsWith("Gasto:")))expenses.set(p.account.slice(6),(expenses.get(p.account.slice(6))??0)+p.debit-p.credit);}else if(movementExpense(e))expenses.set(e.category,(expenses.get(e.category)??0)+movementExpense(e));}
 const categoryRows=[...expenses].map(([category,amount])=>({category,amount})).filter(r=>r.amount!==0).sort((a,b)=>b.amount-a.amount);
 const cash=currencies.map(currency=>({currency,net:rows.reduce((n,r)=>n+catalog.accounts.filter(a=>currencyOf(a)===currency).reduce((s,a)=>s+accountMovement(r,a.id),0),0)}));
 const balances=months.length?summarize(to,entries,seeded,catalog,cutoff).currencyBalances:[],worth=months.length?netWorth(entries,catalog,seeded,cutoff,values):null;
 return {months,cutoff,rows,active,reversed,income,expense,net:income-expense,series,modules,categoryRows,cash,balances,worth,expenseRatio:income>0?expense/income*100:null,netRatio:income>0?(income-expense)/income*100:null};
}
export function cashScenario(start:number,inflow:number,outflow:number,months:number){if(![start,inflow,outflow].every(Number.isSafeInteger)||inflow<0||outflow<0||![3,6,12].includes(months))return null;const end=start+(inflow-outflow)*months;return Number.isSafeInteger(end)?{monthly:inflow-outflow,end}:null;}
export function csvCell(s:string){return '"'+(/^[\t\r\n]|^[\s\uFEFF]*[=+\-@]/.test(s)?"'"+s:s).replaceAll('"','""')+'"';}

// Caja histórica identificable: PEN equivalentes de las partidas de cuentas financieras.
// Excluye aportes, desembolsos, principal cobrado, traspasos y ventas patrimoniales.
export function cashHealth(rows:DemoMovement[],catalog:Catalog){
 const accounts=new Set(catalog.accounts.map(a=>"Activo:"+a.id));
 const cash=(e:DemoMovement)=>e.postings?e.postings.filter(p=>accounts.has(p.account)).reduce((n,p)=>n+p.debit-p.credit,0):e.amount;
 let receipts=0,service=0;
 for(const e of rows){
  if(e.loan?.action==="settle"&&e.loan.direction==="received"&&e.loan.variant!=="refinance"||e.card?.action==="payment"){service-=cash(e);continue;}
  if(e.loan||e.card||e.asset&&e.asset.action!=="yield")continue;
  if(e.business){if(e.business.action==="sale")receipts+=cash(e);else if(e.business.action==="settlement"&&e.postings?.some(p=>p.account.startsWith("Activo:Comercial:")&&(e.kind==="reversal"?p.debit>0:p.credit>0)))receipts+=cash(e);}
  else if(e.tax?.action==="collect"||e.work?.action==="receipt"||!e.tax&&!e.work&&movementIncome(e)!==0)receipts+=cash(e);
 }
 return {receipts,service,ratio:receipts>0&&service>=0?service/receipts*100:null};
}
export function agendaCashProjection(rows:AgendaEvent[],today:string,horizon:number,currency:Currency){
 const es=rows.filter(e=>e.currency===currency&&e.date&&e.amount!==undefined&&["in","out"].includes(e.direction??"")&&daysUntil(e.date,today)<=horizon),sum=(past:boolean,direction:"in"|"out")=>es.filter(e=>(e.date<today)===past&&e.direction===direction).reduce((n,e)=>n+e.amount!,0);
 return {expectedIn:sum(false,"in"),expectedOut:sum(false,"out"),overdueIn:sum(true,"in"),overdueOut:sum(true,"out")};
}
