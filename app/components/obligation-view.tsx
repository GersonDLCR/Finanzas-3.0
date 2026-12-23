"use client";
import type {Currency} from "../lib/currency";
import {money} from "../lib/demo";
import {dueOverview,dueLabels,dueState,type DueRow,type DueFilter} from "../lib/obligation-view";
import Icon from "./ui-icon";
const dateLabel=(date:string)=>new Intl.DateTimeFormat("es-PE",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"}).format(new Date(date+"T00:00:00Z"));
export function DueToolbar({rows,today,currency,filter,onFilter}:{rows:readonly DueRow[];today:string;currency:Currency;filter:DueFilter;onFilter:(next:DueFilter)=>void}){
 const summary=dueOverview(rows,today);
 return <div className="due-toolbar">
  <div className="due-overview" aria-label="Resumen de vencimientos">
   <button type="button" className={"due-tile "+(summary.overdue?"due-danger":"")} onClick={()=>onFilter("overdue")} aria-pressed={filter==="overdue"}><span><Icon name="bell" width="17"/> Vencido</span><strong>{money(summary.overdue,currency)}</strong><small>{summary.counts.overdue} pendientes vencidos</small></button>
   <button type="button" className={"due-tile "+(summary.today?"due-attention":"")} onClick={()=>onFilter("today")} aria-pressed={filter==="today"}><span><Icon name="calendar" width="17"/> Vence hoy</span><strong>{money(summary.today,currency)}</strong><small>{summary.counts.today} vencimientos hoy</small></button>
   <button type="button" className="due-tile" onClick={()=>onFilter("upcoming")} aria-pressed={filter==="upcoming"}><span><Icon name="calendar" width="17"/> Próxima fecha</span><strong>{summary.nextDate?money(summary.nextAmount,currency):"—"}</strong><small>{summary.nextDate?dateLabel(summary.nextDate):"Sin próximos vencimientos"}</small></button>
  </div>
  <div className="due-filters" role="group" aria-label="Filtrar vencimientos">{(Object.keys(dueLabels) as DueFilter[]).map(f=><button type="button" key={f} aria-pressed={filter===f} className={filter===f?"active":""} onClick={()=>onFilter(f)}>{dueLabels[f]} <span>{summary.counts[f]}</span></button>)}</div>
 </div>;
}
const statuses={paid:"Pagada",overdue:"Vencida",today:"Vence hoy",upcoming:"Por vencer"};
export function DueBadge({row,today,label}:{row:DueRow;today:string;label?:string}){
 const state=dueState(row,today);return <span className={"due-badge due-"+state}>{label??statuses[state]}</span>;
}

export function jumpToObligation(id:string){
 requestAnimationFrame(()=>{const target=document.getElementById(id);if(target){target.focus({preventScroll:true});target.scrollIntoView({block:"start",behavior:"instant"});}});
}
export function ObligationShortcuts({links}:{links:{id:string;label:string;icon:string}[]}){
 return <nav className="obligation-shortcuts" aria-label="Ir a sección">{links.map(link=><button className="secondary-button" key={link.id} type="button" onClick={()=>jumpToObligation(link.id)}><Icon name={link.icon} width="15"/>{link.label}<Icon name="chevron" width="13"/></button>)}</nav>;
}
