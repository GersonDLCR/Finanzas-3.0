import {openingEntries,type EntryKind,type Posting,type Leg,type TransferFee} from "./ledger.ts";
import {defaultCatalog,accountTypeLabels,seedOpening,currencyOf,type Catalog} from "./catalog.ts";
import {currencies,nativeMoney,type Currency} from "./currency.ts";
import type {Item} from "./movement-detail.ts";
import type {LoanMeta} from "./loans.ts";
import type {TaxMeta} from "./tax.ts";
import type {BusinessMeta} from "./business.ts";
import type {WorkMeta} from "./work.ts";
import type {VehicleExpense} from "./vehicles.ts";
import type {AssetMeta} from "./assets.ts";
import type {CardMeta} from "./cards.ts";
// E01 fixtures only. Amounts in cents of PEN; not a production ledger.
export type DemoMovement = { id: string; date: string; label: string; category: string; account: string; amount: number; kind?: EntryKind; destination?: string; reversalOf?: string; postings?: Posting[]; legs?: Leg[]; items?:Item[]; fee?:TransferFee; fxCost?:number; card?:CardMeta; loan?:LoanMeta; asset?:AssetMeta; vehicle?:VehicleExpense; work?:WorkMeta; business?:BusinessMeta; tax?:TaxMeta };
export const movements: DemoMovement[] = [
  { id: "m1", date: "2026-12-21", label: "Jornada de taxi", category: "Trabajo", account: "Efectivo", amount: 24500 },
  { id: "m2", date: "2026-12-21", label: "Abastecimiento GNV", category: "Transporte", account: "Efectivo", amount: -4500 },
  { id: "m3", date: "2026-12-19", label: "Servicios del hogar", category: "Hogar", account: "Cuenta bancaria", amount: -12500 },
  { id: "m4", date: "2026-12-18", label: "Servicio independiente", category: "Trabajo", account: "Cuenta bancaria", amount: 85000 },
  { id: "m5", date: "2026-12-17", label: "Mercado y alimentación", category: "Alimentación", account: "Billetera digital", amount: -5800 },
  { id: "m6", date: "2026-12-15", label: "Jornada de taxi", category: "Trabajo", account: "Efectivo", amount: 26000 },
  { id: "m7", date: "2026-12-12", label: "Mantenimiento preventivo", category: "Transporte", account: "Cuenta bancaria", amount: -26000 },
  { id: "m8", date: "2026-12-09", label: "Remuneración", category: "Trabajo", account: "Cuenta bancaria", amount: 185000 },
  { id: "m9", date: "2026-12-07", label: "Compras del hogar", category: "Hogar", account: "Cuenta bancaria", amount: -42500 },
  { id: "m10", date: "2026-12-03", label: "Alimentación", category: "Alimentación", account: "Billetera digital", amount: -2400 },
  { id: "m11", date: "2026-11-28", label: "Servicio independiente", category: "Trabajo", account: "Cuenta bancaria", amount: 80000 },
  { id: "m12", date: "2026-11-25", label: "Compras del hogar", category: "Hogar", account: "Cuenta bancaria", amount: -34000 },
  { id: "m13", date: "2026-11-15", label: "Jornada de taxi", category: "Trabajo", account: "Efectivo", amount: 48000 },
  { id: "m14", date: "2026-11-09", label: "Abastecimiento GNV", category: "Transporte", account: "Efectivo", amount: -14500 },
];
export const periods = [{value:"2026-12", label:"Diciembre 2026"},{value:"2026-11", label:"Noviembre 2026"}];
export const money=(cents:number,currency:Currency="PEN")=>nativeMoney(cents,currency);
export const movementIncome=(r:DemoMovement)=>(r.postings)?(r.postings??[]).filter(p=>p.account.startsWith("Ingreso:")).reduce((n,p)=>n+p.credit-p.debit,0):r.kind==="transfer"||r.kind==="opening"||r.kind==="reversal"?0:Math.max(0,r.amount);
export const movementExpense=(r:DemoMovement)=>(r.postings)?(r.postings??[]).filter(p=>p.account.startsWith("Gasto:")).reduce((n,p)=>n+p.debit-p.credit,0):r.kind==="transfer"||r.kind==="opening"||r.kind==="reversal"?0:Math.max(0,-r.amount);
export function effectiveRows(all:readonly DemoMovement[]){
 const originals=new Map(all.map(e=>[e.id,e]));
 const sameMonth=new Set(all.filter(e=>e.reversalOf&&originals.get(e.reversalOf)?.date.slice(0,7)===e.date.slice(0,7)).map(e=>e.reversalOf!));
 return all.filter(e=>e.kind!=="opening"&&!sameMonth.has(e.id)&&(!e.reversalOf||!sameMonth.has(e.reversalOf)));
}
export function summarize(month: string, extra: DemoMovement[] = [], seeded = true, catalog:Catalog=defaultCatalog,cutoff=month+"-31") {
  const all = [...extra, ...openingEntries(catalog), ...(seeded?movements:[])].filter(e=>e.date<=cutoff).sort((a,b)=>b.date.localeCompare(a.date));
  const rows = all.filter(row => row.date.startsWith(month));
  const reversedIds=new Set(all.flatMap(r=>r.reversalOf?[r.reversalOf]:[]));
  const operatingRows=effectiveRows(all).filter(r=>r.date.startsWith(month)&&(movementIncome(r)!==0||movementExpense(r)!==0));
  const income=operatingRows.reduce((n,r)=>n+movementIncome(r),0);
  const expense=operatingRows.reduce((n,r)=>n+movementExpense(r),0);
  const balances=catalog.accounts.filter(a=>a.openingDate<=cutoff).map(a=>({...a,currency:currencyOf(a),detail:accountTypeLabels[a.type]+" · "+currencyOf(a),color:a.type==="cash"?"mint":a.type==="bank"||a.type==="savings"?"blue":"amber",balance:(seeded&&cutoff>="2026-11-01"?(seedOpening[a.id]??0):0)+all.filter(m=>m.date.slice(0,7)<=month).reduce((n,m)=>n+(m.legs?m.legs.filter(l=>l.account===a.id).reduce((v,l)=>v+l.minor,0):m.postings?m.postings.filter(p=>p.account==="Activo:"+a.id).reduce((v,p)=>v+p.debit-p.credit,0):m.account===a.id?m.amount:0),0)}));
  const currencyBalances=currencies.map(currency=>({currency,balance:balances.filter(a=>a.currency===currency).reduce((n,a)=>n+a.balance,0)}));
  return { rows, operatingRows, reversedIds, income, expense, net:income-expense, balances, currencyBalances, balance:currencyBalances[0].balance };
}
export const roadmap = [
  ["E02","Núcleo financiero y seguridad","Organizaciones, permisos, partida doble y almacenamiento"],
  ["E03","Cuentas y movimientos","Categorías, transferencias, pagos mixtos y conciliación"],
  ["E04","Tarjetas de crédito","Consumos, cuotas, ciclos, pagos y beneficios"],
  ["E05","Deudas y préstamos","Cronogramas, mora, amortización y refinanciación"],
  ["E06","Planificación y patrimonio","Presupuestos, ahorros, metas, inversiones y activos"],
  ["E07","Vehículos","Combustible, documentos, mantenimiento y neumáticos"],
  ["E08","Trabajo y taxi","Jornadas, comisiones, bonos y rentabilidad"],
  ["E09","Negocios","Compras, ventas, inventario y terceros"],
  ["E10","Tributación","SUNAT, honorarios y comprobantes"],
  ["E11","Calendario y reportes","Alertas, documentos y exportaciones"],
  ["E12","Calidad y seguridad","Pruebas, recuperación y manual de usuario"],
];
