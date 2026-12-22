// Local demonstration: exact PEN cents, immutable entries and compensating reversals.
export const accountNames = ["Efectivo","Cuenta bancaria","Billetera digital"] as const;
export const categoryNames = ["Trabajo","Hogar","Transporte","Alimentación","Salud","Educación","Otros"] as const;
export type AccountName = typeof accountNames[number];
export type CategoryName = typeof categoryNames[number];
export type Posting = { account: string; debit: number; credit: number };
export type EntryKind = "income"|"expense"|"transfer"|"reversal";
export type Entry = { id: string; date: string; label: string; category: string; account: AccountName; amount: number; kind: EntryKind; destination?: AccountName; reversalOf?: string; postings: [Posting, Posting] };
export type MovementInput = { date: string; label: string; category: string; account: string; amount: string; type: "income"|"expense"|"transfer"; destination?: string };

export function parseCents(value: string): number {
 const clean=value.trim().replace(",",".");
 if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(clean)) throw new Error("Escribe un importe positivo con hasta dos decimales.");
 const [integer,decimal=""]=clean.split(".");
 const cents=Number(integer)*100+Number(decimal.padEnd(2,"0"));
 if(!Number.isSafeInteger(cents)||cents<=0)throw new Error("El importe debe ser mayor a cero.");
 return cents;
}
export function validDate(value:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<"2026-11-01"||value>"2099-12-31")return false;
 const date=new Date(value+"T00:00:00Z");
 return !Number.isNaN(date.valueOf())&&date.toISOString().slice(0,10)===value;
}
const posting=(account:string,debit:number,credit:number):Posting=>({account,debit,credit});
export function buildEntry(input:MovementInput,id:string):Entry{
 const label=input.label.trim();
 if(!id||id.length>100||!label||label.length>100)throw new Error("Escribe un concepto de 1 a 100 caracteres.");
 if(!validDate(input.date))throw new Error("Selecciona una fecha válida desde noviembre de 2026.");
 if(!accountNames.includes(input.account as AccountName))throw new Error("Selecciona una cuenta válida.");
 const account=input.account as AccountName,cents=parseCents(input.amount);
 const common={id,date:input.date,label,account};
 if(input.type==="transfer"){
  if(!accountNames.includes(input.destination as AccountName)||input.destination===account)throw new Error("Selecciona una cuenta de destino distinta a la de origen.");
  const destination=input.destination as AccountName;
  return {...common,kind:"transfer",category:"Transferencia",destination,amount:cents,postings:[posting("Activo:"+account,0,cents),posting("Activo:"+destination,cents,0)]};
 }
 if(input.type!=="income"&&input.type!=="expense")throw new Error("Tipo de movimiento inválido.");
 if(!categoryNames.includes(input.category as CategoryName))throw new Error("Selecciona una categoría válida.");
 const income=input.type==="income",category=input.category as CategoryName;
 return {...common,kind:input.type,category,amount:income?cents:-cents,postings:[posting("Activo:"+account,income?cents:0,income?0:cents),posting((income?"Ingreso:":"Gasto:")+category,income?0:cents,income?cents:0)]};
}
export function isBalanced(entry:Entry){
 return entry.postings.length===2&&entry.postings.every(p=>Number.isSafeInteger(p.debit)&&Number.isSafeInteger(p.credit)&&p.debit>=0&&p.credit>=0&&(p.debit===0)!==(p.credit===0))&&entry.postings.reduce((sum,p)=>sum+p.debit-p.credit,0)===0;
}
// The demo reverses on the original date to preserve period reporting. An original
// is retained; production needs posting dates, period locks and authenticated audit.
export function buildReversal(original:Entry,id:string,entries:Entry[]):Entry{
 if(!id.startsWith("local-")||id.length>100||id===original.id)throw new Error("Identificador inválido.");
 if(original.kind==="reversal"||!original.id.startsWith("local-")||!isBalanced(original))throw new Error("Solo se pueden revertir movimientos locales originales.");
 if(entries.some(e=>e.reversalOf===original.id))throw new Error("Este movimiento ya fue revertido.");
 return {...original,id,kind:"reversal",label:"Reversión: "+original.label.slice(0,89),reversalOf:original.id,amount:original.destination?original.amount:-original.amount,account:original.destination??original.account,destination:original.destination?original.account:undefined,postings:original.postings.map(p=>posting(p.account,p.credit,p.debit)) as [Posting,Posting]};
}
export function decodeEntries(raw:string|null):Entry[]{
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
   if(x.kind!==undefined&&!(["income","expense","transfer"] as string[]).includes(x.kind))continue;
   const type=x.kind??(x.amount>0?"income":"expense");
   if((type==="expense")!==(x.amount<0))continue;
   try{originals.set(x.id,buildEntry({date:x.date,label:x.label,category:x.category,account:x.account,amount:(Math.abs(x.amount)/100).toFixed(2),type,destination:x.destination},x.id));}catch{continue;}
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
