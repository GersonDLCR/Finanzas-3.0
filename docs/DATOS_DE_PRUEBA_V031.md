# v0.31 — Banco de escenarios ficticios para auditoría funcional

## Carga y alcance
Dashboard o Espacios financieros → **Cargar escenarios de prueba** (rol Propietario). Crea tres espacios nuevos con identificadores reservados y abre Demo integral. No modifica datos existentes ni sube información. Requiere tres lugares libres, verifica la integridad del conjunto y rechaza duplicados. Para repetir desde cero, usar un perfil de navegador vacío o restaurar una copia anterior con el procedimiento de respaldo; no borrar datos sin conservarlos.

Corte fijo 23/12/2026, noviembre y diciembre de 2026; respeta la fecha mínima del modelo (01/11/2026). Los futuros vencimientos se proyectan hasta 2027. No son datos reales ni información tributaria oficial.

| Espacio | Movimientos locales | Registros auxiliares |
|---|---:|---:|
| Demo integral · Finanzas | 394 | 168 |
| Demo familiar · Hogar | 132 | 59 |
| Demo comercial · Tienda | 147 | 83 |
| Total | 673 | 310 |

Los registros auxiliares corresponden a los contadores de inspección (no incluyen catálogos). Las 14 operaciones iniciales de personal y las aperturas calculadas no están incluidas.

## Casos para revisión por módulo
| Módulo | Escenarios disponibles |
|---|---|
| Dashboard, cuentas, movimientos | Dos periodos con ingresos, gastos variados, saldos y cuentas PEN/USD/EUR, cuenta archivada, transferencia normal y cruzada, pagos mixtos, detalle de productos/servicios y reversión. |
| Categorías | Categorías iniciales, subcategorías de hogar y alimentación, categoría archivada. |
| Recurrentes, conciliación | Regla mensual, semanal, pausada, ocurrencias realizadas y siguientes vencimientos; conciliación completa, parcial y anulada. |
| Tarjetas | Activa, archivada, liquidada, alta utilización; cuotas, pago parcial y total, comisión, devolución comercial, reversión, tarjeta en USD y pago cruzado, disposición. |
| Préstamos y deudas | Otorgados y recibidos, semanales y mensuales, vigentes, vencidos, liquidados, abonos parciales, mora, amortización anticipada, refinanciación y reversión. |
| Presupuesto y ahorros | Presupuestos saludables, alerta, límite y superación; fondo de emergencia, meta lograda y meta USD con reserva. |
| Patrimonio | Vehículo, laptop, terreno restringido, depósito, tasación, depreciación, rendimiento, venta y baja. |
| Vehículos y trabajo | Dos vehículos, combustible mixto, kilometraje, mantenimiento, documento vencido/próximo, neumáticos montados e inspección, expediente abierto/cerrado y gasto vinculado; 28 jornadas, canales calle/app, comisión, cobro total/parcial/pendiente, peajes y costos vinculados. |
| Negocios | Productos, servicio, proveedores/clientes, existencias bajas y agotadas, compras y ventas al contado y crédito, liquidaciones parciales y reversión. |
| Tributación | Honorarios, agente/no agente, retención, suspensión ficticia, cobros pendientes/parciales/totales, reversión, comprobantes y obligaciones vencidas/parciales/pagadas. |
| Calendario, alertas, reportes | Vencimientos transversales, recordatorios terminados y pendientes, periodos históricos, clasificación por módulo y exportación. |
| Documentos | Referencias de cuatro tipos, vinculadas y sin vínculo, archivo lógico. |
| Espacios, configuración | Crear pack exclusivamente en nuevos espacios; aislamiento por clave; verificación global y exportación/restauración de copia. |

## Validación y límites
- Los asientos se construyen mediante las funciones de dominio, se almacenan en el formato normal y se reconstruyen mediante la validación de integridad.
- Los datos inválidos se prueban con tests negativos, no se insertan en el diario. Esto es material de auditoría, no una certificación de cumplimiento de los 135 requisitos.
- Próxima fase: contrastar cada requisito con los documentos originales, verificar con datos existentes y casos negativos, clasificar cumplimiento y corregir las brechas por módulo. No activar servicios reales.

### Resultados de ejecución
- `npm run verify`: 140/140 pruebas, ESLint, TypeScript y compilación de producción aprobados.
- Chromium local: instalación mediante interfaz, espacio activo integral, persistencia tras recarga, apertura de las 23 rutas, inspección global con 673 movimientos sin inconsistencias y sin errores JavaScript observados.
