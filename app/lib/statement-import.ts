// Explicit template, not a parser for every bank. Native signed minor units.
import {currencyOf,parseCents,validDate,type Catalog} from "./catalog.ts";
import {maxMinor,type Currency} from "./currency.ts";
import type {Match} from "./operations.ts";
export type StatementLine={account:string;date:string;reference:string;currency:Currency;amount:number};
export const statementKey=(x:{account:string;date:string;reference:string})=>JSON.stringify([x.account,x.date,x.reference.trim().toLocaleLowerCase("es")]);
export function validateStatementLine(x:StatementLine,catalog:Catalog):StatementLine{
 const a=catalog.accounts.find(a=>a.id===x?.account);
 if(!a||!validDate(x.date)||x.date<a.openingDate||x.currency!==currencyOf(a)||typeof x.reference!=="string"||!x.reference.trim()||x.reference.trim().length>100||/[;\u0000-\u001f\u007f]/.test(x.reference)||!Number.isSafeInteger(x.amount)||!x.amount||Math.abs(x.amount)>maxMinor)throw Error("Fecha, referencia, moneda o importe de extracto inválido.");
 return {account:x.account,date:x.date,reference:x.reference.trim(),currency:x.currency,amount:x.amount};
}
export function parseStatementCSV(text:string,account:string,catalog:Catalog):StatementLine[]{
 if(text.length>250000)throw Error("El archivo supera el límite de 250 000 caracteres.");
 const rows=text.replace(/^\uFEFF/,"").split(/\r?\n/).filter(r=>r.trim());
 if(rows.shift()?.trim().toLowerCase()!=="fecha;referencia;moneda;importe"||!rows.length||rows.length>500)throw Error("Usa la plantilla fecha;referencia;moneda;importe (1 a 500 líneas).");
 return rows.map((r,i)=>{
  try{
   const parts=r.split(";").map(v=>v.trim());if(parts.length!==4)throw Error("Columnas incorrectas.");
   const [date,reference,currency,value]=parts,negative=value.startsWith("-");
   if(!/^-?\d{1,8}(?:[.,]\d{1,2})?$/.test(value))throw Error("Importe inválido.");
   return validateStatementLine({account,date,reference,currency:currency as Currency,amount:(negative?-1:1)*parseCents(negative?value.slice(1):value)},catalog);
  }catch(e){throw Error("Línea "+(i+2)+": "+(e instanceof Error?e.message:"Inválida."));}
 });
}
export function checkStatementMatch(m:Match,lines:readonly StatementLine[]){
 const s=lines.find(x=>statementKey(x)===statementKey(m));
 if(!m.voided&&s&&m.amount!==s.amount)throw Error("El importe no coincide con la línea del extracto importado.");
}
export function mergeStatementLines(existing:readonly StatementLine[],incoming:readonly StatementLine[],matches:readonly Match[],catalog:Catalog){
 const index=new Map(existing.map(x=>[statementKey(x),x])),next=[...existing];let duplicates=0;
 for(const row of incoming){
  const line=validateStatementLine(row,catalog),key=statementKey(line),old=index.get(key);
  if(old){
   if(old.amount!==line.amount||old.currency!==line.currency)throw Error("Referencia en conflicto: "+line.reference+". No se importó el lote.");
   duplicates++;continue;
  }
  for(const m of matches)checkStatementMatch(m,[line]);
  index.set(key,line);next.push(line);
 }
 if(next.length>500)throw Error("Máximo 500 líneas de extracto por espacio.");
 return {lines:next,added:next.length-existing.length,duplicates};
}
export function decodeStatementLines(raw:unknown,catalog:Catalog,matches:Match[]){
 if(raw===undefined)return [];
 if(!Array.isArray(raw)||raw.length>500)throw Error("Extractos inválidos.");
 const result=mergeStatementLines([],raw,matches,catalog);
 if(result.duplicates)throw Error("El registro de extractos contiene duplicados.");
 return result.lines;
}
