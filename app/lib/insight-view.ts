/** Pure display helpers. Monetary aggregations remain in historicalReport. */
export type AgendaPriority="overdue"|"limit"|"attention"|"scheduled"|"undated";
export const priorityLabels:Record<AgendaPriority,string>={overdue:"Vencido",limit:"Vence hoy / límite",attention:"Atención",scheduled:"Programado",undated:"Sin fecha"};
export function agendaPriority(status:string):AgendaPriority{
 return status==="Vencido"?"overdue":status==="Vence hoy / límite"?"limit":status==="Atención"?"attention":status==="Programado"?"scheduled":"undated";
}
export const priorityRank=(p:AgendaPriority)=>["overdue","limit","attention","scheduled","undated"].indexOf(p);
export function chartDomain(values:number[]){
 const min=Math.min(0,...values),max=Math.max(0,...values);
 return {min,max:max===min?min+1:max};
}
export function signedBar(value:number,{min,max}:{min:number;max:number}){
 const span=max-min,baseline=max/span*100,position=(max-value)/span*100;
 return {top:Math.min(baseline,position),height:Math.abs(position-baseline),baseline};
}
export function reportRowState(kind:string|undefined,reversed:boolean){
 return kind==="reversal"?"reversal":reversed?"reversed":"registered";
}

export function shiftAgendaDate(day:string,delta:number){const d=new Date(day+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+delta);return d.toISOString().slice(0,10);}
export function agendaWeek(day:string){const monday=shiftAgendaDate(day,-((new Date(day+"T00:00:00Z").getUTCDay()+6)%7));return Array.from({length:7},(_,i)=>shiftAgendaDate(monday,i));}
