// Educational projection, not an issuer quote: monthly interest on opening principal,
// equal annuity rounded in minor units, actual last installment adjusted.
import {maxMinor} from "./currency.ts";
export function simulateFinancing(principal:number,tea:number,months:number,fee:number){
 if(!Number.isSafeInteger(principal)||principal<1||principal>maxMinor||!Number.isFinite(tea)||tea<0||tea>500||!Number.isInteger(months)||months<1||months>60||months>principal||!Number.isSafeInteger(fee)||fee<0||fee>maxMinor)throw Error("Importe, tasa, cuota o plazo inválido (TEA 0–500%, 1–60 meses).");
 const rate=Math.expm1(Math.log1p(tea/100)/12),annuity=rate===0?principal/months:principal*rate/(-Math.expm1(-months*Math.log1p(rate)));
 const nominal=Math.round(annuity);let balance=principal;
 const rows=Array.from({length:months},(_,i)=>{
  const interest=Math.round(balance*rate),capital=i===months-1?balance:Math.min(balance,Math.max(0,nominal-interest));balance-=capital;
  return {number:i+1,capital,interest,fee,payment:capital+interest+fee,balance};
 });
 const interest=rows.reduce((s,r)=>s+r.interest,0),fees=fee*months,total=rows.reduce((s,r)=>s+r.payment,0);
 // IRR of modeled disbursement versus payments at fixed monthly intervals.
 const npv=(r:number)=>rows.reduce((n,x,i)=>n+x.payment/Math.pow(1+r,i+1),-principal);
 let lo=0,hi=1;while(npv(hi)>0&&hi<1e8)hi*=2;
 for(let i=0;i<90;i++){const mid=(lo+hi)/2;if(npv(mid)>0)lo=mid;else hi=mid;}
 const annualized=(Math.pow(1+(lo+hi)/2,12)-1)*100;
 return {rate,rows,interest,fees,total,tcea:Math.max(0,annualized)};
}
export function estimateMinimum(balance:number,tea:number,principalPercent:number,floor:number,fees:number){
 if(!Number.isSafeInteger(balance)||balance<0||balance>maxMinor||!Number.isFinite(tea)||tea<0||tea>500||!Number.isFinite(principalPercent)||principalPercent<=0||principalPercent>100||!Number.isSafeInteger(floor)||floor<0||floor>maxMinor||!Number.isSafeInteger(fees)||fees<0||fees>maxMinor)throw Error("Parámetros del pago mínimo inválidos.");
 const interest=Math.round(balance*Math.expm1(Math.log1p(tea/100)/12));
 const capital=Math.min(balance,Math.max(floor,Math.round(balance*principalPercent/100)));
 return {capital,interest,fees,total:capital+interest+fees,remaining:balance-capital};
}
