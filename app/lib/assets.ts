import {currencyOf,parseCents,parseOpening,validDate,seedOpening,type Catalog} from "./catalog.ts";
import {maxMinor} from "./currency.ts";
import {openingEntries,type Entry,type Posting} from "./ledger.ts";
import {movements} from "./demo.ts";

export const assetTypes={vehicle:"Vehículo",building:"Edificación",land:"Terreno",equipment:"Equipo",deposit:"Depósito a plazo",investment:"Inversión",crypto:"Criptoactivo",other:"Otro bien"} as const;
export type AssetType=keyof typeof assetTypes;
export type AssetAction="open"|"depreciate"|"sell"|"writeoff"|"yield";
export const assetActions:Record<AssetAction,string>={open:"Alta patrimonial",depreciate:"Depreciación",sell:"Venta de activo",writeoff:"Baja patrimonial",yield:"Rendimiento cobrado"};
export type AssetTerms={type:AssetType;cost:number;salvage:number;months:number;source:"purchase"|"existing";restriction:string;lot?:{units:number;reference:string}};
export type AssetMeta={id:string;name:string;action:AssetAction;value:number;terms?:AssetTerms;sale?:{units:number;cost:number;fee:number;reference:string};reason?:string};
export type AssetExit={units?:number;fee?:number;reference:string};
export type Valuation={id:string;asset:string;date:string;value:number;note:string;units?:number};
const p=(account:string,debit:number,credit:number):Posting=>({account,debit,credit});
const gross=(id:string)=>"Activo:Bien:"+id, contra=(id:string)=>"Activo:Depreciación:"+id;
const minor=(n:unknown):n is number=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0&&n<=maxMinor;
const checkId=(id:string)=>{if(typeof id!=="string"||!id.startsWith("local-")||id.length>100)throw Error("Identificador inválido.");};
const checkDate=(date:string,today:string)=>{if(!validDate(date)||date>today)throw Error("Fecha inválida o futura.");};
const safe=(s:string,max:number)=>{if(typeof s!=="string"||s.length>max)throw Error("Texto inválido.");return s.trim();};
function cash(account:string,date:string,catalog:Catalog,history:boolean){const a=catalog.accounts.find(a=>a.id===account);if(!a||(!history&&a.archived)||currencyOf(a)!=="PEN"||date<a.openingDate)throw Error("Selecciona una cuenta PEN habilitada en la fecha.");return a.id;}
export function buildAssetOpening(id:string,date:string,name:string,account:string,terms:AssetTerms,catalog:Catalog,today:string,history=false):Entry{
 checkId(id);checkDate(date,today);name=safe(name,65);const {type,cost,salvage,months,source}=terms, restriction=safe(terms.restriction,160);
 if(!name||!Object.hasOwn(assetTypes,type)||!minor(cost)||!cost||!minor(salvage)||salvage>cost||!Number.isInteger(months)||months<0||months>600||(!months&&salvage)||(["land","deposit","investment","crypto"].includes(type)&&months>0)||!["purchase","existing"].includes(source))throw Error("Revisa costo, tipo, valor residual y vida útil (0 a 600 meses).");
 const lot=terms.lot;if(lot&&(!["investment","crypto"].includes(type)||!Number.isSafeInteger(lot.units)||lot.units<1||lot.units>1000000||!safe(lot.reference,80)))throw Error("Indica unidades enteras y referencia del lote de inversión.");
 const target=source==="purchase"?cash(account,date,catalog,history):id;
 return {id,date,label:name,category:assetActions.open,account:target,amount:cost,kind:"transfer",asset:{id,name,action:"open",value:cost,terms:{type,cost,salvage,months,source,restriction,...(lot?{lot:{units:lot.units,reference:lot.reference.trim()}}:{})}},postings:[p(gross(id),cost,0),p(source==="purchase"?"Activo:"+target:"Patrimonio:Bien inicial",0,cost)]};
}
export function activeAssets(entries:Entry[],date="2099-12-31"){const rows=entries.filter(e=>e.date<=date),reversed=new Set(rows.flatMap(e=>e.reversalOf?[e.reversalOf]:[]));return rows.filter(e=>e.asset&&e.kind!=="reversal"&&!reversed.has(e.id));}
export function assetState(id:string,entries:Entry[],date="2099-12-31"){
 const events=activeAssets(entries,date).filter(e=>e.asset!.id===id),open=events.find(e=>e.asset!.action==="open");if(!open?.asset?.terms)return null;
 const terms=open.asset.terms, depreciation=events.filter(e=>e.asset!.action==="depreciate").reduce((n,e)=>n+e.asset!.value,0),sales=events.filter(e=>e.asset!.action==="sell"),soldUnits=sales.reduce((n,e)=>n+(e.asset!.sale?.units??0),0),units=terms.lot?terms.lot.units-soldUnits:0,recovered=terms.lot?sales.reduce((n,e)=>n+(e.asset!.sale?.cost??0),0):0,disposal=events.find(e=>e.asset!.action==="writeoff"||e.asset!.action==="sell"&&(!terms.lot||units===0)),income=events.filter(e=>e.asset!.action==="yield").reduce((n,e)=>n+e.asset!.value,0);
 return {id,name:open.asset.name,open,terms,events,depreciation,book:terms.cost-depreciation-recovered,units,recovered,sales,disposal,income,latest:events[0]};
}
export function elapsedMonths(start:string,end:string){const [y,m,d]=start.split("-").map(Number),[ey,em,ed]=end.split("-").map(Number),last=new Date(Date.UTC(ey,em,0)).getUTCDate();return Math.max(0,(ey-y)*12+em-m-(ed<Math.min(d,last)?1:0));}
export function depreciationTarget(terms:AssetTerms,start:string,date:string){return terms.months?Number(BigInt(terms.cost-terms.salvage)*BigInt(Math.min(terms.months,elapsedMonths(start,date)))/BigInt(terms.months)):0;}
export function buildAssetEvent(id:string,assetId:string,action:Exclude<AssetAction,"open">,date:string,account:string,amount:string,entries:Entry[],catalog:Catalog,today:string,history=false,exit?:AssetExit):Entry{
 checkId(id);checkDate(date,today);const s=assetState(assetId,entries);if(!s||s.disposal||date<s.latest.date)throw Error("Activo no disponible o fecha anterior a su última operación.");
 const {name,book,depreciation,terms}=s;let sale:AssetMeta["sale"],reason:string|undefined;let value=0,postings:Posting[]=[],kind:Entry["kind"]="transfer",target=assetId,display=0;
 if(action==="depreciate"){value=depreciationTarget(terms,s.open.date,date)-depreciation;if(value<=0)throw Error("No hay nueva depreciación mensual pendiente.");postings=[p("Gasto:Depreciación",value,0),p(contra(assetId),0,value)];kind="expense";display=-value;}
 else if(action==="yield"){if(!["deposit","investment","crypto"].includes(terms.type))throw Error("El rendimiento se registra solo en inversiones.");value=parseCents(amount);target=cash(account,date,catalog,history);postings=[p("Activo:"+target,value,0),p("Ingreso:Rendimiento de inversiones",0,value)];kind="income";display=value;}
 else if(action==="sell"||action==="writeoff"){
  if(exit){reason=safe(exit.reference,80);if(!reason)throw Error("Indica motivo o referencia del retiro.");}
  if(terms.lot){
   if(action==="writeoff")throw Error("La baja sin venta de lotes requiere una política específica.");
   if(!exit||!Number.isSafeInteger(exit.units)||exit.units!<1||exit.units!>s.units)throw Error("La cantidad debe ser entera y no superar las unidades disponibles.");
   const qty=exit.units!,fee=exit.fee??0;
   value=parseCents(amount);if(!minor(fee)||fee>=value)throw Error("La comisión debe ser inferior al precio de venta.");
   const totalSold=terms.lot.units-s.units+qty;
   const cost=Number(BigInt(terms.cost)*BigInt(totalSold)/BigInt(terms.lot.units))-s.recovered;
   target=cash(account,date,catalog,history);sale={units:qty,cost,fee,reference:reason!};reason=undefined;
   postings=[p("Activo:"+target,value-fee,0),p("Ingreso:Venta de inversiones",0,value),...(cost?[p("Gasto:Costo de inversión vendida",cost,0),p(gross(assetId),0,cost)]:[]),...(fee?[p("Gasto:Comisión de venta patrimonial",fee,0)]:[])];display=value-fee;
  }else{
   if(action==="sell"){value=parseCents(amount);target=cash(account,date,catalog,history);const fee=exit?.fee??0;if(!minor(fee)||fee>=value)throw Error("La comisión debe ser inferior al precio de venta.");postings.push(p("Activo:"+target,value-fee,0));if(exit){sale={units:1,cost:book,fee,reference:reason!};reason=undefined;}if(fee)postings.push(p("Gasto:Comisión de venta patrimonial",fee,0));}
   if(depreciation)postings.push(p(contra(assetId),depreciation,0));
   if(value<book)postings.push(p("Gasto:Pérdida por baja o venta",book-value,0));else if(value>book)postings.push(p("Ingreso:Ganancia por venta",0,value-book));
   postings.push(p(gross(assetId),0,terms.cost));display=action==="sell"?value-(sale?.fee??0):-book;kind=action==="writeoff"?"expense":"transfer";
  }
 }else throw Error("Operación inválida.");
 return {id,date,label:assetActions[action]+": "+name,category:assetActions[action],account:target,amount:display,kind,asset:{id:assetId,name,action,value,...(sale?{sale}:{}),...(reason?{reason}:{})},postings};
}
export function reverseAssetEntry(original:Entry,id:string,entries:Entry[]):Entry{
 checkId(id);if(!original.asset||original.kind==="reversal"||id===original.id||assetState(original.asset.id,entries)?.latest.id!==original.id)throw Error("Solo se puede revertir la última operación vigente de este activo.");
 return {...original,id,kind:"reversal",label:"Reversión: "+original.label.slice(0,89),reversalOf:original.id,amount:-original.amount,postings:original.postings.map(x=>p(x.account,x.credit,x.debit))};
}
export function rebuildAssetEvent(x:Partial<Entry>,entries:Entry[],catalog:Catalog):Entry{
 if(!x.asset||!x.id||!x.date||!x.account||!x.label)throw Error("Activo inválido.");
 let e:Entry;const m=x.asset;
 if(x.kind==="reversal"){const original=entries.find(e=>e.id===x.reversalOf);if(!original)throw Error("Original ausente.");e=reverseAssetEntry(original,x.id,entries);}
 else if(m.action==="open"&&m.terms)e=buildAssetOpening(x.id,x.date,m.name,x.account,m.terms,catalog,"2099-12-31",true);
 else if(m.action!=="open")e=buildAssetEvent(x.id,m.id,m.action,x.date,x.account,(m.value/100).toFixed(2),entries,catalog,"2099-12-31",true,m.sale?{units:m.sale.units,fee:m.sale.fee,reference:m.sale.reference}:m.reason?{reference:m.reason}:undefined);
 else throw Error("Alta inválida.");
 if(JSON.stringify(e.asset)!==JSON.stringify(m)||e.amount!==x.amount||e.kind!==x.kind||e.account!==x.account||e.date!==x.date||e.label!==x.label||e.category!==x.category||JSON.stringify(e.postings)!==JSON.stringify(x.postings))throw Error("Asiento patrimonial inconsistente.");
 return e;
}
export function decodeValuations(raw:string|null):Valuation[]{if(!raw)return [];const x:unknown=JSON.parse(raw);if(!Array.isArray(x)||x.length>1000)throw Error("Valoraciones dañadas.");const seen=new Set<string>();for(const v of x){if(!v||typeof v.id!=="string"||!v.id.startsWith("local-")||v.id.length>100||seen.has(v.id)||typeof v.asset!=="string"||!v.asset.startsWith("local-")||!validDate(v.date)||!minor(v.value)||typeof v.note!=="string"||v.note.length>160||(v.units!==undefined&&(!Number.isSafeInteger(v.units)||v.units<1||v.units>1000000)))throw Error("Valoración dañada.");seen.add(v.id);}return x;}
export function addValuation(values:Valuation[],entries:Entry[],v:Valuation,today:string){checkId(v.id);checkDate(v.date,today);const s=assetState(v.asset,entries);if(!s||s.disposal||v.date<s.open.date||!minor(v.value)||values.length>=1000||values.some(x=>x.id===v.id))throw Error("Valoración inválida o activo no vigente.");const note=safe(v.note,160);if(!note)throw Error("Indica la fuente o referencia de la valoración.");const at=assetState(v.asset,entries,v.date);if(!at||at.disposal)throw Error("El activo no estaba vigente en esa fecha.");return [{...v,note,...(at.terms.lot?{units:at.units}:{})},...values];}
export function latestValuation(values:Valuation[],id:string,date:string,units?:number){return values.filter(v=>v.asset===id&&v.date<=date&&v.units===units).sort((a,b)=>b.date.localeCompare(a.date))[0];}
export function netWorth(entries:Entry[],catalog:Catalog,seeded:boolean,date:string,values:Valuation[]){
 const totals=new Map<string,number>();const add=(a:string,n:number)=>totals.set(a,(totals.get(a)??0)+n);
 if(seeded){if(date>="2026-11-01")for(const [a,n] of Object.entries(seedOpening))add("Activo:"+a,n);for(const m of movements)if(m.date<=date)add("Activo:"+m.account,m.amount);}
 for(const e of [...openingEntries(catalog),...entries])if(e.date<=date)for(const p of e.postings)add(p.account,p.debit-p.credit);
 let liquidity=0,overdraft=0,receivables=0,debts=0;
 for(const a of catalog.accounts){const n=totals.get("Activo:"+a.id)??0;liquidity+=Math.max(n,0);overdraft+=Math.max(-n,0);}
 for(const [a,n] of totals){if(a.startsWith("Activo:Préstamo:")||a.startsWith("Activo:Comercial:")||a.startsWith("Activo:Honorarios:"))receivables+=n;else if(a.startsWith("Pasivo:"))debts-=n;}
 let book=0,market=0,marked=0;
 for(const open of activeAssets(entries,date).filter(e=>e.asset!.action==="open")){const s=assetState(open.id,entries,date)!;if(s.disposal)continue;book+=s.book;const v=latestValuation(values,s.id,date,s.terms.lot?s.units:undefined);market+=v?.value??s.book;if(v)marked++;}
 const inventory=totals.get("Activo:Inventario comercial")??0;
 const taxCredits=totals.get("Activo:Retenciones cuarta")??0;
 const assets=liquidity+receivables+book+inventory+taxCredits,liabilities=debts+overdraft;
 return {liquidity,overdraft,inventory,taxCredits,receivables,debts,book,market,marked,assets,liabilities,net:assets-liabilities,estimated:assets-liabilities+market-book};
}
export const valuationAmount=parseOpening;
