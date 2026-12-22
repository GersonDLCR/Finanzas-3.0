# E07-A — Gestión vehicular operativa (v0.16)

## Flujo
- Registrar ficha de vehículo, elegir uno o varios combustibles, fecha y km inicial, e identificación; editar datos, archivar, vincular activo existente y deuda existente.
- Registrar abastecimiento en unidades fijas (gal para gasolina/diésel/GLP, m³ GNV, kWh eléctrico), cantidad hasta tres decimales y precio PEN hasta dos. Múltiples combustibles y hasta cinco cuentas de pago PEN, sumas exactas al céntimo; un asiento de gasto con detalle por combustible.
- Registrar servicio, tipo, taller, responsable, días parado, repuestos/mano de obra si se desglosa, y próxima fecha/km. Registrar otros gastos con categoría y observación.
- Registrar odómetro manual monotónico, sin movimiento contable. Los gastos aportan lecturas vigentes; una reversión quita del cálculo la lectura asociada al gasto y conserva el original en diario. No hay sustitución de instrumental todavía.
- Registrar documento o renovación: tipo, emisor, referencia, emisión (incluye documentos antiguos), vencimiento y nota. Aviso por fecha (30 días), no notificación externa. La última emisión de cada tipo representa el documento actual y el historial permanece.
- Ver gastos y cantidades por combustible/periodo, costo por km observado (puede incluir distancia desde lectura previa al periodo); rendimiento lleno a lleno para un combustible único, no imputado a múltiples combustibles. No es telemetría ni diagnóstico mecánico.
- Abrir asiento contable, reversión estándar y exportación CSV de movimientos. No hay un segundo asiento por el vínculo con patrimonio ni por lecturas/documentos.

## Verificación
- 81/81 pruebas Node (74 previas y siete nuevas): fichas, vínculos, duplicados, archivo, múltiple abastecimiento/pago, exactitud, reversión, recuperación, kilometraje, rendimiento limitado, mantenimiento, documentos, compatibilidad.
- TypeScript, ESLint y Next build de producción correctos.
- Chromium: ficha bicarburante, abastecimiento de dos combustibles, pago mixto exacto, mantenimiento, lectura, documento vigente próximo a vencer, consulta de asiento, total dashboard, persistencia tras recarga, 390/320 px y modal sin desborde; sin errores de JavaScript detectados.

## Límites
Uso local ficticio; no incorpora datos reales, SUNAT, aseguradoras, precios, pagos ni almacenamiento externo. No se activaron PostgreSQL ni OAuth. E07-B ampliará neumáticos, recambio de odómetro, seguros, siniestros, multas, alquileres, manuales y adjuntos; la alerta general queda en E11. Depreciación/compra y deuda se gestionan en sus propios módulos; solo gastos etiquetados al vehículo se incluyen en sus costos operativos.
