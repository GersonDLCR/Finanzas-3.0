import {validDate,parseCents,currencyOf,type Catalog} from "./catalog.ts";
import {buildEntry,openingEntries,type Entry} from "./ledger.ts";
import {movements,type DemoMovement} from "./demo.ts";
import {decodeStatementLines,type StatementLine} from "./statement-import.ts";
import {maxMinor} from "./currency.ts";
export type Recurrence={id:string;label:string;type:"income"|"expense";account:string;category:string;amount:string;start:string;frequency:"weekly"|"monthly";paused:boolean;end?:string;skipped?:string[]};
export type Allocation={movement:string;minor:number};
export type Match={id:string;account:string;date:string;reference:string;amount:number;allocations:Allocation[];voided:boolean};
export type Operations={rules:Recurrence[];matches:Match[];statements?:StatementLine[]};
export const emptyOperations:Operations={rules:[],matches:[]};
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const date=(d:Date)=>d.toISOString().slice(0,10);
export function todayLima(){return new Intl.DateTimeFormat("en-CA",{timeZone:"America/Lima",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());}
export function occurrenceId(id:string,due:string){return "local-rec-"+id+"-"+due;}
export function occurrenceDate(rule:Recurrence,index:number){
 const start=new Date(rule.start+"T00:00:00Z");
 if(rule.frequency==="weekly"){start.setUTCDate(start.getUTCDate()+index*7);return date(start);}
 const month=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+index,1));
 const last=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,0)).getUTCDate();
 month.setUTCDate(Math.min(start.getUTCDate(),last));return date(month);
}
export function nextOccurrence(rule:Recurrence,entries:readonly Entry[]){
 const ids=new Set(entries.map(e=>e.id)),skipped=new Set(rule.skipped??[]);
 for(let i=0;i<=entries.length+skipped.size;i++){const due=occurrenceDate(rule,i);if(!validDate(due)||rule.end&&due>rule.end)return null;if(!ids.has(occurrenceId(rule.id,due))&&!skipped.has(due))return due;}
 return null;
}
export function validateRule(rule:Recurrence,catalog:Catalog,history=false):Recurrence{
 if(!rule||!uuid.test(rule.id)||!["income","expense"].includes(rule.type)||!["weekly","monthly"].includes(rule.frequency)||typeof rule.paused!=="boolean"||!validDate(rule.start)||typeof rule.label!=="string"||typeof rule.amount!=="string")throw Error("Regla recurrente inválida.");
 if(rule.end!==undefined&&(!validDate(rule.end)||rule.end<rule.start))throw Error("El último vencimiento debe ser igual o posterior al primero.");
 const skipped=rule.skipped??[];
 if(!Array.isArray(skipped)||skipped.length>1000||new Set(skipped).size!==skipped.length||skipped.some((d,i)=>typeof d!=="string"||!validDate(d)||d<rule.start||!!rule.end&&d>rule.end||i>0&&d<=skipped[i-1]))throw Error("Historial de omisiones inválido.");
 const allowed=new Set<string>();if(skipped.length){const last=skipped.at(-1)!;for(let i=0;i<4000;i++){const due=occurrenceDate(rule,i);if(due>last)break;allowed.add(due);}if(skipped.some(d=>!allowed.has(d)))throw Error("Omisión fuera del calendario de la regla.");}
 const account=catalog.accounts.find(a=>a.id===rule.account);
 if(!account)throw Error("Cuenta no encontrada.");
 // Rate is deliberately entered again for each foreign occurrence.
 buildEntry({date:rule.start,label:rule.label,type:rule.type,account:rule.account,category:rule.category,amount:rule.amount,rate:"1"},"local-rule",catalog,history);
 return {id:rule.id,label:rule.label.trim(),type:rule.type,account:rule.account,category:rule.category,amount:(parseCents(rule.amount)/100).toFixed(2),start:rule.start,frequency:rule.frequency,paused:rule.paused,...(rule.end?{end:rule.end}:{}),...(skipped.length?{skipped:[...skipped]}:{})};
}
export function buildOccurrence(rule:Recurrence,due:string,rate:string,entries:Entry[],catalog:Catalog,today:string){
 if(rule.paused||nextOccurrence(rule,entries)!==due||due>today)throw Error("Solo puedes confirmar el próximo vencimiento pendiente, hasta hoy, de una regla activa.");
 return buildEntry({date:due,label:rule.label,type:rule.type,account:rule.account,category:rule.category,amount:rule.amount,rate},occurrenceId(rule.id,due),catalog);
}
/** Recover a previous successful confirmation only for the identical payload. */
export function confirmOccurrence(rule:Recurrence,due:string,rate:string,entries:Entry[],catalog:Catalog,today:string){
 const existing=entries.find(e=>e.id===occurrenceId(rule.id,due));
 if(existing){
  const expected=buildEntry({date:due,label:rule.label,type:rule.type,account:rule.account,category:rule.category,amount:rule.amount,rate},existing.id,catalog,true);
  if(JSON.stringify(existing)!==JSON.stringify(expected))throw Error("El vencimiento ya fue registrado con otros datos.");
  return existing;
 }
 return buildOccurrence(rule,due,rate,entries,catalog,today);
}
export function omitOccurrence(rule:Recurrence,due:string,entries:Entry[],catalog:Catalog,today:string){
 if(rule.paused||nextOccurrence(rule,entries)!==due||due>today)throw Error("Solo puedes omitir el próximo vencimiento pendiente, hasta hoy, de una regla activa.");
 return validateRule({...rule,skipped:[...(rule.skipped??[]),due]},catalog,true);
}
export function checkOccurrenceHistory(rules:Recurrence[],entries:Entry[]){
 for(const rule of rules){const skipped=new Set(rule.skipped??[]);if(entries.some(e=>e.id.startsWith("local-rec-"+rule.id+"-")&&skipped.has(e.date)))throw Error("Un vencimiento no puede estar omitido y confirmado.");}
}
export function accountMovement(row:DemoMovement,account:string){
 if(row.legs)return row.legs.filter(l=>l.account===account).reduce((s,l)=>s+l.minor,0);
 if(row.postings)return row.postings.filter(p=>p.account==="Activo:"+account).reduce((s,p)=>s+p.debit-p.credit,0);
 return row.account===account?row.amount:0;
}
export function reconciliationRows(entries:Entry[],catalog:Catalog,seeded:boolean):DemoMovement[]{return [...entries,...openingEntries(catalog),...(seeded?movements:[])];}
export function available(row:DemoMovement,account:string,matches:Match[]){
 const amount=accountMovement(row,account);
 return Math.max(0,Math.abs(amount)-matches.filter(m=>!m.voided&&m.account===account).flatMap(m=>m.allocations).filter(a=>a.movement===row.id).reduce((s,a)=>s+a.minor,0));
}
export function matchStale(match:Match,rows:DemoMovement[]){
 const reversed=new Set(rows.flatMap(r=>r.reversalOf?[r.reversalOf]:[]));
 return match.allocations.some(a=>!rows.some(r=>r.id===a.movement&&accountMovement(r,match.account)!==0)||reversed.has(a.movement));
}
export function validateMatch(match:Match,catalog:Catalog):Match{
 if(!match||!uuid.test(match.id)||!catalog.accounts.some(a=>a.id===match.account&&a.openingDate<=match.date)||!validDate(match.date)||typeof match.reference!=="string"||!match.reference.trim()||match.reference.trim().length>100||!Number.isSafeInteger(match.amount)||!match.amount||Math.abs(match.amount)>maxMinor||typeof match.voided!=="boolean"||!Array.isArray(match.allocations)||match.allocations.length<1||match.allocations.length>50)throw Error("Conciliación inválida.");
 if(match.allocations.some(a=>!a||typeof a.movement!=="string"||!a.movement||!Number.isSafeInteger(a.minor)||a.minor<1||a.minor>maxMinor)||new Set(match.allocations.map(a=>a.movement)).size!==match.allocations.length||match.allocations.reduce((n,a)=>n+a.minor,0)>Math.abs(match.amount))throw Error("La suma conciliada no puede superar el importe del extracto.");
 return {id:match.id,account:match.account,date:match.date,reference:match.reference.trim(),amount:match.amount,allocations:match.allocations.map(a=>({movement:a.movement,minor:a.minor})),voided:match.voided};
}
export function addMatch(input:Match,matches:Match[],rows:DemoMovement[],catalog:Catalog){
 const m=validateMatch(input,catalog);
 if(m.voided||matches.some(x=>x.id===m.id)||matches.length>=500)throw Error("No se puede crear la conciliación.");
 if(matches.some(x=>!x.voided&&x.account===m.account&&x.date===m.date&&x.reference.toLocaleLowerCase("es")===m.reference.toLocaleLowerCase("es")))throw Error("La referencia ya está conciliada en esa cuenta y fecha.");
 const reversed=new Set(rows.flatMap(r=>r.reversalOf?[r.reversalOf]:[]));
 for(const a of m.allocations){
  const row=rows.find(r=>r.id===a.movement);
  if(!row||row.kind==="opening"||row.kind==="reversal"||reversed.has(row.id)||row.date>m.date||Math.sign(accountMovement(row,m.account))!==Math.sign(m.amount)||available(row,m.account,matches)<a.minor)throw Error("Movimiento no disponible o importe conciliado superior al pendiente.");
 }
 return [...matches,m];
}
export function decodeOperations(raw:string|null,catalog:Catalog):Operations{
 if(raw===null)return emptyOperations;
 const parsed=JSON.parse(raw) as Operations;
 if(!parsed||!Array.isArray(parsed.rules)||!Array.isArray(parsed.matches)||parsed.rules.length>100||parsed.matches.length>500)throw Error("Registro de control inválido.");
 const rules=parsed.rules.map(r=>validateRule(r,catalog,true)),matches=parsed.matches.map(m=>validateMatch(m,catalog));
 if(new Set(rules.map(r=>r.id)).size!==rules.length||new Set(matches.map(m=>m.id)).size!==matches.length)throw Error("Identificadores duplicados.");
 const statements=decodeStatementLines(parsed.statements,catalog,matches);
 return {rules,matches,...(statements.length?{statements}:{})};
}
export function nativeCurrency(catalog:Catalog,id:string){return currencyOf(catalog.accounts.find(a=>a.id===id)??catalog.accounts[0]);}
