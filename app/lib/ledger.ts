// Local demonstration: exact PEN cents, immutable entries and compensating reversals.
import {defaultCatalog,parseCents,validDate,type Catalog} from "./catalog.ts";
export {accountNames,categoryNames,parseCents,validDate} from "./catalog.ts";
export type Posting = { account: string; debit: number; credit: number };
export type EntryKind = "income"|"expense"|"transfer"|"reversal"|"opening";
export type Entry = { id: string; date: string; label: string; category: string; account: string; amount: number; kind: EntryKind; destination?: string; reversalOf?: string; postings: [Posting, Posting] };
export type MovementInput = { date: string; label: string; category: string; account: string; amount: string; type: "income"|"expense"|"transfer"; destination?: string };

const posting=(account:string,debit:number,credit:number):Posting=>({account,debit,credit});
export function buildEntry(input:MovementInput,id:string,catalog:Catalog=defaultCatalog,history=false):Entry{
 const label=input.label.trim();
 if(!id||id.length>100||!label||label.length>100)throw new Error("Escribe un concepto de 1 a 100 caracteres.");
 if(!validDate(input.date))throw new Error("Selecciona una fecha válida desde noviembre de 2026.");
 const source=catalog.accounts.find(a=>a.id===input.account);
 if(!source||(!history&&source.archived)||input.date<source.openingDate)throw new Error("Selecciona una cuenta activa y una fecha igual o posterior a su apertura.");
 const account=source.id,cents=parseCents(input.amount);
 const common={id,date:input.date,label,account};
 if(input.type==="transfer"){
  const target=catalog.accounts.find(a=>a.id===input.destination);
  if(!target||(!history&&target.archived)||target.id===account||input.date<target.openingDate)throw new Error("Selecciona una cuenta de destino distinta a la de origen y abierta en esa fecha.");
  const destination=target.id;
  return {...common,kind:"transfer",category:"Transferencia",destination,amount:cents,postings:[posting("Activo:"+account,0,cents),posting("Activo:"+destination,cents,0)]};
 }
 if(input.type!=="income"&&input.type!=="expense")throw new Error("Tipo de movimiento inválido.");
 const c=catalog.categories.find(a=>a.id===input.category);
 if(!c||(!history&&c.archived)||(c.type!=="both"&&c.type!==input.type))throw new Error("Selecciona una categoría activa y compatible.");
 const income=input.type==="income",category=c.id;
 return {...common,kind:input.type,category,amount:income?cents:-cents,postings:[posting("Activo:"+account,income?cents:0,income?0:cents),posting((income?"Ingreso:":"Gasto:")+category,income?0:cents,income?cents:0)]};
}
export function isBalanced(entry:Entry){
 return entry.postings.length===2&&entry.postings.every(p=>Number.isSafeInteger(p.debit)&&Number.isSafeInteger(p.credit)&&p.debit>=0&&p.credit>=0&&(p.debit===0)!==(p.credit===0))&&entry.postings.reduce((sum,p)=>sum+p.debit-p.credit,0)===0;
}
// The demo reverses on the original date to preserve period reporting. An original
// is retained; production needs posting dates, period locks and authenticated audit.
export function buildReversal(original:Entry,id:string,entries:Entry[]):Entry{
 if(!id.startsWith("local-")||id.length>100||id===original.id)throw new Error("Identificador inválido.");
 if((original.kind==="reversal"||original.kind==="opening")||!original.id.startsWith("local-")||!isBalanced(original))throw new Error("Solo se pueden revertir movimientos locales originales.");
 if(entries.some(e=>e.reversalOf===original.id))throw new Error("Este movimiento ya fue revertido.");
 return {...original,id,kind:"reversal",label:"Reversión: "+original.label.slice(0,89),reversalOf:original.id,amount:original.destination?original.amount:-original.amount,account:original.destination??original.account,destination:original.destination?original.account:undefined,postings:original.postings.map(p=>posting(p.account,p.credit,p.debit)) as [Posting,Posting]};
}
export function decodeEntries(raw:string|null,catalog:Catalog=defaultCatalog):Entry[]{
 if(!raw)return [];
 try{
  const parsed:unknown=JSON.parse(raw);
  if(!Array.isArray(parsed)||parsed.length>1000)return [];
  const originals=new Map<string,Entry>(), reversals=new Map<string,Entry>();
  // Reconstruct validated postings; preserve v1 entries that did not have a kind.
  for(const item of parsed){
   if(!item||typeof item!=="object")continue;
   const x=item as Partial<Entry>;
   if(typeof x.id!=="string"||!x.id.startsWith("local-")||originals.has(x.id)||x.kind==="reversal"||typeof x.date!=="string"||typeof x.label!=="string"||typeof x.category!=="string"||typeof x.account!=="string"||typeof x.amount!=="number"||!Number.isSafeInteger(x.amount)||x.amount===0)continue;
   if(x.kind!==undefined&&x.kind!=="income"&&x.kind!=="expense"&&x.kind!=="transfer")continue;
   const type=x.kind??(x.amount>0?"income":"expense");
   if((type==="expense")!==(x.amount<0))continue;
   try{originals.set(x.id,buildEntry({date:x.date,label:x.label,category:x.category,account:x.account,amount:(Math.abs(x.amount)/100).toFixed(2),type,destination:x.destination},x.id,catalog,true));}catch{continue;}
  }
  for(const item of parsed){
   if(!item||typeof item!=="object")continue;
   const x=item as Partial<Entry>;
   if(x.kind!=="reversal"||typeof x.id!=="string"||typeof x.reversalOf!=="string"||originals.has(x.id)||reversals.has(x.id))continue;
   const original=originals.get(x.reversalOf);
   if(!original)continue;
   try{reversals.set(x.id,buildReversal(original,x.id,[...reversals.values()]));}catch{continue;}
  }
  const seen=new Set<string>();
  return parsed.flatMap(item=>{const id=item?.id;if(typeof id!=="string"||seen.has(id))return [];const entry=originals.get(id)??reversals.get(id);if(!entry)return [];seen.add(id);return [entry];});
 }catch{return [];}
}

// A customized account opening is derived from immutable catalog metadata. No separate
// write or entry can double-count it. Legacy fixture openings remain separate.
export function openingEntries(catalog:Catalog):Entry[]{
 return catalog.accounts.filter(a=>a.opening>0).map(a=>({id:"opening-"+a.id,date:a.openingDate,label:"Saldo inicial: "+a.name,category:"Apertura",account:a.id,amount:a.opening,kind:"opening",postings:[posting("Activo:"+a.id,a.opening,0),posting("Patrimonio:Saldo inicial",0,a.opening)]}));
}
