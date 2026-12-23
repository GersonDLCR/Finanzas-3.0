/** Presentation-only states; no changes to accounting or reservations. */
export function goalStatus(archived:boolean,reserved:number,target:number,deadline:string,today:string){
 if(archived)return "archived";
 if(reserved>=target)return "reached";
 if(deadline<today)return "overdue";
 if(deadline===today)return "today";
 return "progress";
}
export function assetStatus(disposal:string|undefined){return disposal==="sell"?"sold":disposal==="writeoff"?"writtenOff":"active";}
export function remainingCapacity(limit:number,used:number){return {remaining:Math.max(0,limit-used),excess:Math.max(0,used-limit)};}
