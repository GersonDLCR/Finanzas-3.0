# E11 – Validación de calendario, alertas, reportes y documentos (v0.21)

## Alcance
- Calendario mensual con filtros de origen y búsqueda; pendientes sin fecha separados. Deriva próximos vencimientos de recurrencias, tarjetas, préstamos, vehículos, metas, presupuestos, negocio, trabajo y tributación de los registros existentes.
- Centro de alertas con anticipación de 1–365 días, selección de fuentes, estados de lectura y enlace a módulo/asiento; estado de lectura independiente de liquidación. Kilometraje: avisos a 500 km o menos.
- Recordatorios manuales con fecha y vínculo opcional al asiento; completar/reabrir. Referencias documentales manuales archivables, no adjuntos.
- Reportes: hasta 24 meses, resultado reconocido PEN, categorías, módulos, saldos por moneda, patrimonio histórico y detalle paginado; resumen CSV, CSV de página y total filtrado. Impresión/PDF del resumen y página visible; escenario hipotético de saldo no contabilizado.
- Los filtros de resultado no alteran saldo/patrimonio global al cierre. Las reversiones se conservan en el detalle y se excluyen junto con sus originales del resultado; la variación de efectivo usa los asientos, sin duplicar transferencias.
- Persistencia aislada por espacio en el navegador, escritura bajo Web Locks, validación de referencias existentes. No se modifican operaciones previas ni se habilitan pagos automáticos, notificaciones externas, servicios reales, OAuth, PostgreSQL ni gastos.

## Pruebas
- Suite lógica: 108/108 (103 anteriores, 5 nuevas). Casos: próximas recurrencias, lectura/anticipación, obligaciones/cobros pendientes, préstamos y kilometraje, resultados y reversiones, filtros, escenario y escape CSV.
- Verificación de TypeScript, ESLint y compilación de producción.
- Chromium de producción: creación, selección de día, lectura/no lectura, anticipación, completar/reabrir, referencia documental, persistencia tras recarga, tres CSV, impresión PDF válida, escenario de saldo, filtros y navegación. Verificación en escritorio 1440 px y móvil 390/320 px sin desbordamiento horizontal ni errores JavaScript.
