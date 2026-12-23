// Presentation helpers for existing schedules, kept in native minor currency units.
export type DueRow={due:string;pending:number};
export type DueFilter="all"|"pending"|"overdue"|"today"|"upcoming"|"paid";
export const dueLabels:Record<DueFilter,string>={all:"Todas",pending:"Pendientes",overdue:"Vencidas",today:"Vencen hoy",upcoming:"Próximas",paid:"Pagadas"};
export function dueRows<T extends DueRow>(rows:readonly T[],filter:DueFilter,today:string):T[]{
 return rows.filter(r=>filter==="all"|| (filter==="paid"?r.pending===0:r.pending>0&&(filter==="pending"|| (filter==="overdue"?r.due<today:filter==="today"?r.due===today:r.due>today))));
}
export function dueOverview(rows:readonly DueRow[],today:string){
 const pending=dueRows(rows,"pending",today),overdue=dueRows(rows,"overdue",today),todayRows=dueRows(rows,"today",today),upcoming=dueRows(rows,"upcoming",today);
 const nextDate=upcoming.map(r=>r.due).sort()[0]??null;
 const sum=(r:readonly DueRow[])=>r.reduce((n,x)=>n+x.pending,0);
 return {pending:sum(pending),overdue:sum(overdue),today:sum(todayRows),nextDate,nextAmount:sum(upcoming.filter(r=>r.due===nextDate)),counts:{all:rows.length,pending:pending.length,overdue:overdue.length,today:todayRows.length,upcoming:upcoming.length,paid:dueRows(rows,"paid",today).length}};
}
export type ContractFilter="all"|"active"|"overdue"|"settled";
export function contractMatches(rows:readonly DueRow[],filter:ContractFilter,today:string){
 const summary=dueOverview(rows,today);
 return filter==="all"|| (filter==="active"?summary.pending>0:filter==="overdue"?summary.overdue>0:summary.pending===0);
}
export function dueState(row:DueRow,today:string):"paid"|"overdue"|"today"|"upcoming"{
 return row.pending===0?"paid":row.due<today?"overdue":row.due===today?"today":"upcoming";
}
