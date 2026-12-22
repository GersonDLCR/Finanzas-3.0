"use client";
import { useState } from "react";
import { money, periods, roadmap, summarize, type DemoMovement } from "../lib/demo";

type View = "dashboard" | "cuentas" | "movimientos" | "desarrollo";
const nav: {id:View;label:string;mark:string}[] = [
  {id:"dashboard",label:"Resumen",mark:"◫"},{id:"cuentas",label:"Cuentas",mark:"▤"},
  {id:"movimientos",label:"Movimientos",mark:"⇄"},{id:"desarrollo",label:"Plan de desarrollo",mark:"▦"}
];

function MovementTable({ rows }: { rows: DemoMovement[] }) {
  return <div className="table-wrap"><table><thead><tr><th>Concepto</th><th>Fecha</th><th>Cuenta</th><th>Importe</th></tr></thead><tbody>
  {rows.map(row=><tr key={row.id}><td><span className={"movement-icon "+(row.amount>0?"positive":"negative")}>{row.amount>0?"+":"−"}</span><span className="movement-label"><strong>{row.label}</strong><small>{row.category}<span className="mobile-detail"> · {row.date.slice(8)} / {row.date.slice(5,7)}</span></small></span></td><td>{new Intl.DateTimeFormat("es-PE",{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(row.date))}</td><td>{row.account}</td><td className={row.amount>0?"amount positive-text":"amount"}>{row.amount>0?"+":"−"}{money(Math.abs(row.amount))}</td></tr>)}
  {!rows.length&&<tr><td colSpan={4} className="empty">No hay movimientos con estos filtros.</td></tr>}
  </tbody></table></div>;
}
function Metric({label,value,detail,mark,kind}:{label:string;value:number;detail:string;mark:string;kind:string}){
 return <article className={"metric "+kind}><div className="metric-top"><span>{label}</span><span className="metric-icon">{mark}</span></div><strong>{money(value)}</strong><p>{detail}</p></article>;
}
export default function Dashboard(){
 const [view,setView]=useState<View>("dashboard");
 const [period,setPeriod]=useState(periods[0].value);
 const [search,setSearch]=useState("");
 const [kind,setKind]=useState("all");
 const [theme,setTheme]=useState("light");
 const [menu,setMenu]=useState(false);
 const data=summarize(period);
 const filtered=data.rows.filter(r=>(kind==="all"||(kind==="income"?r.amount>0:r.amount<0))&&[r.label,r.account,r.category].join(" ").toLocaleLowerCase("es").includes(search.toLocaleLowerCase("es")));
 const categories=Object.entries(data.rows.filter(r=>r.amount<0).reduce<Record<string,number>>((acc,r)=>({...acc,[r.category]:(acc[r.category]||0)-r.amount}),{})).sort((a,b)=>b[1]-a[1]);
 const max=Math.max(data.income,data.expense,1);
 const change=(next:View)=>{setView(next);setMenu(false)};
 const exportRows=()=>{
  const quote=(s:string)=>'"'+s.replaceAll('"','""')+'"';
  const csv=["Fecha,Concepto,Categoría,Cuenta,Importe PEN",...filtered.map(r=>[r.date,quote(r.label),quote(r.category),quote(r.account),(r.amount/100).toFixed(2)].join(","))].join("\n");
  const url=URL.createObjectURL(new Blob(["\ufeff"+csv],{type:"text/csv;charset=utf-8"}));
  const a=document.createElement("a");a.href=url;a.download="gliwy-demo-"+period+".csv";a.click();URL.revokeObjectURL(url);
 };
 return <div className={"app-shell "+(theme==="dark"?"dark-ui":"")}>
  <a className="skip" href="#main-content">Saltar al contenido</a>
  {menu&&<button className="overlay" aria-label="Cerrar menú" onClick={()=>setMenu(false)}/>}
  <aside className={"sidebar "+(menu?"open":"")}>
   <button className="brand" onClick={()=>change("dashboard")}><span className="brand-mark">G<span>•</span></span><span>gliwy<small>FINANZAS</small></span></button>
   <div className="space-label"><span className="avatar">P</span><span><strong>Finanzas personales</strong><small>Espacio de demostración</small></span></div>
   <nav aria-label="Menú principal"><p className="nav-label">GENERAL</p>{nav.slice(0,3).map(n=><button key={n.id} aria-current={view===n.id?"page":undefined} className={view===n.id?"nav-item active":"nav-item"} onClick={()=>change(n.id)}><span aria-hidden="true">{n.mark}</span>{n.label}</button>)}<p className="nav-label">PROYECTO</p><button className={view==="desarrollo"?"nav-item active":"nav-item"} aria-current={view==="desarrollo"?"page":undefined} onClick={()=>change("desarrollo")}><span aria-hidden="true">▦</span>Plan de desarrollo</button></nav>
   <div className="sidebar-bottom"><div className="side-note"><span className="status-dot"/> Entorno de prueba<p>No ingreses información sensible.</p></div><div className="sidebar-foot">Finanzas Gliwy <span>v0.1</span></div></div>
  </aside>
  <div className="workspace">
   <header className="topbar"><div className="crumb"><button className="menu-toggle" onClick={()=>setMenu(v=>!v)} aria-label="Abrir navegación" aria-expanded={menu}>☰</button><span>Finanzas</span><span className="slash">/</span><strong>{nav.find(n=>n.id===view)?.label}</strong></div><div className="top-actions"><button className="theme-button" aria-label={theme==="light"?"Activar modo oscuro":"Activar modo claro"} onClick={()=>setTheme(v=>v==="light"?"dark":"light")}>{theme==="light"?"☾":"☀"}</button><span className="demo-pill"><span className="status-dot"/> Demo</span><span className="top-avatar" title="Perfil de demostración">FG</span></div></header>
   <main id="main-content" className="main-area">
   <div className="page-heading"><div><p className="eyebrow">GESTIÓN FINANCIERA</p><h1>{view==="dashboard"?"Panorama financiero":view==="cuentas"?"Cuentas financieras":view==="movimientos"?"Movimientos":"Plan de desarrollo"}</h1><p>{view==="dashboard"?"Consulta tus ingresos, gastos y liquidez en un solo lugar.":view==="cuentas"?"Consulta la distribución de los saldos de ejemplo.":view==="movimientos"?"Explora y exporta los movimientos de demostración.":"Consulta los módulos y el orden previsto de implementación."}</p></div>{view!=="desarrollo"&&<label className="period"><span>Periodo</span><select value={period} onChange={e=>setPeriod(e.target.value)}>{periods.map(p=><option key={p.value} value={p.value}>{p.label}</option>)}</select></label>}</div>
   {view==="dashboard"&&<>
     <div className="metrics"><Metric label="Liquidez total" value={data.balance} detail="Saldo al cierre del periodo" mark="▤" kind="balance"/><Metric label="Ingresos" value={data.income} detail="En el periodo seleccionado" mark="+" kind="income"/><Metric label="Gastos" value={data.expense} detail="En el periodo seleccionado" mark="−" kind="expense"/><Metric label="Resultado directo" value={data.net} detail="Ingresos menos gastos" mark="≈" kind="net"/></div>
     <div className="content-grid"><section className="panel cashflow"><div className="section-head"><div><h2>Flujo del periodo</h2><p>Comparación de entradas y salidas</p></div><span className="subtle-tag">PEN</span></div><div className="chart" role="img" aria-label={`Ingresos ${money(data.income)}, gastos ${money(data.expense)}`}><div className="chart-col"><strong>{money(data.income)}</strong><div className="bar-space"><div className="bar income-bar" style={{height:`${data.income/max*100}%`}}/></div><span>Ingresos</span></div><div className="chart-col"><strong>{money(data.expense)}</strong><div className="bar-space"><div className="bar expense-bar" style={{height:`${data.expense/max*100}%`}}/></div><span>Gastos</span></div></div></section>
     <section className="panel categories"><div className="section-head"><div><h2>Gastos por categoría</h2><p>Distribución del consumo</p></div></div><div className="category-list">{categories.map(([name,value],i)=><div key={name}><div className="category-line"><span><i className={"category-dot c"+i}/>{name}</span><strong>{money(value)}</strong></div><div className="progress"><div className={"progress-fill c"+i} style={{width:`${value/Math.max(data.expense,1)*100}%`}}/></div><small>{Math.round(value/Math.max(data.expense,1)*100)}% del total</small></div>)}</div></section></div>
     <section className="panel activity"><div className="section-head"><div><h2>Movimientos recientes</h2><p>Últimas operaciones del periodo</p></div><button className="secondary-button" onClick={()=>change("movimientos")}>Ver movimientos →</button></div><MovementTable rows={data.rows.slice(0,5)}/></section>
   </>}
   {view==="cuentas"&&<><div className="account-grid">{data.balances.map(a=><article className="panel account" key={a.name}><span className={"account-mark "+a.color}>{a.mark}</span><h2>{a.name}</h2><p>{a.detail}</p><strong>{money(a.balance)}</strong></article>)}</div><div className="panel total-panel"><div><h2>Liquidez total</h2><p>Saldos de cuentas de ejemplo al cierre del mes.</p></div><strong>{money(data.balance)}</strong></div></>}
   {view==="movimientos"&&<section className="panel activity"><div className="filters"><label><span>Buscar</span><input placeholder="Concepto, categoría o cuenta" value={search} onChange={e=>setSearch(e.target.value)}/></label><label><span>Tipo</span><select value={kind} onChange={e=>setKind(e.target.value)}><option value="all">Todos</option><option value="income">Ingresos</option><option value="expense">Gastos</option></select></label><button className="primary-button" disabled={!filtered.length} onClick={exportRows}>Exportar CSV</button></div><MovementTable rows={filtered}/><p className="table-count">{filtered.length} operaciones de ejemplo</p></section>}
   {view==="desarrollo"&&<section className="panel"><div className="section-head"><div><h2>Módulos previstos</h2><p>135 requisitos de referencia; ninguna funcionalidad pendiente se declara terminada.</p></div></div><div className="roadmap">{roadmap.map(([id,name,detail])=><div key={id}><span className="stage">{id}</span><div><strong>{name}</strong><p>{detail}</p></div><span className="pending">Pendiente</span></div>)}</div></section>}
   <footer>GR – Finanzas Gliwy <span>·</span> Datos exclusivamente ficticios. Sin conexión bancaria ni tributaria.</footer>
   </main>
  </div>
 </div>
}
