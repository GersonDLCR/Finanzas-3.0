import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog as c} from "../app/lib/catalog.ts";
import {buildLoanOpening,reverseLoanEntry} from "../app/lib/loans.ts";
import {buildAssetOpening,buildAssetEvent,reverseAssetEntry,netWorth} from "../app/lib/assets.ts";
import {addGuarantee,releaseGuarantee,assertGuaranteeHistory,decodeGuarantees,collateralSuffix} from "../app/lib/loan-collateral.ts";
import {inspectRaw,healthy} from "../app/lib/backup.ts";
import {workspaceKey} from "../app/lib/workspaces.ts";
const today="2026-12-24",date="2026-12-10";
const contract={direction:"received",party:"Ficticio",principal:100000,annualRate:0,method:"simple",frequency:"monthly",count:5,fee:0,insurance:0};
const loan=buildLoanOpening("local-loan-a",date,"Deuda","Efectivo",contract,c,today);
const asset=buildAssetOpening("local-bien",date,"Bien","Efectivo",{type:"vehicle",cost:2000000,salvage:0,months:60,source:"existing",restriction:""},c,today);
const entries=[loan,asset],g={id:"guarantee-12345678-1234-4123-8123-123456789abc",loan:loan.id,asset:asset.id,date,kind:"asset",reference:"FICTICIO"};
const sale=(d)=>buildAssetEvent("local-sale",asset.id,"sell",d,"Efectivo","10000",entries,c,today);
test("garantía auxiliar no altera patrimonio; bloquea salida antes de liberar y reversión histórica",()=>{
 const before=netWorth(entries,c,false,today,[]),rows=addGuarantee([],g,entries,today);assert.deepEqual(netWorth(entries,c,false,today,[]),before);
 assert.deepEqual(decodeGuarantees(JSON.stringify(rows)),rows);assert.throws(()=>addGuarantee(rows,{...g,id:g.id.replace("abc","def")},entries,today));assert.throws(()=>assertGuaranteeHistory(rows,[sale(today),...entries]),/liberación/);
 const released=releaseGuarantee(rows,g.id,"2026-12-20","Liberación ficticia",entries,today);assert.doesNotThrow(()=>assertGuaranteeHistory(released,[sale(today),...entries]));assert.throws(()=>assertGuaranteeHistory(released,[sale("2026-12-19"),...entries]));
 assert.throws(()=>assertGuaranteeHistory(released,[reverseAssetEntry(asset,"local-rev",entries),...entries]));assert.throws(()=>assertGuaranteeHistory(released,[reverseLoanEntry(loan,"local-loan-rev",entries),...entries]));
});
test("aval personal, referencia válida y backup detecta desvinculación o disposición incompatible",()=>{
 const personal={...g,kind:"person",asset:undefined,alias:"Aval ficticio"},rows=addGuarantee([],personal,entries,today);
 assert.equal(rows[0].alias,"Aval ficticio");assert.throws(()=>addGuarantee([], {...personal,alias:""},entries,today));
 const granted=buildLoanOpening("local-loan-g",date,"Préstamo","Efectivo",{...contract,direction:"granted"},c,today);
 assert.throws(()=>addGuarantee([], {...g,loan:granted.id},[granted,asset],today));
 const ws=workspaceKey("personal"),key=ws+collateralSuffix,linked=addGuarantee([],g,entries,today);
 assert.ok(healthy(inspectRaw({[ws]:JSON.stringify(entries),[key]:JSON.stringify(linked)})));
 assert.equal(healthy(inspectRaw({[ws]:JSON.stringify([loan]),[key]:JSON.stringify(linked)})),false);
 assert.equal(healthy(inspectRaw({[ws]:JSON.stringify([sale(today),...entries]),[key]:JSON.stringify(linked)})),false);
});
test("garantía vigente impide incluso la venta parcial de un lote",()=>{
 const lot=buildAssetOpening("local-lot",date,"Inversión ficticia","Efectivo",{type:"investment",cost:100000,salvage:0,months:0,source:"existing",restriction:"",lot:{units:10,reference:"Prueba"}},c,today);
 const history=[loan,lot],rows=addGuarantee([],{...g,asset:lot.id},history,today);
 const sale=buildAssetEvent("local-lot-sale",lot.id,"sell",today,"Efectivo","520",history,c,today,false,{units:4,reference:"Prueba"});
 assert.throws(()=>assertGuaranteeHistory(rows,[sale,...history]),/liberación/);
 const released=releaseGuarantee(rows,g.id,today,"Liberación",history,today);
 assert.doesNotThrow(()=>assertGuaranteeHistory(released,[sale,...history]));
});
