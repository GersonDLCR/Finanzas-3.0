import test from "node:test";
import assert from "node:assert/strict";
import {registryKey,suffixes,isFinancialKey,collectRaw,inspectRaw,healthy,makeBackup,parseBackup,replaceRaw,lockIds} from "../app/lib/backup.ts";
import {defaultSpaces,workspaceKey} from "../app/lib/workspaces.ts";
import {buildEntry,buildReversal} from "../app/lib/ledger.ts";
import {emptyInsights} from "../app/lib/insights.ts";
import {defaultCatalog} from "../app/lib/catalog.ts";
const key=workspaceKey("personal"),family=workspaceKey("family"),createdAt="2026-12-23T10:00:00.000Z";
const e=buildEntry({date:"2026-12-23",label:"Ingreso ficticio",category:"Trabajo",account:"Efectivo",amount:"100",type:"income"},"local-backup-1"),r=buildReversal(e,"local-backup-r",[]);
const data={[registryKey]:JSON.stringify(defaultSpaces),[key]:JSON.stringify([r,e]),[family]:JSON.stringify([e]),[key+":catalog:v1"]:JSON.stringify(defaultCatalog),[key+":insights:v1"]:JSON.stringify({...emptyInsights,documents:[{id:"document-demo",name:"Comprobante",date:"2026-12-23",kind:"receipt",reference:"TEST",entry:e.id,note:"",archived:false}]})};
class Memory{
 constructor(data){this.m=new Map(Object.entries(data));this.fail="";}
 get length(){return this.m.size;} key(i){return [...this.m.keys()][i]??null;} getItem(k){return this.m.get(k)??null;} setItem(k,v){if(this.fail===k){this.fail="";throw Error("quota");}this.m.set(k,v);}removeItem(k){this.m.delete(k);}
}
test("allowlist incluye los registros admitidos por espacio y excluye sesiones, credenciales y claves externas",()=>{
 for(const suffix of suffixes)assert.ok(isFinancialKey(key+suffix));
 for(const bad of ["gliwy:active-space:v1","next-auth.session-token","gliwy:local-demo:v1:secret","gliwy:space:personal:entries:v1","unrelated"])assert.equal(isFinancialKey(bad),false);
 const s=new Memory({...data,token:"private","next-auth.session-token":"private"});assert.deepEqual(collectRaw(s),data);
});
test("verificación y restauración exacta de varios espacios con reversión y referencias",async()=>{
 const x=inspectRaw(data);assert.ok(healthy(x));assert.equal(x.entries,3);assert.deepEqual(lockIds(data),["business","family","personal"]);
 const copy=await makeBackup(data,createdAt);const result=await parseBackup(JSON.stringify(copy));assert.deepEqual(result.backup.data,data);
 const s=new Memory({[key]:JSON.stringify([e]),[family+":insights:v1"]:JSON.stringify(emptyInsights),unrelated:"unchanged"});
 replaceRaw(s,result.backup.data);assert.deepEqual(collectRaw(s),data);assert.equal(s.getItem("unrelated"),"unchanged");
});
test("checksum, versión, claves desconocidas y JSON dañado se rechazan",async()=>{
 const copy=await makeBackup(data,createdAt);
 await assert.rejects(parseBackup(JSON.stringify({...copy,sha256:"0".repeat(64)})),/huella/);
 await assert.rejects(parseBackup(JSON.stringify({...copy,version:2})),/versión/);
 await assert.rejects(parseBackup(JSON.stringify(await makeBackup({...data,secret:"unknown"},createdAt))),/Formato/);
 await assert.rejects(parseBackup("{"));
});
test("registro vacío, duplicados, partidas manipuladas y referencias huérfanas no se aceptan",async()=>{
 for(const next of [{...data,[key]:""},{...data,[key]:JSON.stringify([e,e])},{...data,[key]:JSON.stringify([{...e,postings:[{...e.postings[0],debit:1},e.postings[1]]}])},{...data,[key]:"[]"},{...data,[key+":cards:v1"]:"invalid"},{...data,[registryKey]:"[]"}]){
  assert.equal(healthy(inspectRaw(next)),false);await assert.rejects(parseBackup(JSON.stringify(await makeBackup(next,createdAt))),/inconsistencias/);
 }
});
test("reversión de cambios si falla una escritura, sin afectar otras claves",()=>{
 const before={[key]:JSON.stringify([e]),[family+":insights:v1"]:JSON.stringify(emptyInsights)},s=new Memory({...before,other:"keep"});s.fail=family;
 assert.throws(()=>replaceRaw(s,data),/estado previo/);assert.deepEqual(collectRaw(s),before);assert.equal(s.getItem("other"),"keep");
});
test("prueba de volumen: 1000 movimientos por espacio, sin pérdidas ni desequilibrio",async()=>{
 const rows=Array.from({length:1000},(_,i)=>({...e,id:"local-volume-"+i})),d={[key]:JSON.stringify(rows),[family]:JSON.stringify(rows),[workspaceKey("business")]:JSON.stringify(rows)};
 const x=inspectRaw(d);assert.ok(healthy(x));assert.equal(x.entries,3000);const copy=await makeBackup(d,createdAt);assert.equal((await parseBackup(JSON.stringify(copy))).inspection.entries,3000);
});
test("compatibilidad con registro v1 de movimiento sin tipo ni asientos almacenados",async()=>{
 const {id,date,label,category,account,amount}=e,d={[key]:JSON.stringify([{id,date,label,category,account,amount}])};
 assert.ok(healthy(inspectRaw(d)));assert.equal((await parseBackup(JSON.stringify(await makeBackup(d,createdAt)))).inspection.entries,1);
});

test("integridad detecta vencimiento recurrente confirmado y omitido a la vez",async()=>{
 const {buildOccurrence,validateRule}=await import("../app/lib/operations.ts");
 const {defaultCatalog}=await import("../app/lib/catalog.ts");
 const rule=validateRule({id:"12345678-1234-4123-8123-123456789aaa",label:"Internet",type:"expense",account:"Efectivo",category:"Otros",amount:"20",start:"2026-12-01",frequency:"monthly",paused:false},defaultCatalog);
 const entry=buildOccurrence(rule,rule.start,"",[],defaultCatalog,"2026-12-23");
 const raw={"gliwy:local-demo:v1":JSON.stringify([entry]),"gliwy:local-demo:v1:operations:v1":JSON.stringify({rules:[{...rule,skipped:[rule.start]}],matches:[]})};
 const {inspectRaw,healthy}=await import("../app/lib/backup.ts");assert(!healthy(inspectRaw(raw)));
});
