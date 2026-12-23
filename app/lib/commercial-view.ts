/** View-only classifications for commercial and documentary records. */
export function paymentState(pending:number,due:string,today:string,reversed=false){
 if(reversed)return "reversed";
 if(pending<=0)return "settled";
 return due<today?"overdue":due===today?"today":"upcoming";
}
export function referenceState(entry:string,exists:boolean,reversed:boolean){
 return !entry?"unlinked":reversed?"reversed":exists?"linked":"missing";
}
export function stockStatus(kind:"product"|"service",archived:boolean,quantity:number,minimum:number){
 return archived?"archived":kind==="service"?"service":quantity<=minimum?"low":"available";
}
