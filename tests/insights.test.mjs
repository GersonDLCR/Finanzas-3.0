import test from "node:test";
import assert from "node:assert/strict";
import {emptyInsights,decodeInsights,saveInsights,buildAgenda,eventStatus,alertEvents,eventFingerprint,historicalReport,monthRange,monthEnd,cashScenario,csvCell} from "../app/lib/insights.ts";
import {defaultCatalog as c} from "../app/lib/catalog.ts";
import {emptyOperations,buildOccurrence} from "../app/lib/operations.ts";
import {emptyPlanning} from "../app/lib/planning.ts";
import {emptyVehicles,saveVehicle,addVehicleDoc,buildVehicleExpense} from "../app/lib/vehicles.ts";
import {emptyFleet} from "../app/lib/fleet.ts";
import {emptyBusiness,buildBusinessInvoice,buildSettlement} from "../app/lib/business.ts";
import {emptyTax,demoRule,buildHonorIssue,buildHonorCollection,saveTax} from "../app/lib/tax.ts";
import {emptyWork} from "../app/lib/work.ts";
import {buildEntry,buildReversal} from "../app/lib/ledger.ts";
import {buildLoanOpening,buildLoanPayment} from "../app/lib/loans.ts";
const today="2026-12-23",date="2026-12-20",due="2026-12-24";
const base={entries:[],catalog:c,seeded:false,today,cards:[],vehicles:emptyVehicles,fleet:emptyFleet,operations:emptyOperations,planning:emptyPlanning,business:emptyBusiness,tax:emptyTax,work:emptyWork,settings:emptyInsights};
test("recurrencia próxima, alerta por plazo, recordatorios completados y preferencias",()=>{
 const rule={id:"11111111-1111-4111-8111-111111111111",label:"Pago mensual",type:"expense",account:"Efectivo",category:"Otros",amount:"20",start:date,frequency:"monthly",paused:false};
 const reminder={id:"reminder-test",title:"Recordar",date:due,note:"Nota",entry:"",done:false};
 const settings=saveInsights({...emptyInsights,reminders:[reminder,{...reminder,id:"reminder-done",done:true}]});
 const x={...base,settings,operations:{rules:[rule],matches:[]}},rows=buildAgenda(x);
 assert.equal(rows.length,2);assert.equal(eventStatus(rows[0],today,30),"Vencido");assert.equal(alertEvents(rows,settings,today).length,2);
 const e=buildOccurrence(rule,date,"",[],c,today);const next=buildAgenda({...x,entries:[e]});assert.equal(next.find(r=>r.source==="recurrentes").date,"2027-01-20");
 assert.equal(alertEvents(next,{...settings,horizon:1,enabled:["manual"]},today).length,1);
 assert.notEqual(eventFingerprint(rows[0]),eventFingerprint({...rows[0],amount:900}));
 assert.deepEqual(decodeInsights(JSON.stringify(settings)),settings);assert.throws(()=>saveInsights({...settings,horizon:0}));
});
test("obligaciones y documentos comerciales recalculan saldos y desaparecen al liquidar",()=>{
 const doc=buildBusinessInvoice("local-sale",date,{action:"sale",party:"party-test",partyName:"Cliente",reference:"V-1",due,lines:[{product:"product-demo",name:"Servicio",kind:"service",quantity:1,price:10000}],paid:0,account:"",category:"Trabajo",costCategory:"Trabajo"},[],c,today);
 const paid=buildSettlement("local-settle",today,{action:"settlement",invoice:doc.id,paid:4000,account:"Efectivo",reference:""},[doc],c,today);
 const honor=buildHonorIssue("local-honor",date,{action:"issue",reference:"RHE-1",client:"Prueba",concept:"Servicio",due,gross:20000,category:"Trabajo",agent:false,rule:demoRule,suspension:""},[],c,today,emptyTax);
 const tax=saveTax({...emptyTax,obligations:[{id:"obligation-test",period:"2026-12",due,kind:"igv",name:"IGV",amount:3000,reference:""}]});
 const rows=buildAgenda({...base,tax,entries:[paid,doc,honor]});assert.deepEqual(rows.map(x=>x.amount).sort((a,b)=>a-b),[3000,6000,20000]);
 const final=buildSettlement("local-final",today,{action:"settlement",invoice:doc.id,paid:6000,account:"Efectivo",reference:""},[paid,doc],c,today);
 const collect=buildHonorCollection("local-collect",today,{action:"collect",issue:honor.id,gross:20000,withheld:0,account:"Efectivo",reference:""},[honor],c,today);
 assert.deepEqual(buildAgenda({...base,tax,entries:[final,paid,doc,collect,honor]}).map(x=>x.amount),[3000]);
});
test("préstamos y vehículos: cuota pendiente, vencimiento actual y kilometraje",()=>{
 const l=buildLoanOpening("local-loan-test",date,"Préstamo","Efectivo",{direction:"received",party:"Demo",principal:10000,annualRate:0,method:"simple",frequency:"daily",count:2,fee:0,insurance:0},c,today);
 const vehicle={id:"vehicle-demo",name:"Auto",kind:"suv",brand:"Demo",model:"Demo",year:2015,version:"",plate:"",vin:"",engine:"",color:"",transmission:"",fuels:["gasoline"],date,km:1000,assetId:"",loanId:"",archived:false};
 let vs=saveVehicle(emptyVehicles,vehicle,[],today);vs=addVehicleDoc(vs,{id:"doc-soat",vehicle:vehicle.id,kind:"soat",issuer:"Demo",reference:"SOAT-1",issued:date,expires:due,note:""},today);
 const service=buildVehicleExpense("local-service",vehicle.id,{date,km:1100,type:"service",category:"Transporte",account:"Efectivo",amount:"20",place:"",note:"",service:{kind:"preventive",description:"Aceite",responsible:"Demo",days:0,nextDate:"",nextKm:1400}},vs,[],c,today);
 const rows=buildAgenda({...base,vehicles:vs,entries:[service,l]});assert.equal(rows.filter(e=>e.source==="deudas").length,2);assert.equal(rows.find(e=>e.id.startsWith("service:")).kmRemaining,300);assert.equal(eventStatus(rows.find(e=>e.id.startsWith("service:")),today,1),"Atención");assert.equal(rows.find(e=>e.id.startsWith("vehicle-doc:")).date,due);
 const paid=buildLoanPayment("local-loan-pay",l,today,"Efectivo","50","", [l],c,today);assert.equal(buildAgenda({...base,entries:[paid,l]}).filter(e=>e.source==="deudas").length,1);
});
test("reportes separan devengo de efectivo, transferencias y reversiones; filtros no cambian patrimonio global",()=>{
 const doc=buildBusinessInvoice("local-sale",date,{action:"sale",party:"party-test",partyName:"Cliente",reference:"V-1",due,lines:[{product:"product-demo",name:"Servicio",kind:"service",quantity:1,price:10000}],paid:0,account:"",category:"Trabajo",costCategory:"Trabajo"},[],c,today);
 const payment=buildSettlement("local-settle",today,{action:"settlement",invoice:doc.id,paid:4000,account:"Efectivo",reference:""},[doc],c,today);
 const e=buildEntry({date,label:"Gasto",category:"Otros",account:"Efectivo",amount:"10",type:"expense"},"local-expense",c);
 const rev=buildReversal(e,"local-rev",[]),transfer=buildEntry({date,label:"Traslado",category:"Otros",account:"Efectivo",destination:"Cuenta bancaria",amount:"20",type:"transfer"},"local-transfer",c);
 const all=[rev,transfer,payment,doc,e],r=historicalReport("2026-11","2026-12",all,c,false,"all");
 assert.deepEqual([r.income,r.expense,r.net,r.cash[0].net,r.balances[0].balance],[10000,0,10000,4000,4000]);assert.equal(r.rows.length,5);
 const business=historicalReport("2026-11","2026-12",all,c,false,"negocios");assert.equal(business.rows.length,2);assert.deepEqual(business.balances,r.balances);assert.equal(r.worth.net,10000);
});
test("rangos, proyección hipotética y CSV seguro",()=>{
 assert.deepEqual(monthRange("2026-11","2027-01"),["2026-11","2026-12","2027-01"]);assert.deepEqual(monthRange("2026-11","2029-01"),[]);assert.deepEqual(monthRange("2026-12","2026-11"),[]);assert.equal(monthEnd("2028-02"),"2028-02-29");
 assert.deepEqual(cashScenario(10000,3000,2000,6),{monthly:1000,end:16000});assert.equal(cashScenario(0,-1,0,6),null);assert.equal(csvCell("=1+2"),'"\'=1+2"');
});
