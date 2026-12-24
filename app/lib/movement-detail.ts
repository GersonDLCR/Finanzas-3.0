// Item detail is descriptive in PEN, not inventory or a tax invoice.
import {parseCents,parseOpening} from "./catalog.ts";
import {maxMinor} from "./currency.ts";
export type ItemInput={name:string;quantity:string;unitPrice:string;discount?:string;surcharge?:string;type:"product"|"service"};
export type Item={name:string;quantity:number;unitPrice:number;total:number;discount?:number;surcharge?:number;type:"product"|"service"};
export function quantityText(n:number){return (n/1000).toFixed(3).replace(/\.?0+$/,"");}
export function buildItems(input:ItemInput[]|undefined,total:number):Item[]|undefined{
 if(input===undefined)return;
 if(!Array.isArray(input)||input.length<1||input.length>15)throw Error("Incluye entre 1 y 15 conceptos de detalle.");
 const items=input.map(calculateItem);
 if(items.reduce((sum,i)=>sum+i.total,0)!==total)throw Error("La suma del detalle en PEN debe coincidir con el total del movimiento.");
 return items;
}
export function calculateItem(i:ItemInput):Item{
  if(typeof i.name!=="string"||typeof i.quantity!=="string"||typeof i.unitPrice!=="string"||!["product","service"].includes(i.type))throw Error("Detalle inválido.");
  const name=i.name.trim(),q=i.quantity.trim().replace(",",".");
  if(!name||name.length>80||!/^\d{1,5}(?:\.\d{1,3})?$/.test(q))throw Error("Indica un concepto y cantidad positiva de hasta tres decimales.");
  const [whole,dec=""]=q.split("."),quantity=Number(whole)*1000+Number(dec.padEnd(3,"0")),unitPrice=parseCents(i.unitPrice);
  const gross=Number((BigInt(quantity)*BigInt(unitPrice)+BigInt(500))/BigInt(1000));
  const adjustment=(v:string|undefined)=>v===undefined||v===""?0:parseOpening(v);
  const discount=adjustment(i.discount),surcharge=adjustment(i.surcharge);
  if(!Number.isSafeInteger(gross)||gross>maxMinor||discount>gross)throw Error("El descuento no puede superar el subtotal bruto.");
  const total=gross-discount+surcharge;
  if(quantity<=0||total<=0||total>maxMinor)throw Error("El subtotal debe ser positivo y estar dentro del límite.");
  return {name,quantity,unitPrice,total,type:i.type,...(discount?{discount}:{}),...(surcharge?{surcharge}:{})};
}
export function itemInputs(items:Item[]):ItemInput[]{
 if(!Array.isArray(items)||items.some(i=>!i||!Number.isSafeInteger(i.quantity)||!Number.isSafeInteger(i.unitPrice)||i.discount!==undefined&&(!Number.isSafeInteger(i.discount)||i.discount<=0)||i.surcharge!==undefined&&(!Number.isSafeInteger(i.surcharge)||i.surcharge<=0)))throw Error("Detalle inválido.");
 return items.map(i=>({name:i.name,quantity:quantityText(i.quantity),unitPrice:(i.unitPrice/100).toFixed(2),type:i.type,...(i.discount?{discount:(i.discount/100).toFixed(2)}:{}),...(i.surcharge?{surcharge:(i.surcharge/100).toFixed(2)}:{})}));
}
