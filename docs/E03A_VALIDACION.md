# E03-A — Cuentas, apertura y categorías

Fecha: 22/12/2026.

## Implementación local
- Catálogo por espacio: cuentas de efectivo, bancarias, billeteras, ahorros y otras, en PEN, con identificador estable. Creación, renombrado, edición de tipo de activo y archivo/reactivación. Máximo 60 cuentas.
- Saldo inicial no negativo, exacto en céntimos, fecha desde noviembre de 2026. Apertura positiva deriva un asiento único de activo contra patrimonio, excluido de ingresos/gastos. Se conserva el saldo inicial preexistente del personal y las demás cuentas base empiezan en cero. No se pueden editar fecha/importe de apertura ni revertir directamente su asiento.
- Categorías y subcategorías (un nivel), tipo ingreso/gasto/ambas, nombres únicos, renombrado y archivo/reactivación. Máximo 100. Para preservar la clasificación histórica no se modifican tipo/parent después de crear. Archivar padre requiere archivar antes sus hijos activos.
- Movimientos, búsquedas, asientos, filtros, gráficos y CSV utilizan los nombres del catálogo; nuevas operaciones rechazan cuentas/categorías archivadas o fechas previas a la apertura. Los asientos antiguos conservan identidad y pueden revertirse.
- Las mutaciones de catálogo y movimientos comparten Web Locks por espacio; la apertura es una sola escritura de metadatos y se reconstruye en las consultas. No se descuenta de liquidez el saldo de cuentas archivadas. Solo propietarios/administradores de prueba pueden gestionar catálogo.
- Compatibilidad del formato previo: las cuentas y categorías base preservan sus IDs originales. Nuevos registros usan UUID. Los nombres actuales se muestran también al consultar movimientos históricos; no es una auditoría formal de renombrados.

## Evidencia
- Lint, TypeScript y build correctos. 21 pruebas unitarias aprobadas (16 anteriores, 5 adicionales: apertura patrimonial, fecha, importe, archivos y nombres, catálogos, transferencias y reversión).
- Chromium: apertura S/ 500.25 no modifica ingresos, asiento de patrimonio, gasto S/ 100.25 después de apertura, rechazo antes de la misma, saldo correcto, renombrado/archivo conserva historia, exclusión en formulario, recarga, espacio familiar independiente, 390/320 px sin desbordamiento y sin errores JS.
- Revisión visual de cuenta y formulario móvil.

## Límites
Solo activos PEN locales y datos ficticios; multimoneda y pagos mixtos se abordarán después, igual que conciliación, recurrentes, detalle por producto y correcciones de saldos iniciales. El catálogo no concede seguridad real. No se activa PostgreSQL ni se usa OAuth real. Los datos viven en el navegador, no están respaldados en nube. E03-A no cierra E03 ni los requisitos históricos completos.
