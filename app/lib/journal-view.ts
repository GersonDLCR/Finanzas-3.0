import {movementIncome,movementExpense,type DemoMovement} from "./demo.ts";
import type {MovementInput} from "./ledger.ts";
import type {ItemInput} from "./movement-detail.ts";
/** Views of the existing ledger, never a new financial calculation. */
export type ResultScope="all"|"income"|"expense"|"net";
export const resultScopeLabels:Record<ResultScope,string>={all:"Todas las operaciones",income:"Aportes a ingresos",expense:"Aportes a gastos",net:"Aportes al resultado"};
export function resultRows(rows:DemoMovement[],operatingRows:DemoMovement[],scope:ResultScope){
 if(scope==="all")return rows;
 return operatingRows.filter(r=>scope==="income"?movementIncome(r)!==0:scope==="expense"?movementExpense(r)!==0:movementIncome(r)!==0||movementExpense(r)!==0);
}
export function pageOf<T>(rows:T[],page:number,size=25){
 const pages=Math.max(1,Math.ceil(rows.length/size));const current=Math.min(pages,Math.max(1,page));
 return {current,pages,start:rows.length?(current-1)*size+1:0,end:Math.min(rows.length,current*size),rows:rows.slice((current-1)*size,current*size)};
}
export function readMovementForm(d:FormData,type:MovementInput["type"]):MovementInput{
 const items=type!=="transfer"&&d.get("hasItems")==="on"?d.getAll("itemName").map((name,i)=>({name:String(name),type:String(d.getAll("itemType")[i]) as ItemInput["type"],quantity:String(d.getAll("itemQuantity")[i]),unitPrice:String(d.getAll("itemPrice")[i]),discount:String(d.getAll("itemDiscount")[i]??""),surcharge:String(d.getAll("itemSurcharge")[i]??"")})):undefined;
 const split=type!=="transfer"&&d.get("splitMode")==="on";
 const splits=split?d.getAll("splitAccount").map((account,i)=>({account:String(account),amount:String(d.getAll("splitAmount")[i]??""),rate:String(d.getAll("splitRate")[i]??"")})):undefined;
 const v=(key:string)=>String(d.get(key)??"");
 return {items,splits,...(type==="transfer"&&d.get("hasFee")==="on"?{fee:{account:v("feeAccount"),category:v("feeCategory"),amount:v("feeAmount")}}:{}),rate:v("rate"),destinationAmount:v("destinationAmount"),exchangeValue:v("exchangeValue"),date:v("date"),label:v("label"),category:v("category"),account:v("account"),destination:v("destination"),amount:v("amount"),type};
}

/** Match exact selected category IDs and direct subcategories; a row is never duplicated. */
export function matchesJournalCategories(row:DemoMovement,selected:readonly string[],catalog:import("./catalog.ts").Catalog){
 if(!selected.length)return true;
 const candidates=new Set([row.category,...(row.postings??[]).filter(p=>p.account.startsWith("Ingreso:")||p.account.startsWith("Gasto:")).map(p=>p.account.slice(p.account.indexOf(":")+1))]);
 return [...candidates].some(id=>selected.includes(id)||catalog.categories.some(c=>c.id===id&&c.parentId!==null&&selected.includes(c.parentId)));
}
