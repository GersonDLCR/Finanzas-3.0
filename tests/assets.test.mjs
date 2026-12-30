import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog,replaceAccount} from "../app/lib/catalog.ts";
import {buildAssetOpening,buildAssetEvent,reverseAssetEntry,assetState,elapsedMonths,depreciationTarget,addValuation,decodeValuations,netWorth} from "../app/lib/assets.ts";
import {decodeEntries,isBalanced,buildReversal} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
import {buildLoanOpening} from "../app/lib/loans.ts";
const c=defaultCatalog,today="2026-12-22",date="2026-11-01",terms={type:"vehicle",cost:100000,salvage:0,months:10,source:"purchase",restriction:""};
const open=(t=terms,id="local-bien")=>buildAssetOpening(id,date,"Prueba","Efectivo",t,c,today);
const event=(action,amount,rows,id="local-event",d=today)=>buildAssetEvent(id,rows.at(-1).id,action,d,"Efectivo",amount,rows,c,today);
const sum=rows=>summarize("2026-12",rows,false,c);
const worth=(rows,values=[],d=today)=>netWorth(rows,c,false,d,values);
test("adquisición patrimonial: compra no es gasto, alta inicial no es ingreso",()=>{const a=open(),b=open({...terms,source:"existing"},"local-existing");assert.ok(isBalanced(a));assert.ok(isBalanced(b));assert.equal(sum([a]).balance,-100000);assert.equal(sum([a]).expense,0);assert.equal(worth([a]).net,0);assert.equal(worth([a,b]).net,100000);assert.deepEqual(decodeEntries(JSON.stringify([b,a]),c),[b,a]);});
test("depreciación lineal por meses completos, residuo exacto y sin duplicación",()=>{const a=open(),d=event("depreciate","",[a]);assert.ok(isBalanced(d));assert.equal(d.asset.value,10000);assert.equal(assetState(a.id,[d,a]).book,90000);assert.equal(sum([d,a]).expense,10000);assert.equal(sum([d,a]).balance,-100000);assert.throws(()=>event("depreciate","",[d,a],"local-repeat"));assert.equal(elapsedMonths("2026-01-31","2026-02-28"),1);assert.equal(elapsedMonths("2026-01-31","2026-02-27"),0);assert.equal(depreciationTarget({...terms,cost:100001,salvage:1,months:3},"2026-01-31","2026-04-30"),100000);});
test("venta con ganancia o pérdida y baja completa, sin duplicar ingreso",()=>{const a=open(),d=event("depreciate","",[a]),s=event("sell","950",[d,a],"local-sale"),loss=event("sell","850",[d,a],"local-loss"),w=event("writeoff","",[d,a],"local-baja");for(const e of [s,loss,w])assert.ok(isBalanced(e));assert.equal(sum([s,d,a]).income,5000);assert.equal(sum([s,d,a]).expense,10000);assert.equal(sum([s,d,a]).balance,-5000);assert.equal(worth([s,d,a]).book,0);assert.equal(sum([loss,d,a]).expense,15000);assert.equal(sum([w,d,a]).expense,100000);assert.throws(()=>event("yield","10",[s,d,a]));assert.deepEqual(decodeEntries(JSON.stringify([s,d,a]),c),[s,d,a]);});
test("rendimiento realizado, valoración informativa, corte histórico",()=>{const a=open({...terms,type:"deposit",months:0}),y=event("yield","20",[a]),v=addValuation([], [y,a],{id:"local-v",asset:a.id,date:today,value:120000,note:"estimación"},today);assert.equal(sum([y,a]).income,2000);assert.equal(worth([y,a],v).net,2000);assert.equal(worth([y,a],v).estimated,22000);assert.equal(worth([y,a],v,"2026-12-01").estimated,0);assert.deepEqual(decodeValuations(JSON.stringify(v)),v);assert.throws(()=>addValuation(v,[a],{...v[0],id:"local-v2",date:"2026-12-23"},today));assert.throws(()=>open({...terms,type:"land"}));});
test("reversión especializada en orden, reconstrucción rechaza manipulación",()=>{const a=open(),d=event("depreciate","",[a]),s=event("sell","950",[d,a],"local-sale"),rows=[s,d,a];assert.throws(()=>reverseAssetEntry(d,"local-r",rows));assert.throws(()=>buildReversal(s,"local-r",rows));const r=reverseAssetEntry(s,"local-r",rows);assert.ok(isBalanced(r));assert.equal(assetState(a.id,[r,...rows]).book,90000);assert.equal(assetState(a.id,[r,...rows]).disposal,undefined);assert.deepEqual(decodeEntries(JSON.stringify([r,...rows]),c),[r,...rows]);assert.deepEqual(decodeEntries(JSON.stringify([{...d,postings:[]},a]),c),[a]);assert.deepEqual(decodeEntries(JSON.stringify([d]),c),[]);});
test("patrimonio incluye préstamos, y equivalentes históricos de cuentas USD",()=>{const catalog=replaceAccount(c,{id:"acct-12345678-1234-4123-8123-000000000001",name:"USD",type:"bank",currency:"USD",opening:10000,openingRate:3750000,openingDate:date,archived:false});const debt=buildLoanOpening("local-loan-worth",date,"Deuda","Efectivo",{direction:"received",party:"Prueba",principal:100000,annualRate:0,method:"simple",frequency:"monthly",count:4,fee:0,insurance:0},catalog,today);const w=netWorth([debt],catalog,false,today,[]);assert.equal(w.debts,100000);assert.equal(w.liquidity,137500);assert.equal(w.net,37500);});

