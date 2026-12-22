import test from "node:test";
import assert from "node:assert/strict";
import {defaultCatalog,replaceAccount,replaceCategory,decodeCatalog,parseOpening,accountLabel,categoryLabel,selectableCategories} from "../app/lib/catalog.ts";
import {buildEntry,buildReversal,decodeEntries,openingEntries,isBalanced} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
const a={id:"acct-12345678-1234-4123-8123-123456789aaa",name:"Cuenta nueva",type:"savings",opening:123456,openingDate:"2026-12-15",archived:false};
const c={id:"cat-12345678-1234-4123-8123-123456789bbb",name:"Combustible",type:"expense",parentId:"Transporte",archived:false};
const catalog=()=>replaceCategory(replaceAccount(defaultCatalog,a),c);
const input={date:"2026-12-22",label:"Test",category:c.id,account:a.id,amount:"50.25",type:"expense"};
test("apertura exacta, fecha y patrimonio sin ingreso",()=>{
 const cat=catalog(),entries=openingEntries(cat),before=summarize("2026-11",[],false,cat),after=summarize("2026-12",[],false,cat);
 assert.equal(entries.length,1);assert.ok(isBalanced(entries[0]));assert.equal(entries[0].postings[1].account,"Patrimonio:Saldo inicial");
 assert.equal(before.balance,0);assert.equal(after.balance,123456);assert.equal(after.income,0);assert.equal(after.expense,0);assert.equal(after.net,0);assert.equal(after.operatingRows.length,0);
 assert.throws(()=>buildReversal(entries[0],"local-x",[]));assert.equal(parseOpening("0,00"),0);assert.equal(parseOpening("0.01"),1);assert.throws(()=>parseOpening("-1"));
});
test("cuentas personalizadas, movimientos y archivo conservan identidad",()=>{
 const initial=catalog(),e=buildEntry(input,"local-catalog",initial),edited=replaceAccount(initial,{...a,name:"Ahorro renombrado",archived:true});
 assert.equal(accountLabel(edited,a.id),"Ahorro renombrado");
 assert.throws(()=>buildEntry(input,"local-new",edited));assert.throws(()=>buildEntry({...input,date:"2026-12-14"},"local-new",initial));
 const recovered=decodeEntries(JSON.stringify([e]),edited);
 assert.deepEqual(recovered,[e]);const result=summarize("2026-12",recovered,false,edited);
 assert.equal(result.balance,123456-5025);assert.equal(result.expense,5025);assert.equal(result.balances.find(b=>b.id===a.id).archived,true);
 assert.throws(()=>replaceAccount(initial,{...a,opening:0}));assert.throws(()=>replaceAccount(initial,{...a,openingDate:"2026-12-16"}));
});
test("categorías compatibles, subcategorías y archivo",()=>{
 const cat=catalog();assert.equal(categoryLabel(cat,c.id),"Transporte / Combustible");
 assert.ok(selectableCategories(cat,"expense").some(x=>x.id===c.id));assert.ok(!selectableCategories(cat,"income").some(x=>x.id===c.id));
 assert.throws(()=>buildEntry({...input,type:"income"},"local-x",cat));
 assert.throws(()=>replaceCategory(cat,{...cat.categories.find(x=>x.id==="Transporte"),archived:true}));
 const archived=replaceCategory(cat,{...c,archived:true}), e=buildEntry(input,"local-cat",cat);
 assert.throws(()=>buildEntry(input,"local-new",archived));assert.equal(decodeEntries(JSON.stringify([e]),archived).length,1);
 assert.throws(()=>replaceCategory(cat,{...c,parentId:null}));assert.throws(()=>replaceCategory(cat,{...c,type:"income"}));
});
test("catálogo valida IDs, nombres duplicados y campos base",()=>{
 const cat=catalog();assert.deepEqual(decodeCatalog(JSON.stringify(cat)),cat);
 assert.throws(()=>replaceAccount(cat,{...a,id:"acct-12345678-1234-4123-8123-123456789aab",name:"cuenta nueva"}));
 assert.throws(()=>replaceCategory(cat,{...c,id:"cat-12345678-1234-4123-8123-123456789bbc",parentId:c.id,name:"Nivel 3"}));
 assert.throws(()=>decodeCatalog(JSON.stringify({...cat,accounts:cat.accounts.slice(1)})));
 assert.throws(()=>decodeCatalog(JSON.stringify({...cat,categories:[...cat.categories,c]})));
});
test("transferencia entre cuentas dinámicas y reversión no alteran resultado",()=>{
 const cat=catalog(),e=buildEntry({...input,type:"transfer",destination:"Efectivo"},"local-t",cat),r=buildReversal(e,"local-r",[]);
 assert.ok(isBalanced(e)&&isBalanced(r));
 const state=summarize("2026-12",[e],false,cat);assert.equal(state.balance,123456);assert.equal(state.net,0);assert.equal(state.balances.find(b=>b.id===a.id).balance,123456-5025);
 assert.equal(summarize("2026-12",[e,r],false,cat).balances.find(b=>b.id===a.id).balance,123456);
});
