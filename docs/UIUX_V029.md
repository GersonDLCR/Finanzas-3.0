# v0.29 — Calendario, alertas y reportes

- Estados de fecha y kilometraje reutilizan el cálculo existente; la prioridad más alta se marca en cada fecha. Filtros combinables, selección de día, atajos a eventos y creación contextual de recordatorios.
- Alertas agrupadas por prioridad, filtros explícitos de lectura y origen, resumen accionable. No se alteran vencimientos ni preferencias de notificación.
- Reportes: intervalos rápidos limitados al inicio de la demo, comparativo con escala común y línea cero, navegación a detalle por módulo. Búsqueda normalizada por concepto, cuenta, categoría y módulo; estados de registro y tamaño de página.
- CSV de detalle respeta filtros y paginación. CSV de resumen se mantiene independiente. No cambian fórmulas de partida doble, transacciones, moneda, valores ni acceso.
- Tres pruebas nuevas de prioridad, escala firmada y estado de operaciones.

## Validación
- 136 pruebas automatizadas, ESLint, TypeScript y compilación de producción.
- Navegador: recordatorio contextual, fechas, completar/reabrir, filtro por prioridad/origen/texto y CSV de agenda; lectura/no lectura y restablecimiento de alertas; intervalos, gráfico, búsqueda, filtro de estado, tamaño de página, navegación a módulo y CSV de página/total/resumen verificados.
- Comprobaciones de ancho de documento en 390 y 320 px, sin desbordamiento exterior ni errores JavaScript. No es una auditoría de accesibilidad completa; no se probaron notificaciones externas ni la impresión física.
