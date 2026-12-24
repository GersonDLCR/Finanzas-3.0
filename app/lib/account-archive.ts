import type {Catalog} from "./catalog.ts";
import type {Entry} from "./ledger.ts";
import {nextOccurrence,accountMovement,type Operations} from "./operations.ts";
import {actualBalance,type Planning} from "./planning.ts";
/** Only new transitions to archived are guarded; legacy archived records remain readable. */
export function accountArchiveReasons(id:string,catalog:Catalog,entries:Entry[],ops:Operations,planning:Planning,seeded:boolean,today:string){
 const reasons:string[]=[];
 const account=catalog.accounts.find(a=>a.id===id);
 if(!account)return ["Cuenta no encontrada."];
 if(actualBalance(id,today,entries,catalog,seeded)!==0||actualBalance(id,"2099-12-31",entries,catalog,seeded)!==0)reasons.push("Saldo distinto de cero (actual o futuro).");
 if(entries.some(e=>e.date>today&&accountMovement(e,id)!==0))reasons.push("Hay movimientos contabilizados con fecha futura.");
 if(ops.rules.some(r=>r.account===id&&!r.paused&&nextOccurrence(r,entries)))reasons.push("Hay reglas recurrentes activas con vencimientos pendientes.");
 if(planning.goals.some(g=>g.account===id&&!g.archived))reasons.push("Hay metas de ahorro activas asociadas.");
 return reasons;
}
