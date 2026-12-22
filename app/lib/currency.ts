// E03-B: native minor units and a manual PEN valuation. No live or tax FX feed.
export const currencies=["PEN","USD","EUR"] as const;
export type Currency=typeof currencies[number];
export const currencyLabels:Record<Currency,string>={PEN:"Sol peruano",USD:"Dólar estadounidense",EUR:"Euro"};
export const rateScale=1000000;
export const maxMinor=9999999999;
export function parseRate(value:string):number{
 const clean=value.trim().replace(",",".");
 if(!/^\d{1,4}(?:\.\d{1,6})?$/.test(clean))throw new Error("Escribe un tipo de cambio positivo con hasta seis decimales.");
 const [whole,dec=""]=clean.split("."),rate=Number(whole)*rateScale+Number(dec.padEnd(6,"0"));
 if(!validRate(rate))throw new Error("El tipo de cambio debe ser mayor a cero y hasta 1000 PEN por unidad.");
 return rate;
}
export function validRate(rate:unknown):rate is number{return typeof rate==="number"&&Number.isSafeInteger(rate)&&rate>0&&rate<=1000*rateScale;}
export function rateText(rate:number){return (rate/rateScale).toFixed(6).replace(/\.?0+$/,"");}
export function toPen(minor:number,rate:number):number{
 if(!Number.isSafeInteger(minor)||minor<0||minor>maxMinor||!validRate(rate))throw new Error("Importe o tipo de cambio inválido.");
 const value=Number((BigInt(minor)*BigInt(rate)+BigInt(rateScale/2))/BigInt(rateScale));
 if(!Number.isSafeInteger(value)||value>maxMinor||(minor>0&&value===0))throw new Error("La valoración en soles debe ser positiva y estar dentro del límite admitido.");
 return value;
}
export function nativeMoney(minor:number,currency:Currency="PEN"){return new Intl.NumberFormat("es-PE",{style:"currency",currency}).format(minor/100);}
