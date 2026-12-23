# v0.27 — Presupuestos, ahorros y patrimonio

- Resumen interactivo de límites por estado y progreso del límite general; búsqueda y estados archivados explícitos.
- Reservas y metas: avance por moneda nativa, estados con fecha objetivo, búsqueda, filtros por moneda y respaldo de reservas.
- Patrimonio: composición de activos contables en PEN histórico; filtros por estado y tipo, atajos y acciones existentes. No se produce un gráfico de participación si hay componentes negativos.
- Filtros de presentación independientes del cálculo financiero. No cambian la partida doble, límites, reservas, valoración ni integraciones.
- Tres pruebas nuevas de estados de meta, disposición de bienes y capacidad restante.

## Validación
- 130 pruebas automatizadas, ESLint, TypeScript y compilación.
- Navegador en datos ficticios: presupuesto general/categoría, exceso, archivo y periodo anual; alta de metas, aportes, reasignación, liberación, cumplimiento, archivo y respaldo; alta de activos, valoración, venta y filtros.
- Totales independientes de los filtros comprobados; tamaños de 390/320 px sin desbordamiento exterior ni errores JavaScript. No es una auditoría exhaustiva de accesibilidad o producción con datos reales.
