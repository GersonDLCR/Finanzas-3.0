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

test("anticipaciones por origen, umbral de km y lectura independiente de resolución",async()=>{
 const {alertStatus,alertReadKey}=await import("../app/lib/insights.ts");
 const settings=saveInsights({...emptyInsights,horizon:30,sourceHorizons:{manual:1,vehiculos:2},kmThreshold:250});
 const dated={id:"reminder:test",source:"manual",title:"Recordatorio",date:"2026-12-25",detail:"Prueba"};
 const km={id:"service:test",source:"vehiculos",title:"Aceite",date:"",detail:"Por km",kmRemaining:300};
 assert.equal(alertEvents([dated,km],settings,today).length,0);
 assert.equal(alertStatus({...km,kmRemaining:200},settings,today),"Atención");
 assert.equal(alertStatus({...km,kmRemaining:-1},settings,today),"Vencido");
 const dueToday={...dated,date:today};const read=alertReadKey(dueToday,settings,today);
 assert.notEqual(read,alertReadKey(dueToday,settings,"2026-12-24"));
 assert.equal(alertEvents([dueToday],{...settings,read:[read]},today).length,1);
 assert.deepEqual(decodeInsights(JSON.stringify(settings)),settings);
 assert.throws(()=>saveInsights({...settings,sourceHorizons:{manual:0}}));assert.throws(()=>saveInsights({...settings,kmThreshold:10001}));
 assert.deepEqual(decodeInsights(JSON.stringify(emptyInsights)),emptyInsights);
});
test("pago desde agenda: aplica solo a primera cuota, reintento, saldo cambiado y reversión",async()=>{
 const {firstAgendaLoanDue,quoteAgendaLoan,buildAgendaLoanPayment}=await import("../app/lib/agenda-payment.ts");
 const {reverseLoanEntry,loanSchedule}=await import("../app/lib/loans.ts");
 const {decodeEntries}=await import("../app/lib/ledger.ts");
 const l=buildLoanOpening("local-loan-agenda",date,"Prueba","Efectivo",{direction:"received",party:"Ficticio",principal:110000,annualRate:0,method:"simple",frequency:"daily",count:2,fee:0,insurance:0},c,today);
 const events=buildAgenda({...base,entries:[l]});
 assert.equal(events.filter(e=>e.loanDue).length,1);const expected=firstAgendaLoanDue(l.id,[l],today);
 assert.equal(expected.pending,55000);assert.equal(quoteAgendaLoan(expected,"200",[l],today).remaining,35000);
 const p=buildAgendaLoanPayment("local-loan-agenda-pay",expected,today,"Efectivo","200","FICTICIO",[l],c,today);
 assert.equal(loanSchedule(l,[p,l])[0].pending,35000);
 assert.deepEqual(buildAgendaLoanPayment(p.id,expected,today,"Efectivo","200","FICTICIO",[p,l],c,today),p);
 assert.throws(()=>buildAgendaLoanPayment("local-loan-agenda-stale",expected,today,"Efectivo","200","FICTICIO",[p,l],c,today),/cambió/);
 assert.throws(()=>quoteAgendaLoan(expected,"551",[l],today),/supera/);
 assert.throws(()=>buildAgendaLoanPayment("local-loan-agenda-bad",expected,today,"No existe","200","FICTICIO",[l],c,today));
 assert.equal(buildAgenda({...base,entries:[p,l]}).find(e=>e.loanDue).amount,35000);
 const r=reverseLoanEntry(p,"local-loan-agenda-rev",[p,l]);assert.equal(firstAgendaLoanDue(l.id,[r,p,l],today).pending,55000);
 assert.deepEqual(decodeEntries(JSON.stringify([r,p,l]),c),[r,p,l]);
});

test("corte intramensual reproducible: reversión posterior, saldos, patrimonio y dashboard concilian",async()=>{
 const {summarize}=await import("../app/lib/demo.ts");
 const inc=buildEntry({date:"2026-12-01",label:"Ingreso",category:"Trabajo",account:"Efectivo",amount:"1000",type:"income"},"local-inc-cut",c);
 const exp=buildEntry({date:"2026-12-02",label:"Gasto",category:"Otros",account:"Efectivo",amount:"150",type:"expense"},"local-exp-cut",c);
 const transfer=buildEntry({date:"2026-12-03",label:"Traslado",category:"Otros",account:"Efectivo",destination:"Cuenta bancaria",amount:"200",type:"transfer"},"local-tr-cut",c);
 const rev=buildReversal(exp,"local-rev-cut",[exp,inc,transfer],"2026-12-20"),all=[rev,transfer,exp,inc];
 const a=historicalReport("2026-12","2026-12",all,c,false,"all",[],"2026-12-10");
 const dash=summarize("2026-12",all,false,c,"2026-12-10");
 assert.deepEqual([a.income,a.expense,a.net,a.balances[0].balance,a.worth.net],[100000,15000,85000,85000,85000]);
 assert.deepEqual([dash.income,dash.expense,dash.net,dash.balance],[a.income,a.expense,a.net,a.balances[0].balance]);
 assert.equal(a.rows.length,3);assert.equal(a.reversed.has(exp.id),false);
 const b=historicalReport("2026-12","2026-12",all,c,false,"all",[],"2026-12-20");assert.equal(b.net,100000);assert.equal(b.reversed.has(exp.id),true);
 assert.equal(historicalReport("2026-12","2026-12",all,c,false,"all",[],"2026-11-30").months.length,0);
});
test("indicador de caja y proyección por moneda excluyen referencias, traslados y desembolsos",async()=>{
 const {cashHealth,agendaCashProjection}=await import("../app/lib/insights.ts");
 const inc=buildEntry({date,label:"Ingreso",category:"Trabajo",account:"Efectivo",amount:"2000",type:"income"},"local-income-health",c);
 const loan=buildLoanOpening("local-loan-health",date,"Crédito","Efectivo",{direction:"received",party:"Demo",principal:100000,annualRate:0,method:"simple",frequency:"daily",count:2,fee:0,insurance:0},c,today);
 const paid=buildLoanPayment("local-loan-health-pay",loan,today,"Efectivo","500","Prueba",[loan],c,today);
 assert.deepEqual(cashHealth([paid,loan,inc],c),{receipts:200000,service:50000,ratio:25});
 assert.equal(cashHealth([paid,loan],c).ratio,null);
 const events=[{source:"manual",id:"a",title:"A",date:due,detail:"",amount:1000,currency:"PEN",direction:"in"},{source:"manual",id:"b",title:"B",date,detail:"",amount:2000,currency:"PEN",direction:"out"},{source:"manual",id:"c",title:"C",date:due,detail:"",amount:999,currency:"USD",direction:"in"},{source:"manual",id:"d",title:"D",date:due,detail:"",amount:999,currency:"PEN",direction:"reference"},{source:"manual",id:"e",title:"E",date:"",detail:"",amount:999,currency:"PEN",direction:"out"}];
 assert.deepEqual(agendaCashProjection(events,today,30,"PEN"),{expectedIn:1000,expectedOut:0,overdueIn:0,overdueOut:2000});
 assert.equal(csvCell('  =SUM(1,2)'),'"\'  =SUM(1,2)"');assert.equal(csvCell('Peña, "José"'),'"Peña, ""José"""');
});
