import test from "node:test";
import assert from "node:assert/strict";
import {fingerprintFile,reviseDocument,canonicalDocument} from "../app/lib/document-reference.ts";
import {decodeInsights,emptyInsights} from "../app/lib/insights.ts";
import {createHash} from "node:crypto";
const old={id:"document-demo",name:"Referencia",date:"2026-12-01",kind:"receipt",reference:"DEMO",entry:"",note:"",archived:false};
const now="2026-12-30T12:00:00.000Z",later="2026-12-30T12:01:00.000Z";
test("huella del contenido local y formato permitido, ZIP y tamaño rechazados",async()=>{
 const bytes=Buffer.from("%PDF-1.7\nDEMO");const f=await fingerprintFile(new Blob([bytes]));
 assert.equal(f.sha256,createHash("sha256").update(bytes).digest("hex"));assert.equal(f.mime,"application/pdf");
 await assert.rejects(fingerprintFile(new Blob(["PK\x03\x04DEMO-zip"])),/Firma/);
 await assert.rejects(fingerprintFile(new Blob([new Uint8Array(5*1024*1024+1)])),/5 MiB/);
});
test("ediciones documentales conservan referencias y huellas previas; rechaza versión obsoleta",async()=>{
 const f1=await fingerprintFile(new Blob(["%PDF-1.7\nDemo 1"])),f2=await fingerprintFile(new Blob(["%PDF-1.7\nDemo 2"]));
 const a=reviseDocument(undefined,{...old,fingerprint:f1},0,"",now,[]);
 const b=reviseDocument(a,{...old,reference:"V2",fingerprint:f2},1,"Cambio ficticio",later,[]);
 assert.equal(b.history[0].fingerprint.sha256,f1.sha256);assert.equal(b.fingerprint.sha256,f2.sha256);assert.equal(b.history[0].reference,"DEMO");
 assert.throws(()=>reviseDocument(b,old,1,"Stale",later,[]),/cambió/);
 assert.throws(()=>reviseDocument(a,old,1,"",later,[]));assert.throws(()=>reviseDocument(a,{...old,entry:"local-ausente"},1,"Test",later,[]),/Asiento/);
 assert.deepEqual(decodeInsights(JSON.stringify({...emptyInsights,documents:[b]})).documents,[b]);
 assert.throws(()=>canonicalDocument({...b,fingerprint:{...f2,sha256:"corrupto"}}));
 assert.deepEqual(canonicalDocument(old),old);
});
