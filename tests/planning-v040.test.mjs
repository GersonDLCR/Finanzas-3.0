import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog as c} from "../app/lib/catalog.ts";
import {buildEntry,buildReversal} from "../app/lib/ledger.ts";
import {emptyPlanning,saveBudget,currentBudgets,budgetStatus,spendFor,saveGoal,goalSchedule,goalReserved,reserveFunds,accountReserved,actualBalance,decodePlanning} from "../app/lib/planning.ts";
import {buildAgenda,emptyInsights} from "../app/lib/insights.ts";
import {emptyOperations} from "../app/lib/operations.ts";
import {emptyVehicles} from "../app/lib/vehicles.ts";
import {emptyFleet} from "../app/lib/fleet.ts";
import {emptyBusiness} from "../app/lib/business.ts";
import {emptyTax} from "../app/lib/tax.ts";
import {emptyWork} from "../app/lib/work.ts";
import {healthy,inspectRaw} from "../app/lib/backup.ts";
import {workspaceKey} from "../app/lib/workspaces.ts";
const start="2026-12-01",today="2026-12-15",uuid=n=>"12345678-1234-4123-8123-"+String(n).padStart(12,"0");
const income=buildEntry({date:start,account:"Efectivo",category:"Trabajo",amount:"1000",label:"Ingreso ficticio",type:"income"},"local-planning-income",c);
const goal={id:uuid(1),name:"Fondo ficticio",purpose:"Emergencias domésticas",kind:"emergency",account:"Efectivo",target:80000,created:start,deadline:"2027-02-01",frequency:"weekly",contribution:10000,archived:false};
const budget={id:uuid(2),period:"2026-12",category:"Hogar",limit:50000,threshold:80,active:true,date:start};
const reserve=(data,id,date,amount,to,from,reason)=>reserveFunds(data,{id:uuid(id),date,amount,...(to?{to}:{}),...(from?{from}:{}),...(reason?{reason}:{})},c,[income],false);
test("RF-068 reserva inicial 200 de 1000, objetivo 800 y liquidez real intacta",()=>{
 const d=reserve(saveGoal(emptyPlanning,goal,c),3,start,20000,goal.id,undefined,"Reserva inicial");
 assert.equal(goalReserved(d,goal.id),20000);assert.equal(actualBalance("Efectivo",today,[income],c,false)-accountReserved(d,"Efectivo"),80000);
 assert.equal(goalReserved(d,goal.id)/goal.target,0.25);assert.equal(actualBalance("Efectivo",today,[income],c,false),100000);
});
test("RF-069 aportes 30 y 70 en fechas distintas cubren 100 previstos sin crear reservas",()=>{
 let d=saveGoal(emptyPlanning,goal,c);d=reserve(d,3,"2026-12-04",3000,goal.id);d=reserve(d,4,"2026-12-07",7000,goal.id);
 const snapshot=JSON.stringify(d),p=goalSchedule(d,goal,"2026-12-08");assert.equal(p.expected,10000);assert.equal(p.covered,10000);assert.equal(p.shortfall,0);assert.equal(p.next.date,"2026-12-15");assert.equal(p.next.pending,10000);assert.equal(goalReserved(d,goal.id),10000);assert.equal(JSON.stringify(d),snapshot);
 assert.equal(goalSchedule(d,goal,"2026-12-15").shortfall,10000);
 const a=buildAgenda({entries:[income],catalog:c,seeded:false,today:"2026-12-15",cards:[],vehicles:emptyVehicles,fleet:emptyFleet,operations:emptyOperations,planning:d,business:emptyBusiness,tax:emptyTax,work:emptyWork,settings:emptyInsights});
 const event=a.find(e=>e.id==="goal-contribution:"+goal.id);assert.equal(event.amount,10000);assert.equal(event.direction,"reference");assert.equal(event.date,"2026-12-15");
});
test("RF-069 vencimientos mensuales anclados a fin de mes, anticipos, liberación y límite objetivo",()=>{
 const g={...goal,created:"2026-12-31",deadline:"2027-04-30",frequency:"monthly",target:25000,contribution:10000};
 let d=saveGoal(emptyPlanning,g,c);d=reserve(d,3,"2027-01-02",15000,g.id);
 let p=goalSchedule(d,g,"2027-02-28");assert.deepEqual(p.rows.map(r=>[r.date,r.amount,r.applied]),[["2027-01-31",10000,10000],["2027-02-28",10000,5000],["2027-03-31",5000,0]]);assert.equal(p.shortfall,5000);
 d=reserve(d,4,"2027-03-01",5000,undefined,g.id,"Liberación parcial");p=goalSchedule(d,g,"2027-03-01");assert.equal(p.shortfall,10000);assert.equal(goalReserved(d,g.id),10000);
});
test("RF-071 reasignación 50 y liberación 30, propósito, objetivo versionado y respaldo",()=>{
 const b={...goal,id:uuid(5),name:"Viaje ficticio",kind:"goal"};
 let d=saveGoal(saveGoal(emptyPlanning,goal,c),b,c);d=reserve(d,3,start,20000,goal.id);d=reserve(d,4,"2026-12-02",5000,b.id,goal.id,"Reasignación aprobada");d=reserve(d,6,"2026-12-03",3000,undefined,goal.id,"Gasto previsto");
 assert.equal(goalReserved(d,goal.id),12000);assert.equal(goalReserved(d,b.id),5000);assert.equal(actualBalance("Efectivo",today,[income],c,false)-accountReserved(d,"Efectivo"),83000);
 d=saveGoal(d,{...goal,target:60000,contribution:5000},c,false,{date:"2026-12-10",reason:"Ajuste de objetivo"});assert.equal(d.goalHistory[0].before.target,80000);
 assert.equal(goalSchedule(d,d.goals[0],"2026-12-08").expected,10000);assert.equal(goalSchedule(d,d.goals[0],today).expected,10000);
 assert.deepEqual(decodePlanning(JSON.stringify(d),c),d);assert.throws(()=>decodePlanning(JSON.stringify({...d,goals:d.goals.map(g=>g.id===goal.id?{...g,target:70000}:g)}),c));
 const key=workspaceKey("personal");assert.ok(healthy(inspectRaw({[key]:JSON.stringify([income]),[key+":planning:v1"]:JSON.stringify(d)})));
 assert.throws(()=>saveGoal(d,{...goal,target:10000},c,false,{date:today,reason:"Ajuste inválido"}));assert.throws(()=>saveGoal(d,{...goal,target:60000},c,false,{date:today,reason:""}));
});
test("RF-072 corte histórico, cambio 500 a 600, gasto 320; reversión posterior no borra operación del corte previo",()=>{
 let d=saveBudget(emptyPlanning,budget,c);d=saveBudget(d,{...budget,limit:60000,date:"2026-12-10",reason:"Ajuste autorizado"},c);
 const spend=buildEntry({date:"2026-12-05",account:"Efectivo",category:"Hogar",amount:"320",label:"Compra ficticia",type:"expense"},"local-budget-pref",c),r=buildReversal(spend,"local-budget-rev",[spend],"2026-12-20"),rows=[r,spend];
 const previous=currentBudgets(d,"2026-12-09")[0],current=currentBudgets(d,today)[0];assert.equal(previous.limit,50000);assert.equal(current.limit,60000);
 assert.equal(budgetStatus(previous,spendFor(budget.period,budget.category,rows,c,false,"2026-12-09")).remaining,18000);
 assert.equal(budgetStatus(current,spendFor(budget.period,budget.category,rows,c,false,today)).remaining,28000);
 assert.equal(spendFor(budget.period,budget.category,rows,c,false,"2026-12-20"),0);assert.deepEqual(decodePlanning(JSON.stringify(d),c),d);
});
