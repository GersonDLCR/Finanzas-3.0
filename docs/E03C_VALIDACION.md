# E03-C — Detalle, recurrentes y conciliación (v0.8)

- Desglose opcional de hasta 15 productos/servicios, precio unitario PEN, cantidad en milésimas, subtotales con redondeo comercial exacto y total igual al asiento. Sin duplicar gastos; incluye CSV, detalle y reversión.
- Recurrentes semanales/mensuales de ingreso o gasto para una cuenta (PEN/USD/EUR); regla persistente por espacio, avance secuencial, confirmación explícita con ID determinista, pausa y reactivación. Las ocurrencias revertidas no se regeneran. La tasa extranjera se indica al confirmar cada vez.
- Conciliación parcial o múltiple manual de una línea del extracto con movimientos en moneda nativa, sin sobreasignación, duplicidad de referencia activa por cuenta/fecha ni asignación de signo contrario. Desconciliar conserva registro y libera importes. Para ampliar una línea parcialmente conciliada, desconciliar y rehacer. Se advierte sobre movimientos originales revertidos.
- Confirmar/reconciliar requiere un rol de demo con permiso de registro. Los registros se guardan localmente por espacio y las operaciones se coordinan mediante la misma Web Lock del libro.

## Validación

34 pruebas automáticas aprobadas (6 nuevas), ESLint y compilación de producción.
No se incluyen inventario, tributación, cron jobs, transferencias automáticas, importación de extractos ni cambios contables por conciliación. No se activa PostgreSQL, OAuth ni servicios externos. No introducir datos reales. La matriz conserva requisitos pendientes hasta validación formal.

Chromium de producción: detalle rechazado por diferencia y guardado tras corrección; consulta del asiento; regla creada, vencimiento confirmado una sola vez, pausa/reactivación; conciliación parcial de dos movimientos, desconciliación y liberación, saldos sin variación; persistencia tras recarga; 1440/390/320 px sin desbordamiento horizontal ni errores JavaScript.
