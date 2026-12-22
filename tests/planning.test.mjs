import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog,replaceAccount,replaceCategory} from "../app/lib/catalog.ts";
import {buildEntry,buildReversal} from "../app/lib/ledger.ts";
import {buildLoanOpening,buildLoanPayment} from "../app/lib/loans.ts";
import {emptyPlanning,saveBudget,currentBudgets,budgetStatus,spendFor,saveGoal,reserveFunds,goalReserved,accountReserved,actualBalance,decodePlanning} from "../app/lib/planning.ts";
const d="2026-12-22",cat=defaultCatalog,uuid=n=>"12345678-1234-4123-8123-"+String(n).padStart(12,"0");
const budget={id:uuid(1),period:"2026-12",category:"Hogar",limit:10000,threshold:80,active:true,date:d};
const goal={id:uuid(2),name:"Emergencia",kind:"emergency",account:"Efectivo",target:100000,created:d,deadline:"2027-12-22",frequency:"monthly",contribution:10000,archived:false};
const second={...goal,id:uuid(3),name:"Viaje",kind:"goal"};
const income=buildEntry({date:d,account:"Efectivo",category:"Trabajo",amount:"1000",label:"Ingreso de prueba",type:"income"},"local-income",cat);
const reserve=(data,amount,to,from,id=4,entries=[income])=>reserveFunds(data,{id:uuid(id),date:d,amount,...(to?{to}:{}),...(from?{from}:{})},cat,entries,false);
test("presupuesto versionado, alcance único, mensual/anual y umbrales",()=>{
 const a=saveBudget(emptyPlanning,budget,cat),b=saveBudget(a,{...budget,limit:20000},cat);assert.equal(currentBudgets(b)[0].limit,20000);assert.equal(b.budgets.length,2);assert.throws(()=>saveBudget(b,{...budget,id:uuid(8)},cat));assert.equal(budgetStatus(budget,8000).status,"warning");assert.equal(budgetStatus(budget,10000).status,"limit");assert.equal(budgetStatus(budget,11000).status,"exceeded");assert.deepEqual(decodePlanning(JSON.stringify(b),cat),b);
 const annual=saveBudget(b,{...budget,id:uuid(5),period:"2026"},cat);assert.equal(currentBudgets(annual).length,2);
});
test("gastos reales por categoría y subcategoría, transferencias, reversiones, año",()=>{
 const child={id:"cat-"+uuid(10),name:"Servicios",type:"expense",parentId:"Hogar",archived:false},c=replaceCategory(cat,child);const make=(id,category,amount,date=d)=>buildEntry({date,account:"Efectivo",category,amount,label:id,type:"expense"},"local-"+id,c);
 const a=make("a",child.id,"80"),b=make("b","Hogar","20"),prev=make("prev","Hogar","50","2026-11-22"),r=buildReversal(a,"local-r",[a,b,prev]),t=buildEntry({date:d,account:"Efectivo",destination:"Cuenta bancaria",amount:"100",label:"Transfer",category:"Otros",type:"transfer"},"local-t",c);
 assert.equal(spendFor("2026-12","Hogar",[a,b,t],c,false),10000);assert.equal(spendFor("2026-12",child.id,[a,b,t],c,false),8000);assert.equal(spendFor("2026","Hogar",[a,b,prev],c,false),15000);assert.equal(spendFor("2026-12","*",[r,a,b,t],c,false),2000);
});
test("límite general incluye intereses de deuda pero no capital",()=>{
 const e=buildLoanOpening("local-loan-1",d,"Deuda","Efectivo",{direction:"received",party:"Prueba",principal:100000,annualRate:12,method:"simple",frequency:"monthly",count:4,fee:200,insurance:100},cat,d),p=buildLoanPayment("local-loan-2",e,d,"Efectivo","100","",[e],cat,d);
 assert.equal(spendFor("2026-12","*",[e,p],cat,false),1300);
});
test("reserva inicial, aportes, liberación, reasignación atómica y no doble conteo",()=>{
 let data=saveGoal(saveGoal(emptyPlanning,goal,cat),second,cat);data=reserve(data,60000,goal.id,undefined);data=reserve(data,10000,second.id,goal.id,5);assert.equal(goalReserved(data,goal.id),50000);assert.equal(goalReserved(data,second.id),10000);assert.equal(accountReserved(data,"Efectivo"),60000);data=reserve(data,5000,undefined,second.id,6);assert.equal(accountReserved(data,"Efectivo"),55000);assert.equal(actualBalance("Efectivo",d,[income],cat,false),100000);assert.deepEqual(decodePlanning(JSON.stringify(data),cat),data);assert.throws(()=>reserve(data,50000,second.id,undefined,7));assert.throws(()=>reserve(data,9000,undefined,second.id,7));assert.throws(()=>saveGoal(data,{...goal,target:40000},cat));assert.throws(()=>saveGoal(data,{...goal,archived:true},cat));
});
test("monedas separadas y respaldo insuficiente cuando se gasta después de reservar",()=>{
 const a={id:"acct-"+uuid(11),name:"USD",type:"bank",currency:"USD",opening:50000,openingRate:3750000,openingDate:"2026-12-01",archived:false},c=replaceAccount(cat,a),g={...goal,account:a.id,target:50000},h={...second,account:"Efectivo"};
 let data=saveGoal(saveGoal(emptyPlanning,g,c),h,c);data=reserveFunds(data,{id:uuid(12),date:d,to:g.id,amount:40000},c,[],false);
 assert.throws(()=>reserveFunds(data,{id:uuid(13),date:d,from:g.id,to:h.id,amount:5000},c,[],false));
 const expense=buildEntry({date:d,account:a.id,category:"Otros",amount:"200",rate:"3.75",label:"Compra",type:"expense"},"local-x",c);
 assert.equal(actualBalance(a.id,d,[expense],c,false)-accountReserved(data,a.id),-10000);assert.throws(()=>reserveFunds(data,{id:uuid(14),date:d,to:g.id,amount:100},c,[expense],false));assert.deepEqual(decodePlanning(JSON.stringify(data),c),data);
});
test("rechaza reserva huérfana, duplicada y registro dañado",()=>{
 assert.throws(()=>decodePlanning(JSON.stringify({...emptyPlanning,reserves:[{id:uuid(2),date:d,to:uuid(3),amount:10}]}),cat));assert.throws(()=>decodePlanning('{"goals":[]}',cat));const data=saveGoal(emptyPlanning,goal,cat);assert.throws(()=>reserve(data,100000,goal.id,undefined,4,[]));
});
