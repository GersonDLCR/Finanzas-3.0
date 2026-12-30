// Deterministic fictional QA records, built with the same domain functions as the UI.
import {defaultCatalog,replaceAccount,replaceCategory,type Catalog} from "./catalog.ts";
import {buildEntry,buildReversal,type Entry,type MovementInput} from "./ledger.ts";
import {buildOccurrence,validateRule,addMatch,reconciliationRows,type Operations} from "./operations.ts";
import {buildCardEntry,reverseCardEntry,validateCard,type Card} from "./cards.ts";
import {buildLoanOpening,buildLoanPayment,reverseLoanEntry,type Contract} from "./loans.ts";
import {emptyPlanning,saveBudget,saveGoal,reserveFunds,spendFor,type Goal} from "./planning.ts";
import {buildAssetOpening,buildAssetEvent,addValuation,type Valuation} from "./assets.ts";
import {emptyVehicles,saveVehicle,addVehicleDoc,addReading,buildVehicleExpense,type Vehicle} from "./vehicles.ts";
import {emptyFleet,addTire,addTireEvent,addFleetFile,closeFleetFile,addFleetLink} from "./fleet.ts";
import {emptyWork,addShift,buildReceipt,buildWorkCost,addWorkLink,type Shift} from "./work.ts";
import {emptyBusiness,saveProduct,saveParty,buildBusinessInvoice,buildSettlement,reverseBusiness,type Product,type Invoice} from "./business.ts";
import {emptyTax,demoRule,saveTax,buildHonorIssue,buildHonorCollection,addEvidence,addTaxPayment,reverseTax,type Obligation} from "./tax.ts";
import {emptyInsights,saveInsights} from "./insights.ts";
import {decodeWorkspaces,defaultSpaces,validateWorkspace,workspaceKey,type Workspace} from "./workspaces.ts";
import {registryKey,inspectRaw,healthy,type RawData} from "./backup.ts";

