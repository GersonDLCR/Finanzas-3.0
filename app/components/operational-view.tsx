"use client";
import type {Currency} from "../lib/currency";
import {money} from "../lib/demo";
import {sharePercent} from "../lib/operational-view";

export function HistoryFilters({query,onQuery,filter,onFilter,options,label,placeholder,count,total,secondary}:{query:string;onQuery:(s:string)=>void;filter:string;onFilter:(s:string)=>void;options:readonly (readonly [string,string])[];label:string;placeholder:string;count:number;total:number;secondary?:{label:string;value:string;options:readonly (readonly [string,string])[];onChange:(s:string)=>void}}){
 return <div className="operational-filter">
  <div className="obligation-search"><label>Buscar<input type="search" aria-label={placeholder} placeholder={placeholder} value={query} onChange={e=>onQuery(e.target.value)}/></label><label>{label}<select value={filter} onChange={e=>onFilter(e.target.value)}>{options.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>{secondary&&<label>{secondary.label}<select value={secondary.value} onChange={e=>secondary.onChange(e.target.value)}>{secondary.options.map(([key,name])=><option key={key} value={key}>{name}</option>)}</select></label>}<button type="button" className="secondary-button" disabled={!query&&!filter&&!secondary?.value} onClick={()=>{onQuery("");onFilter("");secondary?.onChange("");}}>Limpiar filtros</button></div>
  <p className="operational-count" role="status">{count} de {total} registros</p>
 </div>;
}
export function AmountBreakdown({label,items,currency="PEN"}:{label:string;currency?:Currency;items:{name:string;amount:number;color:string}[]}){
 const total=items.reduce((sum,item)=>sum+item.amount,0);
 if(items.some(item=>item.amount<0))return <p className="info-note">La distribución gráfica no se muestra porque existen componentes negativos. Consulta los importes individuales.</p>;
 if(total<=0)return <p className="empty">Aún no hay importes para distribuir.</p>;
 return <div className="operational-breakdown"><h3>{label}</h3><div className="operational-bar" aria-hidden="true">{items.map(item=><span key={item.name} className={item.color} style={{width:sharePercent(item.amount,total)+"%"}}/>)}</div><div className="operational-legend">{items.map(item=><div key={item.name}><span><i className={item.color}/>{item.name}</span><strong>{money(item.amount,currency)}</strong><small>{sharePercent(item.amount,total).toLocaleString("es-PE",{maximumFractionDigits:1})}%</small></div>)}</div></div>;
}
