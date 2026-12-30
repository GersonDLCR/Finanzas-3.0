// A calendar payment is a normal loan operation, restricted to the first due installment.
import {buildLoanPayment,loanOpenings,loanSchedule,latestLoanOperation,type Components} from "./loans.ts";
import {parseCents,type Catalog} from "./catalog.ts";
import type {Entry} from "./ledger.ts";
export type AgendaLoanDue={contract:string;number:number;date:string;pending:number;version:string;remaining:Components};
export function firstAgendaLoanDue(contract:string,entries:Entry[],today:string):AgendaLoanDue|null{
 const open=loanOpenings(entries,today).find(e=>e.id===contract);
 if(!open)return null;
 const row=loanSchedule(open,entries,today).find(r=>r.pending>0);
 if(!row||row.due>today)return null;
 return {contract,number:row.number,date:row.due,pending:row.pending,version:latestLoanOperation(contract,entries)!.id,remaining:row.remaining};
}
export function quoteAgendaLoan(expected:AgendaLoanDue,amount:string,entries:Entry[],today:string){
 const current=firstAgendaLoanDue(expected.contract,entries,today);
 if(!current||JSON.stringify(current)!==JSON.stringify(expected))throw Error("La cuota cambió. Cierra el formulario y vuelve a consultar la agenda.");
 const value=parseCents(amount);
 if(value>current.pending)throw Error("El importe supera el saldo de esta cuota.");
 let left=value;const allocation:Components={capital:0,interest:0,fee:0,insurance:0};
 for(const k of ["insurance","fee","interest","capital"] as const){allocation[k]=Math.min(left,current.remaining[k]);left-=allocation[k];}
 return {allocation,remaining:current.pending-value,value};
}
export function buildAgendaLoanPayment(id:string,expected:AgendaLoanDue,date:string,account:string,amount:string,reference:string,entries:Entry[],catalog:Catalog,today:string){
 if(date!==today)throw Error("Registra el pago del día o usa el módulo del contrato para otra fecha.");
 if(!reference.trim())throw Error("Indica una referencia del pago o cobro efectivamente realizado.");
 const same=entries.find(e=>e.id===id),history=entries.filter(e=>e.id!==id);
 const quote=quoteAgendaLoan(expected,amount,history,today),open=loanOpenings(history).find(e=>e.id===expected.contract);
 if(!open?.loan)throw Error("Contrato no disponible.");
 const result=buildLoanPayment(id,open,date,account,amount,reference,history,catalog,today,false,undefined,undefined,{allocation:quote.allocation});
 if(same&&JSON.stringify(same)!==JSON.stringify(result))throw Error("El identificador ya pertenece a otra operación.");
 return result;
}
