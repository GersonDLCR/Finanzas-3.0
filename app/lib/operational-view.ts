/** Read-only presentation helpers for operational histories. */
export function collectionState(collected:number,remaining:number){
 return remaining<=0?"settled":collected>0?"partial":"pending";
}
export function deadlineState(date:string,km:number|null,today:string,currentKm:number,closed=false){
 if(closed)return "closed";
 return (date!==""&&date<=today)||(km!==null&&km<=currentKm)?"attention":"scheduled";
}
export function sharePercent(value:number,total:number){
 return total>0?Math.max(0,Math.min(100,value/total*100)):0;
}
