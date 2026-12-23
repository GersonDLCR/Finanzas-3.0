import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog as c} from "../app/lib/catalog.ts";
import {decodeEntries,isBalanced,buildReversal} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
import {netWorth} from "../app/lib/assets.ts";
import {emptyBusiness,saveProduct,saveParty,decodeBusiness,buildBusinessInvoice,buildSettlement,reverseBusiness,stockState,outstanding,businessSummary} from "../app/lib/business.ts";
const today="2026-12-23",date="2026-12-20",party={id:"party-demo",name:"Comercial Demo",document:"00000000",contact:"",role:"both",archived:false};
const product={id:"product-demo",sku:"P-001",name:"Producto Demo",kind:"product",unit:"unidad",minimum:2,price:2000,archived:false},service={...product,id:"product-service",sku:"S-001",name:"Servicio Demo",kind:"service",minimum:0};
const d=saveParty(saveProduct(saveProduct(emptyBusiness,product),service),party);
const line=(p,quantity,price)=>({product:p.id,name:p.name,kind:p.kind,quantity,price});
const invoice=(id,action,lines,paid,all=[],over={})=>buildBusinessInvoice(id,date,{action,party:party.id,partyName:party.name,reference:id,due:today,lines,paid,account:paid?"Efectivo":"",category:"Trabajo",costCategory:"Transporte",...over},all,c,today,d);
test("catálogo: SKU único, documento único, archivo, identidad estable",()=>{
 assert.deepEqual(decodeBusiness(JSON.stringify(d)),d);
 assert.throws(()=>saveProduct(d,{...product,id:"product-copy"}));
 assert.throws(()=>saveParty(d,{...party,id:"party-copy"}));
 assert.throws(()=>saveProduct(d,{...product,kind:"service",minimum:0}));
 assert.equal(saveProduct(d,{...product,archived:true}).products.find(p=>p.id===product.id).archived,true);
});
test("compra mixta en crédito, venta y promedio ponderado sin doble ingreso ni gasto",()=>{
 const a=invoice("local-buy","purchase",[line(product,10,1000),line(service,1,500)],3000);
 const b=invoice("local-buy2","purchase",[line(product,5,1600)],8000,[a]);
 const sale=invoice("local-sale","sale",[line(product,4,2500),line(service,1,2000)],5000,[b,a]);
 const rows=[sale,b,a];assert.ok(rows.every(isBalanced));assert.deepEqual(stockState(rows).get(product.id),{quantity:11,value:13200});
 assert.equal(outstanding(a,rows),7500);assert.equal(outstanding(sale,rows),7000);
 const report=businessSummary(rows,date,today);assert.deepEqual([report.sales,report.purchases,report.cost,report.margin,report.receivable,report.payable,report.inventory],[12000,18500,5300,6700,7000,7500,13200]);
 const sum=summarize("2026-12",rows,false,c);assert.deepEqual([sum.income,sum.expense,sum.net,sum.balance],[12000,5300,6700,-6000]);
 const worth=netWorth(rows,c,false,today,[]);assert.equal(worth.inventory,13200);assert.equal(worth.net,6700);
 assert.deepEqual(decodeEntries(JSON.stringify(rows),c),rows);
});
test("cobros y pagos parciales liquidan obligaciones sin repetir ventas o compras",()=>{
 const buy=invoice("local-buy","purchase",[line(product,10,1000)],0);
 const sale=invoice("local-sale","sale",[line(product,4,2000)],0,[buy]);
 const settle=(id,invoice,paid,all)=>buildSettlement(id,today,{action:"settlement",invoice,paid,account:"Efectivo",reference:""},all,c,today);
 const a=settle("local-cash",sale.id,3000,[sale,buy]);const b=settle("local-pay",buy.id,2000,[a,sale,buy]);const rows=[b,a,sale,buy];
 assert.equal(outstanding(sale,rows),5000);assert.equal(outstanding(buy,rows),8000);
 assert.throws(()=>settle("local-excess",sale.id,5001,rows));
 const sum=summarize("2026-12",rows,false,c);assert.deepEqual([sum.income,sum.expense,sum.net,sum.balance],[8000,4000,4000,1000]);
 assert.deepEqual(decodeEntries(JSON.stringify(rows),c),rows);
});
test("reversión ordenada conserva historial y stock, rechaza reversión general o fuera de orden",()=>{
 const buy=invoice("local-buy","purchase",[line(product,3,100)],0);
 const sale=invoice("local-sale","sale",[line(product,2,200)],0,[buy]);
 assert.throws(()=>reverseBusiness("local-rev",buy,[sale,buy]));assert.throws(()=>buildReversal(sale,"local-rev",[]));
 const rev=reverseBusiness("local-rev",sale,[sale,buy]);const rows=[rev,sale,buy];
 assert.deepEqual(stockState(rows).get(product.id),{quantity:3,value:300});assert.equal(businessSummary(rows,date,today).sales,0);
 const rev2=reverseBusiness("local-rev2",buy,rows);assert.deepEqual(decodeEntries(JSON.stringify([rev2,...rows]),c),[rev2,...rows]);assert.equal(stockState([rev2,...rows]).size,0);
});
test("validaciones: sin stock, referencia repetida, exceso, duplicados, tercero, fechas y redondeo exacto",()=>{
 const a=invoice("local-buy","purchase",[line(product,2,100)],0);
 for(const [lines,paid,over] of [[[line(product,3,200)],0,{}],[[line(product,1,200),line(product,1,200)],0,{}],[[line(product,1,200)],201,{}],[[line(product,1,200)],0,{party:"party-invalid"}],[[line(product,1,200)],0,{due:"2026-11-01"}]])assert.throws(()=>invoice("local-bad","sale",lines,paid,[a],over));
 assert.throws(()=>invoice("local-other","purchase",[line(product,1,100)],0,[a],{reference:a.business.reference}));
 const b=invoice("local-buy2","purchase",[line(product,1,101)],0,[a]);
 const x=invoice("local-sell1","sale",[line(product,1,200)],0,[b,a]);const y=invoice("local-sell2","sale",[line(product,2,200)],0,[x,b,a]);
 assert.deepEqual(stockState([y,x,b,a]).get(product.id),{quantity:0,value:0});assert.equal(businessSummary([y,x,b,a],date,today).cost,301);
});
