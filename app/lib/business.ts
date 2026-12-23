// E09: perpetual inventory with moving weighted average; PEN integer cents.
import {currencyOf,validDate,type Catalog} from "./catalog.ts";
import {maxMinor} from "./currency.ts";
import {isBalanced,type Entry,type Posting} from "./ledger.ts";
export type Product={id:string;sku:string;name:string;kind:"product"|"service";unit:string;minimum:number;price:number;archived:boolean};
export type Party={id:string;name:string;document:string;contact:string;role:"customer"|"supplier"|"both";archived:boolean};
export type BusinessStore={products:Product[];parties:Party[]};
export const emptyBusiness:BusinessStore={products:[],parties:[]};
export type Line={product:string;name:string;kind:Product["kind"];quantity:number;price:number};
export type Invoice={action:"purchase"|"sale";party:string;partyName:string;reference:string;due:string;lines:Line[];paid:number;account:string;category:string;costCategory:string};
export type Settlement={action:"settlement";invoice:string;paid:number;account:string;reference:string};
export type BusinessMeta=Invoice|Settlement;
const idOk=(v:unknown):v is string=>typeof v==="string"&&/^[a-z]+-[a-z0-9-]{1,90}$/.test(v);
const moneyOk=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0&&n<=maxMinor;
const qtyOk=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=1&&n<=100000;
function clean(v:unknown,max:number,required=true){if(typeof v!=="string"||v.length>max||required&&!v.trim()||/[\u0000-\u001f\u007f]/.test(v))throw Error("Texto inválido.");return v.trim();}
export function decodeBusiness(raw:string|null):BusinessStore{
 if(!raw)return emptyBusiness;const d=JSON.parse(raw) as BusinessStore;
 if(!d||!Array.isArray(d.products)||!Array.isArray(d.parties)||d.products.length>500||d.parties.length>500)throw Error("Catálogo comercial inválido.");
 const products=d.products.map(p=>{if(!idOk(p.id)||!["product","service"].includes(p.kind)||!Number.isInteger(p.minimum)||p.minimum<0||p.minimum>100000||p.kind==="service"&&p.minimum!==0||!moneyOk(p.price)||typeof p.archived!=="boolean")throw Error("Producto inválido.");return {...p,sku:clean(p.sku,32),name:clean(p.name,80),unit:clean(p.unit,20)};});
 const parties=d.parties.map(p=>{if(!idOk(p.id)||!["customer","supplier","both"].includes(p.role)||typeof p.archived!=="boolean")throw Error("Tercero inválido.");return {...p,name:clean(p.name,80),document:clean(p.document,20,false),contact:clean(p.contact,100,false)};});
 for(const rows of [products,parties])if(new Set(rows.map(p=>p.id)).size!==rows.length)throw Error("Identificador duplicado.");
 if(new Set(products.map(p=>p.sku.toLowerCase())).size!==products.length)throw Error("Código SKU duplicado.");
 const docs=parties.map(p=>p.document.toLowerCase()).filter(Boolean);if(new Set(docs).size!==docs.length)throw Error("Documento de tercero duplicado.");
 return {products,parties};
}
export function saveProduct(d:BusinessStore,p:Product){const old=d.products.find(x=>x.id===p.id);if(old&&old.kind!==p.kind)throw Error("No se permite cambiar el tipo de artículo.");return decodeBusiness(JSON.stringify({...d,products:old?d.products.map(x=>x.id===p.id?p:x):[p,...d.products]}));}
export function saveParty(d:BusinessStore,p:Party){return decodeBusiness(JSON.stringify({...d,parties:d.parties.some(x=>x.id===p.id)?d.parties.map(x=>x.id===p.id?p:x):[p,...d.parties]}));}
export const activeBusiness=(all:Entry[])=>{const reversed=new Set(all.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));return all.filter(e=>e.business&&e.kind!=="reversal"&&!reversed.has(e.id));};
export const invoiceTotal=(d:Invoice)=>d.lines.reduce((n,l)=>n+l.quantity*l.price,0);
export function outstanding(e:Entry,all:Entry[]){const d=e.business;if(!d||d.action==="settlement")return 0;return invoiceTotal(d)-d.paid-activeBusiness(all).reduce((n,x)=>n+(x.business?.action==="settlement"&&x.business.invoice===e.id?x.business.paid:0),0);}
export const stockAccount="Activo:Inventario comercial";
const receivable=(id:string)=>"Activo:Comercial:"+id;
const payable=(id:string)=>"Pasivo:Comercial:"+id;
export function stockState(all:Entry[]){
 const state=new Map<string,{quantity:number;value:number}>();
 for(const e of activeBusiness(all).slice().reverse()){const d=e.business!;if(d.action==="settlement")continue;
  for(const l of d.lines){if(l.kind!=="product")continue;const old=state.get(l.product)??{quantity:0,value:0};const cost=d.action==="purchase"?l.quantity*l.price:weightedCost(old,l.quantity);state.set(l.product,{quantity:old.quantity+(d.action==="purchase"?l.quantity:-l.quantity),value:old.value+(d.action==="purchase"?cost:-cost)});}
 }return state;
}
function weightedCost(s:{quantity:number;value:number},q:number){if(q>s.quantity||q<1)throw Error("Existencias insuficientes.");return Number((BigInt(s.value)*BigInt(q)+BigInt(Math.floor(s.quantity/2)))/BigInt(s.quantity));}
function account(c:Catalog,id:string,date:string,history:boolean){const a=c.accounts.find(a=>a.id===id);if(!a||currencyOf(a)!=="PEN"||!history&&a.archived||date<a.openingDate)throw Error("Selecciona una cuenta PEN válida.");}
function category(c:Catalog,id:string,type:"income"|"expense",history:boolean){const x=c.categories.find(x=>x.id===id);if(!x||!history&&x.archived||x.type!==type&&x.type!=="both")throw Error("Categoría incompatible.");}
function entry(id:string,date:string,label:string,category:string,account:string,amount:number,kind:Entry["kind"],business:BusinessMeta,postings:Posting[]):Entry{const e={id,date,label,category,account,amount,kind,business,postings};if(!isBalanced(e))throw Error("Asiento comercial inválido.");return e;}
const p=(account:string,debit:number,credit:number):Posting=>({account,debit,credit});
function validateDate(id:string,date:string,all:Entry[],today:string){if(!id.startsWith("local-")||!idOk(id)||!validDate(date)||date>today||all.some(e=>e.business&&e.date>date))throw Error("Registra documentos en orden cronológico y sin fechas futuras.");}
export function buildBusinessInvoice(id:string,date:string,d:Invoice,all:Entry[],c:Catalog,today:string,store?:BusinessStore,history=false):Entry{
 validateDate(id,date,all,today);
 if(!["purchase","sale"].includes(d.action)||!idOk(d.party)||!validDate(d.due)||d.due<date||!Array.isArray(d.lines)||!d.lines.length||d.lines.length>12||!moneyOk(d.paid))throw Error("Documento comercial inválido.");
 const partyName=clean(d.partyName,80),reference=clean(d.reference,40);
 if(activeBusiness(all).some(e=>e.business?.action===d.action&&e.business.party===d.party&&e.business.reference.toLowerCase()===reference.toLowerCase()))throw Error("Referencia duplicada para este tercero.");
 const purchase=d.action==="purchase",party=store?.parties.find(x=>x.id===d.party);
 if(store&&(!party||party.archived||party.name!==partyName||party.role!=="both"&&party.role!==(purchase?"supplier":"customer")))throw Error("Selecciona un tercero compatible.");
 category(c,d.category,purchase?"expense":"income",history);category(c,d.costCategory,"expense",history);
 const items=d.lines.map(l=>{if(!idOk(l.product)||!["product","service"].includes(l.kind)||!qtyOk(l.quantity)||!moneyOk(l.price)||l.price===0||!moneyOk(l.quantity*l.price))throw Error("Línea de documento inválida.");const name=clean(l.name,80),product=store?.products.find(x=>x.id===l.product);if(store&&(!product||product.archived||product.name!==name||product.kind!==l.kind))throw Error("Artículo no disponible.");return {...l,name};});
 if(new Set(items.map(l=>l.product)).size!==items.length)throw Error("No repitas artículos en el documento.");
 const total=invoiceTotal({...d,lines:items});if(!moneyOk(total)||total===0||d.paid>total)throw Error("Importe comercial inválido.");
 if(d.paid)account(c,d.account,date,history);else if(d.account)throw Error("Sin pago inicial no selecciones cuenta.");
 const inventory=stockState(all);let goods=0,service=0;
 for(const l of items){if(l.kind==="service"){service+=l.quantity*l.price;continue;}goods+=purchase?l.quantity*l.price:weightedCost(inventory.get(l.product)??{quantity:0,value:0},l.quantity);}
 const balance=total-d.paid,postings:Posting[]=[];
 if(purchase){if(goods)postings.push(p(stockAccount,goods,0));if(service)postings.push(p("Gasto:"+d.category,service,0));if(d.paid)postings.push(p("Activo:"+d.account,0,d.paid));if(balance)postings.push(p(payable(d.party),0,balance));}
 else{if(d.paid)postings.push(p("Activo:"+d.account,d.paid,0));if(balance)postings.push(p(receivable(d.party),balance,0));postings.push(p("Ingreso:"+d.category,0,total));if(goods)postings.push(p("Gasto:"+d.costCategory,goods,0),p(stockAccount,0,goods));}
 return entry(id,date,(purchase?"Compra ":"Venta ")+reference+" · "+partyName.slice(0,40),d.category,d.account||d.party,purchase?-total:total,purchase?"expense":"income",{...d,partyName,reference,lines:items},postings);
}
export function buildSettlement(id:string,date:string,d:Settlement,all:Entry[],c:Catalog,today:string,history=false){
 validateDate(id,date,all,today);const original=activeBusiness(all).find(e=>e.id===d.invoice),x=original?.business;
 if(!original||!x||x.action==="settlement"||!moneyOk(d.paid)||d.paid<=0||d.paid>outstanding(original,all)||date<original.date)throw Error("Pago o cobro excede el saldo pendiente.");
 account(c,d.account,date,history);const reference=clean(d.reference,40,false),purchase=x.action==="purchase";
 return entry(id,date,(purchase?"Pago ":"Cobro ")+x.reference,x.category,d.account,purchase?-d.paid:d.paid,"transfer",{...d,reference},purchase?[p(payable(x.party),d.paid,0),p("Activo:"+d.account,0,d.paid)]:[p("Activo:"+d.account,d.paid,0),p(receivable(x.party),0,d.paid)]);
}
export function reverseBusiness(id:string,original:Entry,all:Entry[]):Entry{
 if(!idOk(id)||!id.startsWith("local-")||activeBusiness(all)[0]?.id!==original.id||!original.business)throw Error("Revierte primero la última operación comercial vigente.");
 return {...original,id,kind:"reversal",reversalOf:original.id,label:"Reversión: "+original.label.slice(0,89),amount:-original.amount,postings:original.postings.map(x=>p(x.account,x.credit,x.debit))};
}
export function rebuildBusiness(raw:Entry,all:Entry[],c:Catalog){
 if(raw.kind==="reversal"){const original=all.find(e=>e.id===raw.reversalOf);if(!original)throw Error("Reversión huérfana.");return reverseBusiness(raw.id,original,all);}
 const d=raw.business!;const e=d.action==="settlement"?buildSettlement(raw.id,raw.date,d,all,c,raw.date,true):buildBusinessInvoice(raw.id,raw.date,d,all,c,raw.date,undefined,true);
 if(e.amount!==raw.amount||e.kind!==raw.kind||e.account!==raw.account||e.category!==raw.category)throw Error("Documento inconsistente.");
 return e;
}
export function businessSummary(all:Entry[],from:string,to:string){
 const active=activeBusiness(all),rows=active.filter(e=>e.date>=from&&e.date<=to),stock=stockState(all);
 const documents=active.filter(e=>e.business!.action!=="settlement");const receivable=documents.filter(e=>e.business!.action==="sale").reduce((n,e)=>n+outstanding(e,all),0),payable=documents.filter(e=>e.business!.action==="purchase").reduce((n,e)=>n+outstanding(e,all),0);
 const sales=rows.reduce((n,e)=>n+(e.business!.action==="sale"?e.amount:0),0),purchases=rows.reduce((n,e)=>n+(e.business!.action==="purchase"?-e.amount:0),0),cost=rows.reduce((n,e)=>n+e.postings.filter(p=>p.account.startsWith("Gasto:")).reduce((v,p)=>v+p.debit-p.credit,0),0);
 return {rows,documents,stock,receivable,payable,sales,purchases,cost,margin:sales-cost,inventory:[...stock.values()].reduce((n,s)=>n+s.value,0)};
}
