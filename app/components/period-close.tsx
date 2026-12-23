"use client";
import {useRef,useState,type FormEvent} from "react";
import {closeLocalPeriod} from "../lib/local-period-close";
import {cutoff,monthLastDay,type PeriodClose} from "../lib/period-close";
import {todayLima} from "../lib/operations";
import type {Role} from "../lib/workspaces";
import Icon from "./ui-icon";
export default function PeriodClosePanel({space,role,period,state}:{space:string;role:Role;period:string;state:PeriodClose|null}){
 const [reason,setReason]=useState(""),[confirm,setConfirm]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const lock=useRef(false);
 const through=state?cutoff(state):"",end=monthLastDay(period),allowed=!!state&&role==="owner"&&end<todayLima()&&end>through;
 async function submit(e:FormEvent<HTMLFormElement>){
  e.preventDefault();if(!allowed||!confirm||lock.current)return;lock.current=true;setBusy(true);setError("");setNotice("");
  try{await closeLocalPeriod(space,role,period,reason);setConfirm(false);setReason("");setNotice("Cierre registrado hasta "+end+".");}catch(e){setError(e instanceof Error?e.message:"No se pudo cerrar.");}finally{lock.current=false;setBusy(false);}
 }
 return <section className="panel period-close-panel"><div className="section-head"><div><h2>Cierre contable local</h2><p>Protege los asientos y aperturas hasta el último mes cerrado.</p></div><span className="subtle-tag"><Icon name="shield" width="15"/> {!state?"Inconsistente":through&&end<=through?"Cerrado":"Abierto"}</span></div>
 {!state?<p className="error">Registro de cierre inválido. Revisa Integridad y recuperación.</p>:<><p className="info-note">{through?"Cerrado hasta "+through+".":"No hay periodos cerrados."} El cierre abarca también todos los meses anteriores; no puede deshacerse individualmente. Solo controla el diario de esta demo.</p>
 {role!=="owner"?<p>Solo el Propietario de prueba puede cerrar.</p>:!allowed?<p>{end<=through?"El mes elegido ya está cerrado.":"Selecciona un mes finalizado para cerrar."}</p>:<form onSubmit={submit} className="period-close-form"><label className="field"><span>Motivo de cierre</span><input required minLength={3} maxLength={160} value={reason} onChange={e=>setReason(e.target.value)} placeholder="Ej. Diario de noviembre revisado"/></label><label className="check-inline"><input type="checkbox" checked={confirm} onChange={e=>setConfirm(e.target.checked)}/> Confirmo el bloqueo de todos los asientos hasta {end}.</label><button className="primary-button" disabled={!confirm||reason.trim().length<3||busy}>{busy?"Verificando…":"Cerrar hasta "+end}</button></form>}
 {state.history.length>0&&<details><summary>Historial de cierres ({state.history.length})</summary><div className="table-wrap"><table className="journal-table"><thead><tr><th>Hasta</th><th>Motivo</th><th>Registros acumulados</th></tr></thead><tbody>{[...state.history].reverse().map(h=><tr key={h.through}><td>{h.through}<small className="close-at">Registro: {new Date(h.at).toLocaleString("es-PE",{timeZone:"America/Lima"})}</small></td><td>{h.reason}</td><td>{h.count}</td></tr>)}</tbody></table></div></details>}</>}
 {notice&&<p role="status" className="info-note">{notice}</p>}{error&&<p role="alert" className="error">{error}</p>}</section>;
}
