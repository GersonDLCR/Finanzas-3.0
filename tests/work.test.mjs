import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog as c} from "../app/lib/catalog.ts";
import {buildEntry,buildReversal,isBalanced,decodeEntries} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
import {emptyVehicles,saveVehicle,buildVehicleExpense} from "../app/lib/vehicles.ts";
import {emptyWork,addShift,decodeWork,shiftMinutes,percentageCents,channelDue,buildReceipt,channelBalance,buildWorkCost,eligibleWorkCosts,addWorkLink,shiftSummary,workReport,workScenario} from "../app/lib/work.ts";
const today="2026-12-23",date="2026-12-20",endDate="2026-12-21";
const v={id:"vehicle-test",name:"Taxi",kind:"suv",brand:"Demo",model:"Demo",year:2014,version:"",plate:"",vin:"",engine:"",color:"",transmission:"",fuels:["gasoline"],date:"2026-11-01",km:1000,assetId:"",loanId:"",archived:false};
const vs=saveVehicle(emptyVehicles,v,[],today);
const channel={id:"channel-app",name:"Aplicativo",trips:12,gross:10000,bonus:2000,commission:2000,discount:1000,note:""};
const shift={id:"shift-night",name:"Noche",kind:"taxi",vehicle:v.id,date,start:"20:00",endDate,end:"02:00",breakMinutes:30,kmStart:1000,kmEnd:1120,channels:[channel],note:""};
const d=addShift(emptyWork,shift,vs,today);
const inp={date:endDate,account:"Efectivo",category:"Trabajo",channel:channel.id,net:"40",commission:"10",commissionCategory:"Transporte"};
const receipt=(id,input,entries=[])=>buildReceipt(id,shift.id,{...inp,...input},d,entries,c,today);
test("jornada nocturna, pausas, porcentajes, validación de vehículo y solapes",()=>{
 assert.equal(shiftMinutes(shift),330);assert.equal(channelDue(channel),9000);assert.equal(percentageCents(12345,1250),1543);
 assert.deepEqual(decodeWork(JSON.stringify(d)),d);
 for(const patch of [{endDate:date},{breakMinutes:360},{kmEnd:900},{kmStart:999},{vehicle:"vehicle-missing"},{endDate:"2026-12-24"},{channels:[{...channel,commission:11000}]}])assert.throws(()=>addShift(emptyWork,{...shift,...patch},vs,today));
 assert.throws(()=>addShift(d,{...shift,id:"shift-overlap"},vs,today));
 assert.equal(addShift(d,{...shift,id:"shift-later",date:endDate,start:"03:00",end:"04:00",channels:[],breakMinutes:0},vs,today).shifts.length,2);
});
test("cobros parciales reconocen ingreso y comisión sin alterar el neto en cuenta",()=>{
 const a=receipt("local-part",{}),b=receipt("local-final",{net:"50"},[a]);
 assert.ok(isBalanced(a)&&isBalanced(b));assert.equal(channelBalance(shift,channel,[a,b]).remaining,0);
 assert.deepEqual(decodeEntries(JSON.stringify([b,a]),c),[b,a]);
 const before=summarize("2026-12"),after=summarize("2026-12",[b,a]);
 assert.equal(after.balance-before.balance,9000);assert.equal(after.income-before.income,11000);assert.equal(after.expense-before.expense,2000);
 const rev=buildReversal(a,"local-rev",[a,b]);assert.ok(isBalanced(rev));
 assert.deepEqual(decodeEntries(JSON.stringify([rev,b,a]),c),[rev,b,a]);assert.equal(channelBalance(shift,channel,[rev,b,a]).remaining,4000);
});
test("rechaza exceso, cobro anterior al cierre, futuro, o comisión restante incorrecta",()=>{
 const a=receipt("local-part",{});
 for(const patch of [{net:"51"},{net:"50",commission:"9"},{commission:"11"},{date},{date:"2026-12-24"},{net:"0"},{commissionCategory:"Inexistente"}])assert.throws(()=>receipt("local-invalid",patch,[a]));
});
test("vincular combustible o gasto existente sin duplicar y reconocer reversión",()=>{
 const a=receipt("local-part",{}),fuel=buildVehicleExpense("local-fuel",v.id,{date:endDate,km:1120,category:"Transporte",account:"Efectivo",amount:"15",type:"fuel",place:"",note:"",fuel:[{fuel:"gasoline",quantity:"2",unitPrice:"7.50",full:false}]},vs,[],c,today);
 const e=buildEntry({date:endDate,label:"Estacionamiento",category:"Transporte",account:"Efectivo",amount:"5",type:"expense"},"local-parking",c);
 const cost=buildWorkCost("local-cost",shift.id,{date:today,label:"Peaje",category:"Transporte",account:"Efectivo",amount:"3"},d,c,today);
 const all=[a,fuel,e,cost];
 assert.ok(isBalanced(cost));assert.deepEqual(eligibleWorkCosts(d,shift.id,all,c).map(x=>x.id),[fuel.id,e.id]);
 let x=addWorkLink(d,{id:"link-fuel",shift:shift.id,entry:fuel.id},all,c);x=addWorkLink(x,{id:"link-parking",shift:shift.id,entry:e.id},all,c);
 assert.throws(()=>addWorkLink(x,{id:"link-again",shift:shift.id,entry:e.id},all,c));
 let result=shiftSummary(shift,x,all);assert.equal(result.expense,2300);assert.equal(result.fuel,1500);assert.equal(result.net,1700);assert.equal(result.expected,6700);
 const rev=buildReversal(e,"local-rev",all);result=shiftSummary(shift,x,[rev,...all]);assert.equal(result.expense,1800);
 const report=workReport(x,all,date,endDate,v.id);assert.equal(report.perHour,309);assert.equal(report.perKm,14);assert.equal(report.trips,12);assert.equal(workReport(x,all,endDate,today).rows.length,0);
});
test("simulación independiente y límites",()=>{
 assert.deepEqual(workScenario(100,25,10,180,15,10),{fuel:4000,fees:2700,net:10300});
 assert.equal(workScenario(100,0,10,180,15,10),null);assert.equal(workScenario(100,25,10,180,101,10),null);assert.equal(workScenario(1e100,1,10,10,5,0),null);
});
