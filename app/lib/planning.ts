// E06-A: non-posting budget and goal subledger, native currency reservations.
// Reservation events earmark existing liquidity; they never create accounting entries.
import {currencyOf,validDate,seedOpening,type Catalog} from "./catalog.ts";
import {maxMinor,type Currency} from "./currency.ts";
import {movements,movementExpense,type DemoMovement} from "./demo.ts";
import {accountMovement} from "./operations.ts";
export type Budget={id:string;period:string;category:string;limit:number;threshold:number;active:boolean;date:string};
export type Goal={id:string;name:string;kind:"goal"|"emergency";account:string;target:number;created:string;deadline:string;frequency:"flexible"|"weekly"|"monthly";contribution:number;archived:boolean};
export type Reserve={id:string;date:string;amount:number;from?:string;to?:string};
export type Planning={budgets:Budget[];goals:Goal[];reserves:Reserve[]};
export const emptyPlanning:Planning={budgets:[],goals:[],reserves:[]};
const idValid=(id:unknown)=>typeof id==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id);
const minor=(n:unknown,min=1)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=min&&n<=maxMinor;
export const periodValid=(s:string)=>typeof s==="string"&&(/^\d{4}$/.test(s)?s>="2026"&&s<="2099":/^\d{4}-\d{2}$/.test(s)&&validDate(s+"-01"));
export const matchesPeriod=(date:string,period:string)=>date.startsWith(period+"-");
const clean=(s:string)=>{if(typeof s!=="string"||s.trim().length<2||s.trim().length>64||/[\x00-\x1f\x7f]/.test(s))throw Error("Nombre inválido (2–64 caracteres).");return s.trim();};
function budgetValid(b:Budget,catalog:Catalog,history=false){
 const category=catalog.categories.find(c=>c.id===b.category);
 if(!idValid(b.id)||!periodValid(b.period)||!minor(b.limit)||!Number.isInteger(b.threshold)||b.threshold<1||b.threshold>100||typeof b.active!=="boolean"||!validDate(b.date)||b.category!=="*"&&(!category||category.type==="income"||!history&&category.archived))throw Error("Presupuesto inválido.");
 return {id:b.id,period:b.period,category:b.category,limit:b.limit,threshold:b.threshold,active:b.active,date:b.date};
}
export function currentBudgets(data:Planning){const m=new Map<string,Budget>();for(const b of data.budgets)m.set(b.id,b);return [...m.values()];}
export function saveBudget(data:Planning,raw:Budget,catalog:Catalog,history=false):Planning{
 const all=currentBudgets(data),old=all.find(x=>x.id===raw.id),b=budgetValid(raw,catalog,history||!!old);
 if(data.budgets.length>=1000||all.some(x=>x.id!==b.id&&x.period===b.period&&x.category===b.category)||old&&(old.period!==b.period||old.category!==b.category||old.date>b.date))throw Error("Ya existe un presupuesto para ese periodo y categoría, o la revisión no es válida.");
 return {...data,budgets:[...data.budgets,b]};
}
export function spendFor(period:string,category:string,entries:readonly DemoMovement[],catalog:Catalog,seeded:boolean){
 const all=[...entries,...(seeded?movements:[])],reversed=new Set(all.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));
 const has=(id:string)=>category==="*"||id===category||catalog.categories.some(c=>c.id===id&&c.parentId===category);
 return all.filter(e=>matchesPeriod(e.date,period)&&e.kind!=="reversal"&&e.kind!=="opening"&&!reversed.has(e.id)).reduce((n,e)=>n+(category==="*"?movementExpense(e):e.postings?e.postings.filter(p=>p.account.startsWith("Gasto:")&&has(p.account.slice(6))).reduce((s,p)=>s+p.debit-p.credit,0):has(e.category)?movementExpense(e):0),0);
}
export function budgetStatus(b:Budget,spent:number){const percent=spent/b.limit*100;return {spent,percent,remaining:b.limit-spent,status:spent>b.limit?"exceeded":spent===b.limit?"limit":percent>=b.threshold?"warning":"ok"} as const;}
function goalValid(g:Goal,catalog:Catalog,history=false){
 const a=catalog.accounts.find(x=>x.id===g.account);
 if(!idValid(g.id)||!["goal","emergency"].includes(g.kind)||!a||!history&&a.archived||!minor(g.target)||!validDate(g.created)||g.created<a.openingDate||!validDate(g.deadline)||g.deadline<g.created||!["flexible","weekly","monthly"].includes(g.frequency)||!minor(g.contribution,0)||g.contribution>g.target||typeof g.archived!=="boolean")throw Error("Datos de meta inválidos.");
 if(g.frequency!=="flexible"&&g.contribution===0)throw Error("Indica el aporte programado.");
 return {...g,name:clean(g.name)};
}
export function goalReserved(data:Planning,id:string){return data.reserves.reduce((n,e)=>n+(e.to===id?e.amount:0)-(e.from===id?e.amount:0),0);}
export function accountReserved(data:Planning,account:string){return data.goals.filter(g=>g.account===account).reduce((n,g)=>n+goalReserved(data,g.id),0);}
export function saveGoal(data:Planning,raw:Goal,catalog:Catalog,history=false):Planning{
 const old=data.goals.find(x=>x.id===raw.id),g=goalValid(raw,catalog,history||!!old),reserved=goalReserved(data,g.id);
 if(!old&&data.goals.length>=100||old&&(old.account!==g.account||old.created!==g.created)||g.target<reserved||g.archived&&reserved!==0||data.goals.some(x=>x.id!==g.id&&x.name.toLocaleLowerCase("es")===g.name.toLocaleLowerCase("es")))throw Error("Meta duplicada o inválida. Conserva la cuenta original y libera reservas antes de archivar.");
 return {...data,goals:old?data.goals.map(x=>x.id===g.id?g:x):[...data.goals,g]};
}
export function actualBalance(account:string,date:string,entries:readonly DemoMovement[],catalog:Catalog,seeded:boolean){
 const a=catalog.accounts.find(x=>x.id===account);if(!a||a.openingDate>date)return 0;
 return a.opening+(seeded?(seedOpening[account]??0):0)+[...entries,...(seeded?movements:[])].filter(e=>e.date<=date).reduce((n,e)=>n+accountMovement(e,account),0);
}
function applyReserve(data:Planning,r:Reserve,catalog:Catalog,entries:readonly DemoMovement[],seeded:boolean,history=false):Planning{
 const from=data.goals.find(g=>g.id===r.from),to=data.goals.find(g=>g.id===r.to);
 if(!idValid(r.id)||data.reserves.some(e=>e.id===r.id)||data.reserves.length>=1500||!validDate(r.date)||!minor(r.amount)||!from&&!to||r.from&&!from||r.to&&!to||from&&to&&(from.id===to.id||from.account!==to.account)||from&&from.created>r.date||to&&to.created>r.date||(!history&&(from?.archived||to?.archived))||data.reserves.at(-1)&&data.reserves.at(-1)!.date>r.date)throw Error("Movimiento de reserva inválido.");
 if(from&&goalReserved(data,from.id)<r.amount)throw Error("No puedes liberar más de lo reservado.");
 // Historical reservations may exceed a later edited target temporarily; final state is checked below.
 if(!history&&to&&goalReserved(data,to.id)+r.amount>to.target)throw Error("El aporte supera el objetivo de la meta.");
 if(!history&&!from&&to){const a=catalog.accounts.find(a=>a.id===to.account);if(!a||a.archived||actualBalance(to.account,r.date,entries,catalog,seeded)-accountReserved(data,to.account)<r.amount)throw Error("Saldo disponible insuficiente para reservar.");}
 return {...data,reserves:[...data.reserves,{id:r.id,date:r.date,amount:r.amount,...(from?{from:from.id}:{}),...(to?{to:to.id}:{})}]};
}
export function reserveFunds(data:Planning,r:Reserve,catalog:Catalog,entries:readonly DemoMovement[],seeded:boolean){return applyReserve(data,r,catalog,entries,seeded);}
export function decodePlanning(raw:string|null,catalog:Catalog):Planning{
 if(raw===null)return emptyPlanning;
 const x=JSON.parse(raw) as Planning;
 if(!x||!Array.isArray(x.budgets)||!Array.isArray(x.goals)||!Array.isArray(x.reserves))throw Error("Registro de planificación inválido.");
 let data:Planning=emptyPlanning;
 for(const b of x.budgets)data=saveBudget(data,b,catalog,true);
 for(const g of x.goals){if(data.goals.some(old=>old.id===g.id))throw Error("Meta duplicada.");data=saveGoal(data,g,catalog,true);}
 for(const r of x.reserves)data=applyReserve(data,r,catalog,[],false,true);
 for(const g of data.goals)if(goalReserved(data,g.id)>g.target||g.archived&&goalReserved(data,g.id)>0)throw Error("Reservas inconsistentes.");
 return data;
}
export function goalCurrency(goal:Goal,catalog:Catalog):Currency{return currencyOf(catalog.accounts.find(a=>a.id===goal.account)!);}