export const scenarioDate="2026-12-23";
const start="2026-11-01",d="2026-12-20",today=scenarioDate;
const uuid=(n:number)=>"c0ffee00-0000-4000-8000-"+String(n).padStart(12,"0");
export const scenarioSpaces:Workspace[]=[
 {id:"space-"+uuid(1),name:"Demo integral · Finanzas",type:"personal"},
 {id:"space-"+uuid(2),name:"Demo familiar · Hogar",type:"family"},
 {id:"space-"+uuid(3),name:"Demo comercial · Tienda",type:"business"},
];
export const integralScenarioId=scenarioSpaces[0].id;
const amount=(minor:number)=>(minor/100).toFixed(2);
const bank="Cuenta bancaria",cash="Efectivo",wallet="Billetera digital";
const debit="acct-"+uuid(10),usd="acct-"+uuid(11),eur="acct-"+uuid(12),old="acct-"+uuid(13);
const sub="cat-"+uuid(20),sub2="cat-"+uuid(21);
function catalog():Catalog{
 let c=defaultCatalog;
 for(const a of [
  {id:debit,name:"Fondo de reserva ficticio",type:"savings" as const,opening:1500000},
  {id:usd,name:"Cuenta dólares demo",type:"bank" as const,opening:120000,currency:"USD" as const,openingRate:3750000},
  {id:eur,name:"Cuenta euros demo",type:"bank" as const,opening:50000,currency:"EUR" as const,openingRate:4100000},
  {id:old,name:"Cuenta anterior archivada",type:"bank" as const,opening:0,archived:true},
 ]) c=replaceAccount(c,{archived:false,openingDate:start,...a});
 c=replaceCategory(c,{id:sub,name:"Supermercado",type:"expense",parentId:"Alimentación",archived:false});
 c=replaceCategory(c,{id:sub2,name:"Servicios digitales",type:"expense",parentId:"Hogar",archived:false});
 c=replaceCategory(c,{id:"cat-"+uuid(22),name:"Categoría histórica",type:"expense",parentId:"Otros",archived:true});
 return c;
}
function createSpace(w:Workspace,mode:number):RawData{
 const c=catalog(),all:Entry[]=[],data:RawData={},base=workspaceKey(w.id);
 let serial=1000;
 const id=(label:string)=>"local-"+label+"-demo-"+serial++;
 const push=(e:Entry)=>{all.unshift(e);return e;};
 const movement=(i:MovementInput)=>push(buildEntry(i,id("mov"),c));
 const put=(suffix:string,value:unknown)=>{data[base+suffix]=JSON.stringify(value);};
 const pay=(date:string,label:string,category:string,account:string,value:number,type:"income"|"expense"="expense")=>movement({date,label,category,account,amount:amount(value),type});
 pay(start,"Cobro inicial por servicios ficticios","Trabajo",bank,2200000,"income");
 const expenseLabels=[["Mercado semanal",sub],["Almuerzo y refrigerio","Alimentación"],["Movilidad urbana","Transporte"],["Internet y streaming",sub2],["Consulta y farmacia","Salud"],["Material educativo","Educación"],["Mantenimiento del hogar","Hogar"],["Compra personal","Otros"]];
 // Two complete visible reporting periods, varying daily activity, with all amounts in cents.
 for(const month of ["2026-11","2026-12"]){
  const days=month.endsWith("11")?30:23;
  for(let day=1;day<=days;day++){
   const date=month+"-"+String(day).padStart(2,"0");
   if(day%3===1)pay(date,mode===2?"Cobro comercial complementario":mode===1?"Aporte familiar":"Servicio independiente","Trabajo",bank,28000+day*1300,"income");
   const count=mode===0?3:mode===1?2:1;
   for(let j=0;j<count;j++){
    const [label,category]=expenseLabels[(day+j*3+mode)%expenseLabels.length];
    pay(date,label,category,[cash,bank,wallet][(day+j)%3],900+(day*791+j*173+mode*331)%12500);
   }
   if(day%7===0)movement({date,label:"Distribución entre cuentas",category:"Otros",account:bank,destination:cash,amount:"250",type:"transfer"});
  }
 }
 if(mode===0){
  movement({date:d,label:"Cambio PEN a USD",category:"Otros",account:bank,destination:usd,amount:"375",destinationAmount:"100",type:"transfer"});
  movement({date:d,label:"Honorario internacional",category:"Trabajo",account:usd,amount:"220",rate:"3.75",type:"income"});
  movement({date:d,label:"Suscripción en euros",category:"Otros",account:eur,amount:"15",rate:"4.10",type:"expense"});
  movement({date:d,label:"Compra con pago combinado",category:"Hogar",account:cash,amount:"75",type:"expense",splits:[{account:cash,amount:"37.50"},{account:usd,amount:"10",rate:"3.75"}]});
  movement({date:d,label:"Compra detallada de útiles",category:"Educación",account:bank,amount:"42.50",type:"expense",items:[{name:"Cuaderno",type:"product",quantity:"5",unitPrice:"7.50"},{name:"Impresión",type:"service",quantity:"10",unitPrice:"0.50"}]});
  const mistake=pay(d,"Registro duplicado corregido","Otros",cash,17900);push(buildReversal(mistake,id("rev"),all));
  const ops:Operations={rules:[],matches:[]};
  for(const [i,label,category,frequency,paused] of [[1,"Internet mensual","Hogar","monthly",false],[2,"Mercado semanal","Alimentación","weekly",false],[3,"Suscripción suspendida","Otros","monthly",true]] as const){
   const rule=validateRule({id:uuid(100+i),label,category,frequency,paused,account:bank,amount:i===1?"85":"120",start:"2026-11-05",type:"expense"},c);
   ops.rules.push(rule);if(!paused)push(buildOccurrence(rule,rule.start,"",all,c,today));
  }
  const full=pay(d,"Extracto mensual conciliado","Otros",bank,14000),partial=pay(d,"Compra conciliada parcialmente","Hogar",bank,15000),voided=pay(d,"Abono con conciliación anulada","Trabajo",bank,22000,"income");
  for(const [i,e,minor] of [[1,full,14000],[2,partial,6000],[3,voided,22000]] as const){
   ops.matches=addMatch({id:uuid(110+i),account:bank,date:d,reference:"Extracto ficticio "+i,amount:e.amount<0?-minor:minor,allocations:[{movement:e.id,minor}],voided:false},ops.matches,reconciliationRows(all,c,false),c);
  }
  ops.matches=ops.matches.map(m=>m.id===uuid(113)?{...m,voided:true}:m);
  put(":operations:v1",ops);

  const cards:Card[]=[{id:"card-"+uuid(30),name:"Crédito clásica DEMO",issuer:"Emisor ficticio",last4:"0001",limit:300000,opened:start,cutDay:10,dueDay:20,archived:false},{id:"card-"+uuid(31),name:"Crédito premium DEMO",issuer:"Emisor ficticio",last4:"0002",limit:200000,opened:start,cutDay:15,dueDay:25,archived:false},{id:"card-"+uuid(32),name:"Tarjeta sin deuda",issuer:"Emisor ficticio",last4:"0003",limit:80000,opened:start,cutDay:12,dueDay:22,archived:false},{id:"card-"+uuid(33),name:"Tarjeta cancelada",issuer:"Emisor ficticio",last4:"0004",limit:50000,opened:start,cutDay:12,dueDay:22,archived:true}].map(validateCard);
  const charge=(card:Card,date:string,label:string,value:string,installments=1)=>push(buildCardEntry(card,{type:"charge",date,label,category:"Hogar",amount:value,installments},id("card"),all,c,today));
  const cardPay=(card:Card,date:string,value:string)=>push(buildCardEntry(card,{type:"payment",date,label:"Abono tarjeta",category:"",amount:value,account:bank},id("card"),all,c,today));
  const purchase=charge(cards[0],"2026-11-06","Electrodoméstico en cuotas","900",6);
  charge(cards[0],"2026-11-12","Compra supermercado","220");cardPay(cards[0],"2026-11-20","150");
  charge(cards[0],"2026-12-05","Compra en 3 cuotas","450",3);
  push(buildCardEntry(cards[0],{type:"refund",date:"2026-12-11",label:"Devolución parcial de compra",category:"",amount:"50",refundOf:purchase.id},id("card"),all,c,today));
  push(buildCardEntry(cards[0],{type:"charge",date:d,label:"Comisión facturada",category:"Otros",amount:"15",chargeType:"fee",installments:1},id("card"),all,c,today));
  charge(cards[1],"2026-12-08","Compra de alto consumo","1800",3);
  const err=charge(cards[1],d,"Compra anulada","20");push(reverseCardEntry(cards[1],err,id("card-rev"),all));
  charge(cards[2],"2026-11-08","Compra liquidada","200");cardPay(cards[2],"2026-11-18","200");
  const international=validateCard({id:"card-"+uuid(34),name:"Tarjeta USD DEMO",issuer:"Emisor ficticio",last4:"0005",limit:100000,opened:start,cutDay:12,dueDay:22,archived:false,currency:"USD"});cards.push(international);
  push(buildCardEntry(international,{type:"charge",date:d,label:"Compra internacional",category:"Otros",amount:"100",rate:"3.75",installments:2},id("card"),all,c,today));
  push(buildCardEntry(international,{type:"payment",date:today,label:"Pago USD desde PEN",category:"",amount:"25",account:bank,sourceAmount:"95"},id("card"),all,c,today));
  push(buildCardEntry(cards[0],{type:"advance",date:today,label:"Disposición de efectivo",category:"",amount:"80",account:cash},id("card"),all,c,today));
  put(":cards:v1",cards);

  const contract:Contract={direction:"received",party:"Entidad ficticia",principal:240000,annualRate:12,method:"simple",frequency:"monthly",count:6,fee:200,insurance:100};
  for(let i=0;i<6;i++){
   const terms:Contract={...contract,direction:i>=3?"granted":"received",party:(i>=3?"Deudor":"Acreedor")+" ficticio "+(i+1),principal:i===2||i===5?60000:240000,annualRate:i===2||i===5?0:12,fee:i===2||i===5?0:200,insurance:i>=3||i===2?0:100,count:i===2||i===5?2:6,frequency:i%2===1?"weekly":"monthly"};
   const e=push(buildLoanOpening(id("loan"),"2026-11-03",["Préstamo personal","Deuda vencida","Deuda cancelada","Préstamo a tercero","Cobro vencido","Préstamo liquidado"][i],bank,terms,c,today));
   if(i!==1&&i!==4){const p=push(buildLoanPayment(id("loan"),e,"2026-12-12",bank,i===2||i===5?"600":"200","REF-DEMO",all,c,today));if(i===3){const bad=push(buildLoanPayment(id("loan"),e,d,bank,"25","Corrección",all,c,today));push(reverseLoanEntry(bad,id("loan-rev"),all));}void p;}
  }
  for(const [i,variant] of ["prepay","refinance","mora"].entries()){
   const e=push(buildLoanOpening(id("loan"),i===2?"2026-11-05":"2026-12-05",["Deuda amortizada","Deuda refinanciada","Deuda con mora"][i],bank,{...contract,frequency:i===2?"weekly":"monthly"},c,today));
   push(buildLoanPayment(id("loan"),e,d,bank,i===2?"10":"200","CASO-DEMO",all,c,today,false,variant as "prepay"|"refinance"|"mora",variant==="refinance"?{annualRate:18,method:"simple",frequency:"monthly",fee:0,insurance:0,count:8}:undefined));
  }
  const car=push(buildAssetOpening(id("asset"),start,"Vehículo patrimonial ficticio",bank,{type:"vehicle",cost:3500000,salvage:500000,months:60,source:"existing",restriction:""},c,today));
  const laptop=push(buildAssetOpening(id("asset"),start,"Laptop de trabajo",bank,{type:"equipment",cost:320000,salvage:0,months:36,source:"purchase",restriction:""},c,today));
  const land=push(buildAssetOpening(id("asset"),start,"Terreno ficticio",bank,{type:"land",cost:5000000,salvage:0,months:0,source:"existing",restriction:"Restricción de venta simulada"},c,today));
  const inv=push(buildAssetOpening(id("asset"),start,"Depósito de prueba",bank,{type:"deposit",cost:100000,salvage:0,months:0,source:"purchase",restriction:"Plazo fijo de prueba"},c,today));
  push(buildAssetEvent(id("asset"),car.id,"depreciate",d,bank,"",all,c,today));
  push(buildAssetEvent(id("asset"),laptop.id,"depreciate",d,bank,"",all,c,today));
  push(buildAssetEvent(id("asset"),inv.id,"yield",d,bank,"15",all,c,today));
  const sold=push(buildAssetOpening(id("asset"),start,"Equipo vendido",bank,{type:"equipment",cost:60000,salvage:0,months:0,source:"purchase",restriction:""},c,today));
  push(buildAssetEvent(id("asset"),sold.id,"sell",d,bank,"450",all,c,today));
  const obsolete=push(buildAssetOpening(id("asset"),start,"Equipo dado de baja",bank,{type:"equipment",cost:15000,salvage:0,months:0,source:"existing",restriction:""},c,today));push(buildAssetEvent(id("asset"),obsolete.id,"writeoff",d,bank,"",all,c,today));
  const lot=push(buildAssetOpening(id("asset"),start,"Lote de inversión DEMO",bank,{type:"investment",cost:100000,salvage:0,months:0,source:"purchase",restriction:"",lot:{units:10,reference:"FICTICIO-LOTE-10"}},c,today));
  push(buildAssetEvent(id("asset"),lot.id,"sell",d,bank,"520",all,c,today,false,{units:4,fee:0,reference:"FICTICIO-VENTA-4"}));
  let values:Valuation[]=[];values=addValuation(values,all,{id:id("value"),asset:land.id,date:d,value:5200000,note:"Tasación ficticia"},today);put(":assets-values:v1",values);

  const v:Vehicle={id:"vehicle-demo-integral",name:"Taxi SUV DEMO",kind:"suv",brand:"Marca ficticia",model:"Modelo demo",year:2018,version:"2.0",plate:"",vin:"",engine:"2.0",color:"Gris",transmission:"Manual",fuels:["gasoline","gnv"],date:start,km:60000,assetId:car.id,loanId:"",archived:false};
  let vs=saveVehicle(emptyVehicles,v,all,today);
  const vehi=(date:string,km:number,i:number)=>push(buildVehicleExpense(id("fuel"),v.id,{date,category:"Transporte",account:cash,amount:"",type:"fuel",km,place:"Estación ficticia",note:"",fuel:[{fuel:"gasoline",quantity:String(2+i%4),unitPrice:"13.50",full:false},{fuel:"gnv",quantity:String(6+i%3),unitPrice:"1.65",full:false}]},vs,all,c,today));
  let fleet=emptyFleet,work=emptyWork;
  for(let i=0;i<4;i++){const tire={id:"tire-demo-"+i,vehicle:v.id,name:"Neumático "+(i+1),size:"205/60 R16",dot:"0126",date:start,depth:8,price:21000};fleet=addTire(fleet,vs,tire,today);fleet=addTireEvent(fleet,vs,{id:"event-mount-"+i,tire:tire.id,date:start,km:60000,action:"mount",position:(["frontLeft","frontRight","rearLeft","rearRight"] as const)[i],swap:false,depth:8,note:"Montaje inicial"},all,today);}
  let km=60000;
  for(let i=0;i<28;i++){
   const date=i<14?"2026-11-"+String(2+i*2).padStart(2,"0"):"2026-12-"+String(1+i-14).padStart(2,"0");
   const kmStart=km;km+=95+i*2;
   const fuel=vehi(date,km,i);
   const shift:Shift={id:"shift-demo-"+i,name:"Jornada taxi "+(i+1),kind:"taxi",vehicle:v.id,date,start:"07:00",endDate:date,end:"17:00",breakMinutes:60,kmStart,kmEnd:km,channels:[{id:"channel-app-"+i,name:"Aplicativo",trips:12+i%4,gross:18000+i*200,commission:2500,discount:500,bonus:1000,note:""},{id:"channel-street-"+i,name:"Calle",trips:4,gross:7000,commission:0,discount:0,bonus:0,note:""}],note:"Jornada ficticia"};
   work=addShift(work,shift,vs,today);
   work=addWorkLink(work,{id:"work-link-"+i,shift:shift.id,entry:fuel.id},all,c);
   if(i%5!==0)push(buildReceipt(id("work"),shift.id,{date,account:bank,category:"Trabajo",channel:shift.channels[0].id,net:i%3===0?"50":amount(16000+i*200),commission:i%3===0?"10":"25",commissionCategory:"Transporte"},work,all,c,today));
   push(buildReceipt(id("work"),shift.id,{date,account:cash,category:"Trabajo",channel:shift.channels[1].id,net:"70",commission:"0",commissionCategory:"Transporte"},work,all,c,today));
   if(i%4===0)push(buildWorkCost(id("workcost"),shift.id,{date,label:"Peaje de jornada",account:cash,category:"Transporte",amount:"6.50"},work,c,today));
  }
  km+=100;const service=push(buildVehicleExpense(id("service"),v.id,{date:d,km,category:"Transporte",account:bank,amount:"185",type:"service",place:"Taller ficticio",note:"",service:{kind:"preventive",description:"Cambio de aceite y filtro",responsible:"Taller demo",days:1,nextDate:"2027-01-15",nextKm:km+400}},vs,all,c,today));
  vs=addReading(vs,{id:"reading-demo",vehicle:v.id,date:today,km:km+100,note:"Control de kilometraje"},all,today);
  vs=addVehicleDoc(vs,{id:"doc-soat-demo",vehicle:v.id,kind:"soat",issuer:"Aseguradora ficticia",reference:"DEMO-SOAT",issued:"2026-01-01",expires:"2026-12-22",note:"Vencido"},today);
  const vehicle2={...v,id:"vehicle-demo-second",name:"Auto familiar DEMO",fuels:["gasoline"] as Vehicle["fuels"],assetId:"",km:24000};
  vs=saveVehicle(vs,vehicle2,all,today);
  vs=addVehicleDoc(vs,{id:"doc-soat-second",vehicle:vehicle2.id,kind:"soat",issuer:"Aseguradora ficticia",reference:"DEMO-SOAT-2",issued:"2026-01-01",expires:"2027-01-05",note:"Próximo"},today);
  fleet=addTireEvent(fleet,vs,{id:"event-inspect-demo",tire:"tire-demo-0",date:today,km:km+100,action:"inspect",position:"",swap:false,depth:3.5,note:"Revisar desgaste"},all,today);
  const file={id:"file-demo-1",vehicle:v.id,kind:"claim" as const,title:"Siniestro ficticio",date:start,provider:"Aseguradora demo",reference:"REF",detail:"Revisión de daños",estimate:85000,due:"2027-01-08",dueKm:null,closed:false};
  fleet=addFleetFile(fleet,vs,file,today);fleet=addFleetLink(fleet,vs,{id:"fleet-link-demo",target:file.id,entry:service.id},all,c);fleet=addFleetFile(fleet,vs,{...file,id:"file-demo-2",title:"Caso cerrado ficticio"},today);fleet=closeFleetFile(fleet,vs,"file-demo-2",today);
  put(":vehicles:v1",vs);put(":fleet:v1",fleet);put(":work:v1",work);
 }
 if(mode!==1){
  let business=emptyBusiness;
  const products:Product[]=[
   {id:"product-demo-1",sku:"DEMO-001",name:"Montura de muestra",kind:"product",unit:"unidad",minimum:8,price:9000,archived:false},
   {id:"product-demo-2",sku:"DEMO-002",name:"Accesorio de muestra",kind:"product",unit:"unidad",minimum:5,price:1500,archived:false},
   {id:"product-demo-3",sku:"DEMO-003",name:"Artículo sin existencias",kind:"product",unit:"unidad",minimum:3,price:2000,archived:false},
   {id:"product-demo-4",sku:"DEMO-004",name:"Servicio técnico ficticio",kind:"service",unit:"servicio",minimum:0,price:6000,archived:false},
  ];for(const p of products)business=saveProduct(business,p);
  const parties=Array.from({length:8},(_,i)=>({id:"party-demo-"+i,name:(i<3?"Proveedor ficticio ":"Cliente ficticio ")+(i+1),document:"",contact:"",role:i<3?"supplier" as const:"customer" as const,archived:false}));for(const p of parties)business=saveParty(business,p);
  const line=(p:Product,quantity:number,price=p.price)=>({product:p.id,name:p.name,kind:p.kind,quantity,price});
  const invoice=(date:string,action:Invoice["action"],i:number,lines:Invoice["lines"],paid:number,due:string)=>{
   const party=parties[action==="purchase"?i%3:3+i%5];return push(buildBusinessInvoice(id("invoice"),date,{action,party:party.id,partyName:party.name,reference:(action==="purchase"?"COMP-":"VENT-")+i,due,lines,paid,account:paid?bank:"",category:"Trabajo",costCategory:"Transporte"},all,c,today,business));
  };
  invoice("2026-11-02","purchase",1,[line(products[0],80,4500),line(products[1],100,700)],180000,"2026-11-20");
  const purchase=invoice("2026-11-03","purchase",2,[line(products[0],30,4600),line(products[1],40,750)],0,"2026-12-15");
  const pendingSales:Entry[]=[];
  for(let i=0;i<36;i++){
   const date=i<18?"2026-11-"+String(i+5).padStart(2,"0"):"2026-12-"+String(i-17).padStart(2,"0");
   const lines=[line(products[0],2),line(products[1],3),...(i%3===0?[line(products[3],1)]:[])];
   const total=lines.reduce((n,l)=>n+l.price*l.quantity,0);
   const sale=invoice(date,"sale",i+10,lines,i%3===0?total:i%3===1?Math.floor(total/2):0,i%2===0?"2026-12-22":"2027-01-12");
   if(i%5===1&&i%3!==0)pendingSales.push(sale);
  }
  push(buildSettlement(id("settlement"),d,{action:"settlement",invoice:purchase.id,paid:50000,account:bank,reference:"PAGO-DEMO"},all,c,today));
  for(const sale of pendingSales)push(buildSettlement(id("settlement"),d,{action:"settlement",invoice:sale.id,paid:1000,account:bank,reference:"COBRO-DEMO"},all,c,today));
  invoice(d,"sale",98,[line(products[0],34),line(products[1],30)],0,"2027-01-15");
  const wrong=invoice(d,"sale",99,[line(products[3],1)],6000,d);push(reverseBusiness(id("business-rev"),wrong,all));put(":business:v1",business);
  // Tax records remain explicitly fictional; no valid RUC or communications.
  let tax=saveTax({...emptyTax,profile:{name:"Contribuyente ficticio",ruc:"",regime:mode===2?"rmt":"fourth",activity:"Escenario de capacitación"},suspensions:[{id:"suspension-demo",from:"2026-12-18",to:"2026-12-31",reference:"CONSTANCIA FICTICIA"}]});
  for(let i=0;i<12;i++){
   const date=i<6?"2026-11-"+String(10+i).padStart(2,"0"):i<11?"2026-12-"+String(5+i).padStart(2,"0"):d;
   const gross=i%2===0?200000:120000,agent=i%3!==1,suspended=i===11;
   const e=push(buildHonorIssue(id("honor"),date,{action:"issue",reference:"RHE-DEMO-"+i,client:"Cliente ficticio "+i,concept:"Servicio profesional ficticio",due:i%2===0?"2026-12-19":"2027-01-10",gross,category:"Trabajo",agent,rule:demoRule,suspension:suspended?"suspension-demo":""},all,c,today,tax));
   if(i%3!==0){const paid=i%3===1?gross:gross/2,withheld=agent&&!suspended&&gross>demoRule.threshold?Math.round(paid*.08):0;const receipt=push(buildHonorCollection(id("honor-collect"),today,{action:"collect",issue:e.id,gross:paid,withheld,account:bank,reference:"COBRO-"+i},all,c,today));if(i===8)push(reverseTax(id("honor-rev"),receipt,all));}
  }
  for(let i=0;i<6;i++)tax=addEvidence(tax,{id:"evidence-demo-"+i,date:d,type:i%2===0?"sale":"purchase",document:"Factura",party:"Tercero ficticio",reference:"FACT-DEMO-"+i,base:30000+i*10000,rate:1800,eligible:i%2===1&&i!==5,business:"",note:"Supuesto de prueba"},all,today);
  const obligations:Obligation[]=[{id:"obligation-demo-1",period:"2026-11",due:"2026-12-15",kind:"igv",name:"IGV ficticio vencido",amount:12000,reference:"DEMO"},{id:"obligation-demo-2",period:"2026-12",due:"2027-01-15",kind:"income",name:"Renta ficticia parcial",amount:8000,reference:"DEMO"},{id:"obligation-demo-3",period:"2026-11",due:"2026-12-18",kind:"fourth",name:"Obligación ficticia pagada",amount:4500,reference:"DEMO"}];
  tax=saveTax({...tax,obligations});
  tax=addTaxPayment(tax,{id:"tax-payment-1",obligation:obligations[1].id,date:d,amount:2000,reference:"PAGO PARCIAL",entry:"",voided:false},all,c,today);
  tax=addTaxPayment(tax,{id:"tax-payment-2",obligation:obligations[2].id,date:d,amount:4500,reference:"PAGO TOTAL",entry:"",voided:false},all,c,today);
  put(":tax:v1",tax);
 }
 let planning=emptyPlanning;
 for(const [i,category,limit] of [[1,"Alimentación",10000],[2,"Hogar",2000000],[3,"Transporte",60000],[4,"Salud",30000],[5,"Educación",75000]] as const)planning=saveBudget(planning,{id:uuid(200+i),period:"2026-12",category,limit,threshold:80,active:true,date:d},c);
 const spent=spendFor("2026-12","Otros",all,c,false);
 if(spent>0)planning=saveBudget(planning,{id:uuid(206),period:"2026-12",category:"Otros",limit:spent,threshold:80,active:true,date:d},c);
 const healthSpent=spendFor("2026-12","Salud",all,c,false);
 if(healthSpent>0)planning=saveBudget(planning,{id:uuid(204),period:"2026-12",category:"Salud",limit:Math.ceil(healthSpent/0.9),threshold:80,active:true,date:today},c);
 const goals:Goal[]=[{id:uuid(220),name:"Fondo de emergencia",kind:"emergency",account:debit,target:300000,created:start,deadline:"2027-06-30",frequency:"monthly",contribution:25000,archived:false},{id:uuid(221),name:"Viaje completado",kind:"goal",account:debit,target:100000,created:start,deadline:"2027-01-15",frequency:"flexible",contribution:0,archived:false},{id:uuid(222),name:"Ahorro USD",kind:"goal",account:usd,target:100000,created:start,deadline:"2027-06-30",frequency:"monthly",contribution:10000,archived:false}];
 for(const g of goals)planning=saveGoal(planning,g,c);
 for(const [i,goal,value] of [[1,goals[0],120000],[2,goals[1],100000],[3,goals[2],30000]] as const)planning=reserveFunds(planning,{id:uuid(230+i),date:d,amount:value,to:goal.id},c,all,false);
 put(":planning:v1",planning);
 const settings=saveInsights({...emptyInsights,reminders:Array.from({length:14},(_,i)=>({id:"reminder-demo-"+i,title:["Revisión de presupuesto","Pago programado","Verificar comprobante","Renovar documento"][i%4]+" "+(i+1),date:i<7?"2026-12-"+String(17+i).padStart(2,"0"):"2027-01-"+String(i-6).padStart(2,"0"),note:"Recordatorio ficticio",entry:i%3===0?all[i].id:"",done:i%5===0})),documents:Array.from({length:20},(_,i)=>({id:"document-demo-"+i,name:["Comprobante","Contrato","Extracto","Referencia"][i%4]+" ficticio "+(i+1),date:d,kind:(["receipt","contract","statement","other"] as const)[i%4],reference:"REF-DEMO-"+i,entry:i%3===0?"":all[i].id,note:"Sin archivos adjuntos",archived:i%7===0}))});
 put(":insights:v1",settings);put(":catalog:v1",c);put("",all);
 return data;
}
export function buildScenarioData():RawData{
 const result:RawData={[registryKey]:JSON.stringify([...defaultSpaces,...scenarioSpaces])};
 scenarioSpaces.forEach((w,i)=>Object.assign(result,createSpace(w,i)));
 const inspection=inspectRaw(result);if(!healthy(inspection))throw Error("Datos demo inconsistentes: "+JSON.stringify(inspection));
 return result;
}
// Merge only new spaces; fail closed if a name, id, capacity, or integrity conflict occurs.
export function mergeScenarioData(before:RawData,scenarios:RawData):RawData{
 const existing=decodeWorkspaces(before[registryKey]??null);
 if(existing.some(w=>scenarioSpaces.some(s=>s.id===w.id)))throw Error("Ya existen escenarios de prueba; no se reemplazarán.");
 if(existing.length+scenarioSpaces.length>20)throw Error("Se necesitan tres espacios libres (máximo 20).");
 const combined=[...existing];for(const w of scenarioSpaces)combined.push(validateWorkspace(w,combined));
 const next:RawData={...before,[registryKey]:JSON.stringify(combined)};
 for(const [key,value] of Object.entries(scenarios)){if(key===registryKey)continue;if(Object.hasOwn(next,key))throw Error("Ya existe información de un escenario; no se sobrescribirá.");next[key]=value;}
 const checked=inspectRaw(next);if(!healthy(checked))throw Error("Se detectaron inconsistencias locales o en los escenarios. Verifica integridad antes de cargar.");
 return next;
}