test("lote: 10 unidades, venta de 4 por 520, costo 400 y saldo 600; valoración obsoleta",()=>{
 const a=open({...terms,type:"investment",months:0,lot:{units:10,reference:"Compra ficticia"}});
 const v=addValuation([], [a],{id:"local-v-lote",asset:a.id,date,value:120000,note:"Cotización ficticia"},today);
 const sale=buildAssetEvent("local-sale-lote",a.id,"sell",today,"Efectivo","520",[a],c,today,false,{units:4,reference:"Venta ficticia",fee:0});
 const rows=[sale,a],s=assetState(a.id,rows);
 assert.ok(isBalanced(sale));assert.equal(s.units,6);assert.equal(s.book,60000);assert.equal(s.disposal,undefined);assert.equal(sum(rows).income,52000);assert.equal(sum(rows).expense,40000);assert.equal(worth(rows,v).net,12000);assert.equal(worth(rows,v).marked,0);
 assert.equal(worth(rows,v,date).market,120000);
 assert.deepEqual(decodeEntries(JSON.stringify(rows),c),rows);
 assert.throws(()=>buildAssetEvent("local-too-many",a.id,"sell",today,"Efectivo","800",rows,c,today,false,{units:7,reference:"Exceso"}));
 assert.throws(()=>buildAssetEvent("local-no-doc",a.id,"sell",today,"Efectivo","100",rows,c,today,false,{units:1,reference:" "}));
 const final=buildAssetEvent("local-final",a.id,"sell",today,"Efectivo","780",rows,c,today,false,{units:6,reference:"Venta final",fee:1000});
 assert.equal(final.amount,77000);assert.equal(assetState(a.id,[final,...rows]).book,0);assert.ok(assetState(a.id,[final,...rows]).disposal);
 const r=reverseAssetEntry(final,"local-reverse-final",[final,...rows]);assert.equal(assetState(a.id,[r,final,...rows]).units,6);
 assert.deepEqual(decodeEntries(JSON.stringify([r,final,...rows]),c),[r,final,...rows]);
 const tampered={...sale,asset:{...sale.asset,sale:{...sale.asset.sale,cost:1}}};assert.deepEqual(decodeEntries(JSON.stringify([tampered,a]),c),[a]);
});
test("costo de lote por acumulación exacta y cargos sin inflar liquidez",()=>{
 const a=open({...terms,type:"crypto",months:0,cost:10001,lot:{units:3,reference:"Lote indivisible en centavos"}});let rows=[a];
 for(let i=0;i<3;i++){const e=buildAssetEvent("local-qty-"+i,a.id,"sell",today,"Efectivo","50",rows,c,today,false,{units:1,reference:"Venta",fee:100});assert.ok(isBalanced(e));rows=[e,...rows];}
 assert.equal(assetState(a.id,rows).recovered,10001);assert.equal(worth(rows).net,4699);assert.equal(assetState(a.id,rows).units,0);assert.deepEqual(decodeEntries(JSON.stringify(rows),c),rows);
});
test("venta de bien con cargo, referencia, baja documentada y valoración con fuente",()=>{
 const a=open(),d=event("depreciate","",[a]),rows=[d,a];
 const sale=buildAssetEvent("local-charge",a.id,"sell",today,"Efectivo","950",rows,c,today,false,{reference:"Contrato ficticio",fee:1000});
 assert.equal(sale.amount,94000);assert.equal(sum([sale,...rows]).income,5000);assert.equal(sum([sale,...rows]).expense,11000);assert.ok(isBalanced(sale));assert.deepEqual(decodeEntries(JSON.stringify([sale,...rows]),c),[sale,...rows]);
 const w=buildAssetEvent("local-write",a.id,"writeoff",today,"","",rows,c,today,false,{reference:"Destrucción ficticia"});assert.equal(w.asset.reason,"Destrucción ficticia");assert.deepEqual(decodeEntries(JSON.stringify([w,...rows]),c),[w,...rows]);
 assert.throws(()=>addValuation([],rows,{id:"local-value-empty",asset:a.id,date:today,value:100000,note:" "},today));
});
