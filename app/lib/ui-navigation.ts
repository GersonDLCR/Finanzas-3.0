/** Preferences and navigation helpers; no financial data. */
export const moduleIds = ["dashboard","cuentas","movimientos","categorias","recurrentes","conciliacion","trabajo","tarjetas","prestamos","deudas","vehiculos","presupuesto","ahorros","patrimonio","negocios","tributacion","calendario","alertas","reportes","documentos","espacios","configuracion","desarrollo"] as const;
export type ModuleId = typeof moduleIds[number];
export function resolveModule(hash:string):ModuleId {
 const value=hash.replace(/^#/,"");
 return moduleIds.find(id=>id===value)??"dashboard";
}
export function normalizeSearch(value:string){return value.normalize("NFD").replace(/\p{Diacritic}/gu,"").toLocaleLowerCase("es").trim();}
export function searchMatches(value:string,query:string){const text=normalizeSearch(value);return normalizeSearch(query).split(/\s+/).every(word=>text.includes(word));}
export const workflows:Record<ModuleId,{hint:string;links:ModuleId[]}>={
 dashboard:{hint:"Empieza por tus cuentas, registra tus operaciones y revisa tus prioridades.",links:["cuentas","movimientos","calendario","reportes"]},
 cuentas:{hint:"Crea las cuentas que utilizas y luego registra o concilia sus operaciones.",links:["movimientos","conciliacion"]},
 movimientos:{hint:"Filtra el diario por cuenta, concepto o tipo. Abre un registro para ver su detalle.",links:["categorias","conciliacion"]},
 categorias:{hint:"Clasifica tus operaciones para que tus presupuestos y reportes sean útiles.",links:["movimientos","presupuesto"]},
 recurrentes:{hint:"Programa los ingresos y gastos frecuentes; revisa sus fechas antes de confirmar.",links:["calendario","movimientos"]},
 conciliacion:{hint:"Compara el extracto de una cuenta con las operaciones registradas.",links:["cuentas","movimientos"]},
 trabajo:{hint:"Registra tus jornadas y sus cobros y gastos; consulta también los costos del vehículo.",links:["vehiculos","reportes"]},
 tarjetas:{hint:"Distingue consumos, cuotas y pagos. Consulta tus vencimientos antes de pagar.",links:["calendario","cuentas"]},
 prestamos:{hint:"Controla el capital por cobrar y los cobros programados.",links:["calendario","reportes"]},
 deudas:{hint:"Consulta el capital pendiente, las cuotas y los próximos pagos.",links:["calendario","presupuesto"]},
 vehiculos:{hint:"Registra costos y mantenimientos para evaluar cuánto cuesta operar cada vehículo.",links:["trabajo","calendario"]},
 presupuesto:{hint:"Define límites por categoría y compara lo gastado con tu presupuesto.",links:["categorias","movimientos"]},
 ahorros:{hint:"Define una meta y registra aportes desde una cuenta; las reservas son distintas del saldo.",links:["cuentas","presupuesto"]},
 patrimonio:{hint:"Consulta bienes, valoraciones y obligaciones para entender tu patrimonio neto.",links:["deudas","reportes"]},
 negocios:{hint:"Controla compras, ventas, existencias y cobros o pagos pendientes.",links:["cuentas","reportes"]},
 tributacion:{hint:"Organiza honorarios y obligaciones de prueba; no se envía información a SUNAT.",links:["documentos","calendario"]},
 calendario:{hint:"Revisa fechas de pagos, recordatorios y otros compromisos.",links:["alertas","recurrentes"]},
 alertas:{hint:"Revisa los compromisos pendientes y abre el módulo correspondiente para resolverlos.",links:["calendario","reportes"]},
 reportes:{hint:"Selecciona el intervalo y módulo; revisa los importes antes de exportarlos.",links:["movimientos","patrimonio"]},
 documentos:{hint:"Registra referencias y vincúlalas al diario. No subas información financiera real.",links:["movimientos","tributacion"]},
 espacios:{hint:"Cada espacio mantiene sus propios registros. Comprueba el espacio activo antes de operar.",links:["cuentas","configuracion"]},
 configuracion:{hint:"Ajusta apariencia y revisa la integridad o respalda tus registros de prueba.",links:["espacios","documentos"]},
 desarrollo:{hint:"Consulta el alcance de la demostración y las etapas todavía pendientes.",links:["configuracion","dashboard"]},
};

/** Filter without mutating the registry; show the active workspace first when matched. */
export function filterSpaces<T extends {id:string;name:string;type:string}>(spaces:readonly T[],query:string,type:string,activeId:string):T[]{
 const labels:Record<string,string>={personal:"Personal",family:"Familiar",business:"Empresarial",work:"Laboral"};
 return spaces.filter(w=>(type==="all"||w.type===type)&&searchMatches(w.name+" "+(labels[w.type]??w.type),query)).sort((a,b)=>Number(b.id===activeId)-Number(a.id===activeId));
}
