// E02-A: exact arithmetic and balanced postings for a LOCAL, single-currency demo.
// This is not a production accounting ledger nor an authenticated store.
export const accountNames = ["Efectivo","Cuenta bancaria","Billetera digital"] as const;
export const categoryNames = ["Trabajo","Hogar","Transporte","Alimentación","Salud","Educación","Otros"] as const;
export type AccountName = typeof accountNames[number];
export type CategoryName = typeof categoryNames[number];
export type Posting = { account: string; debit: number; credit: number };
export type Entry = { id: string; date: string; label: string; category: CategoryName; account: AccountName; amount: number; postings: [Posting, Posting] };
export type MovementInput = { date: string; label: string; category: string; account: string; amount: string; type: "income"|"expense" };

export function parseCents(value: string): number {
  const clean=value.trim().replace(",",".");
  if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(clean)) throw new Error("Escribe un importe positivo con hasta dos decimales.");
  const [integer, decimal=""]=clean.split(".");
  const cents=Number(integer)*100+Number(decimal.padEnd(2,"0"));
  if(!Number.isSafeInteger(cents)||cents<=0) throw new Error("El importe debe ser mayor a cero.");
  return cents;
}
export function validDate(value:string) {
  if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<"2026-11-01"||value>"2099-12-31")return false;
  const date=new Date(value+"T00:00:00Z");
  return !Number.isNaN(date.valueOf())&&date.toISOString().slice(0,10)===value;
}
export function buildEntry(input:MovementInput,id:string):Entry {
  const label=input.label.trim();
  if(!id||id.length>100||!label||label.length>100)throw new Error("Escribe un concepto de 1 a 100 caracteres.");
  if(!validDate(input.date))throw new Error("Selecciona una fecha válida desde noviembre de 2026.");
  if(!accountNames.includes(input.account as AccountName)||!categoryNames.includes(input.category as CategoryName))throw new Error("Selecciona una cuenta y categoría válidas.");
  if(input.type!=="income"&&input.type!=="expense")throw new Error("Tipo de movimiento inválido.");
  const cents=parseCents(input.amount),income=input.type==="income";
  const account=input.account as AccountName,category=input.category as CategoryName;
  const asset:Posting={account:"Activo:"+account,debit:income?cents:0,credit:income?0:cents};
  const contra:Posting={account:(income?"Ingreso:":"Gasto:")+category,debit:income?0:cents,credit:income?cents:0};
  return {id,date:input.date,label,category,account,amount:income?cents:-cents,postings:[asset,contra]};
}
export function isBalanced(entry:Entry){
 return entry.postings.every(p=>Number.isSafeInteger(p.debit)&&Number.isSafeInteger(p.credit)&&p.debit>=0&&p.credit>=0&&(p.debit===0)!==(p.credit===0))&&entry.postings.reduce((sum,p)=>sum+p.debit-p.credit,0)===0;
}
export function decodeEntries(raw:string|null):Entry[]{
 if(!raw)return [];
 try{
  const parsed:unknown=JSON.parse(raw);
  if(!Array.isArray(parsed)||parsed.length>1000)return [];
  const ids=new Set<string>();
  return parsed.flatMap((item:unknown)=>{
   if(!item||typeof item!=="object")return [];
   const x=item as Partial<Entry>;
   if(typeof x.id!=="string"||!x.id.startsWith("local-")||ids.has(x.id)||typeof x.date!=="string"||typeof x.label!=="string"||typeof x.category!=="string"||typeof x.account!=="string"||typeof x.amount!=="number"||!Number.isSafeInteger(x.amount)||x.amount===0)return [];
   try{const e=buildEntry({date:x.date,label:x.label,category:x.category,account:x.account,amount:(Math.abs(x.amount)/100).toFixed(2),type:x.amount>0?"income":"expense"},x.id);
   ids.add(e.id);return [e];}catch{return [];}
  });
 }catch{return [];}
}
