import {test} from "node:test";
import assert from "node:assert/strict";
import {dueRows,dueOverview,contractMatches,dueState} from "../app/lib/obligation-view.ts";
const today="2026-12-23";
const rows=[{due:"2026-12-22",pending:100},{due:today,pending:200},{due:"2026-12-30",pending:300},{due:"2026-12-30",pending:40},{due:"2027-01-01",pending:500},{due:"2026-12-22",pending:0}];
test("vencimientos vencidos, hoy y futuros son excluyentes; próxima fecha suma solo su saldo",()=>{const v=dueOverview(rows,today);assert.equal(v.pending,1140);assert.equal(v.overdue,100);assert.equal(v.today,200);assert.equal(v.nextDate,"2026-12-30");assert.equal(v.nextAmount,340);assert.deepEqual(v.counts,{all:6,pending:5,overdue:1,today:1,upcoming:3,paid:1});});
test("filtros conservan las filas originales y no incluyen pagadas en vencidas",()=>{assert.deepEqual(dueRows(rows,"overdue",today),[rows[0]]);assert.deepEqual(dueRows(rows,"today",today),[rows[1]]);assert.deepEqual(dueRows(rows,"paid",today),[rows[5]]);assert.equal(dueState(rows[1],today),"today");assert.equal(dueState(rows[5],today),"paid");});
test("clasificación de contratos pendientes, vencidos y liquidados, incluidas listas vacías",()=>{assert(contractMatches(rows,"active",today));assert(contractMatches(rows,"overdue",today));assert(!contractMatches(rows,"settled",today));assert(contractMatches([],"settled",today));assert(contractMatches([rows[5]],"settled",today));assert.equal(dueOverview([],today).nextDate,null);});
