import test from "node:test";
import assert from "node:assert/strict";
import {defaultSpaces,decodeWorkspaces,validateWorkspace,workspaceKey,allows,authorize} from "../app/lib/workspaces.ts";
import {buildEntry} from "../app/lib/ledger.ts";
import {summarize} from "../app/lib/demo.ts";
test("espacios base y claves diferentes, datos v1 conservados",()=>{
 assert.deepEqual(decodeWorkspaces(null),defaultSpaces);
 assert.equal(workspaceKey("personal"),"gliwy:local-demo:v1");
 assert.notEqual(workspaceKey("family"),workspaceKey("business"));
 assert.throws(()=>workspaceKey("otro"));
 assert.throws(()=>decodeWorkspaces("[]"));
});
test("valida identidad estable, nombres únicos y formato de registro",()=>{
 const input={id:"space-11111111-1111-4111-8111-111111111111",name:"  Trabajo   demo ",type:"work"};
 const w=validateWorkspace(input,defaultSpaces);
 assert.equal(w.name,"Trabajo demo");
 assert.throws(()=>validateWorkspace({...input,name:"mi hogar"},defaultSpaces));
 assert.throws(()=>validateWorkspace({...input,type:"otro"},defaultSpaces));
 assert.throws(()=>validateWorkspace({...input,name:" "},defaultSpaces));
 assert.deepEqual(decodeWorkspaces(JSON.stringify([...defaultSpaces,w])),[...defaultSpaces,w]);
 assert.throws(()=>decodeWorkspaces(JSON.stringify([...defaultSpaces,w,w])));
 assert.throws(()=>decodeWorkspaces(JSON.stringify(defaultSpaces.slice(1))));
});
test("autorización de referencia deniega por defecto y por organización",()=>{
 const members=[{actorId:"a",workspaceId:"personal",active:true,role:"owner"},{actorId:"a",workspaceId:"family",active:true,role:"reader"},{actorId:"b",workspaceId:"business",active:false,role:"admin"}];
 assert.equal(authorize("a","personal","reverse",members),true);
 assert.equal(authorize("a","family","post",members),false);
 assert.equal(authorize("a","family","view",members),true);
 assert.equal(authorize("a","business","view",members),false);
 assert.equal(authorize("b","business","view",members),false);
 assert.equal(authorize("a","personal","view",[...members,members[0]]),false);
 assert.equal(allows("fake","post"),false);
 assert.equal(allows("operator","post"),true);
 assert.equal(allows("operator","reverse"),false);
 assert.equal(allows("admin","manageMembers"),false);
});
test("nuevo espacio vacío y sin heredar inversiones o saldos demo",()=>{
 const entry=buildEntry({date:"2026-12-22",label:"Saldo demo",category:"Trabajo",account:"Efectivo",type:"income",amount:"100"},"local-test");
 const personal=summarize("2026-12"),other=summarize("2026-12",[],false),changed=summarize("2026-12",[entry],false);
 assert.equal(personal.balance,543300);assert.equal(other.balance,0);assert.equal(other.rows.length,0);
 assert.equal(changed.balance,10000);assert.equal(changed.income,10000);assert.equal(changed.rows.length,1);
 assert.equal(summarize("2026-12").balance,543300);
});
