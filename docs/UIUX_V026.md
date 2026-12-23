# v0.26 — Trabajo, taxi y vehículos

- Atajos internos de navegación con foco, filtros de historial por búsqueda normalizada y estado, contadores y recuperación explícita de filtros.
- Distribución del neto previsto y composición del gasto del mes, con importes y porcentajes visibles. Los filtros de historial no alteran totales ni exportaciones.
- Documentos con estados de vencimiento y mantenimiento/expedientes con alerta por fecha o kilometraje, considerando el histórico del vehículo.
- Sin cambios en las reglas contables, acceso, datos de prueba ni servicios externos.
- Tres pruebas nuevas de estados de cobro, vencimientos operativos y proporciones de importes.

## Pruebas
- 127 pruebas automatizadas, ESLint, TypeScript y compilación de producción.
- Navegador: alta de vehículo, abastecimiento, mantenimiento, kilometraje, vencimiento de documento, expediente por kilometraje y cierre; jornada, cobro parcial y liquidación. Búsqueda con acentos normalizados, filtros vacíos/restablecidos, montos invariantes y atajos con foco.
- Comprobación de ancho a 390 y 320 px sin desbordamiento del documento ni errores JavaScript. No incluye una auditoría exhaustiva de accesibilidad ni pruebas con credenciales externas.
