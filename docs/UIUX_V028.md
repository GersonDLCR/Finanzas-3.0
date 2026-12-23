# v0.28 — Negocios, tributación y documentos

- Guía de preparación comercial si faltan artículos o contrapartes; prioridades que abren filtros de vencimientos y reposición; composición de ventas solo si costos y resultado no negativos.
- Filtros de catálogo, terceros e historial comercial. Etiquetas de operaciones liquidadas, revertidas, pendientes por fecha o pagos/cobros.
- Tributación: distribución de percibidos, filtros de honorarios y evidencia, resumen de obligaciones con vencidos/hoy/próxima fecha. Sin cambios en tasas, cálculo ni validación tributaria.
- Documentos: búsqueda por referencia/asiento, filtros de tipo/vínculo y archivo. Se mantiene almacenamiento textual, no se crean asientos.
- Tres pruebas de clasificación de vencimientos, vínculos y reposición.

## Validación
- 133 pruebas automatizadas, ESLint, TypeScript y compilación de producción.
- Navegador: preparación comercial, altas de artículos/terceros, compra/venta, cobro y reposición; honorario con retención, evidencia vinculada, obligación, pago y anulación; referencias vinculadas/no vinculadas, búsqueda por acentos, tipo y archivo.
- Comprobación de ancho de documento a 390/320 px sin desbordamiento exterior ni errores JavaScript. No incluye auditoría completa de accesibilidad ni pruebas con credenciales o documentos reales.
