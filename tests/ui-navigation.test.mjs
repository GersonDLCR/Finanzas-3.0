import {test} from "node:test";
import assert from "node:assert/strict";
import {moduleIds,resolveModule,normalizeSearch,searchMatches,workflows} from "../app/lib/ui-navigation.ts";
test("las 23 rutas son únicas y válidas, rutas ajenas vuelven al dashboard",()=>{assert.equal(moduleIds.length,23);assert.equal(new Set(moduleIds).size,23);for(const id of moduleIds)assert.equal(resolveModule("#"+id),id);for(const hash of ["","#main-content","#invalid","#%"])assert.equal(resolveModule(hash),"dashboard");});
test("búsqueda tolera acentos, mayúsculas y varias palabras",()=>{assert.equal(normalizeSearch("  Conciliación "),"conciliacion");assert(searchMatches("Gestión de préstamos y deudas","PRESTAMOS gestion"));assert(!searchMatches("Tarjetas","tarjeta vehiculo"));});
test("cada módulo tiene ayuda y enlaces válidos a otros módulos",()=>{for(const id of moduleIds){assert(workflows[id].hint);assert(workflows[id].links.length>=2);assert(workflows[id].links.every(link=>moduleIds.includes(link)&&link!==id));}});

test("espacios: filtra por nombre/tipo, ordena el activo y no muta el registro",async()=>{
 const {filterSpaces}=await import("../app/lib/ui-navigation.ts");
 const spaces=[{id:"a",name:"Mi hogar",type:"family"},{id:"b",name:"Óptica demo",type:"business"},{id:"c",name:"Mi trabajo",type:"work"}];
 assert.deepEqual(filterSpaces(spaces,"","all","b").map(w=>w.id),["b","a","c"]);
 assert.deepEqual(filterSpaces(spaces,"optica empresarial","all","a").map(w=>w.id),["b"]);
 assert.deepEqual(filterSpaces(spaces,"hogar","business","a"),[]);
 assert.deepEqual(filterSpaces(spaces,"","work","a").map(w=>w.id),["c"]);
 assert.equal(spaces[0].id,"a");
});
