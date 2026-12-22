# E04-A — Núcleo de tarjetas (v0.9)

- Hasta 50 tarjetas por espacio; sin PAN completo, CVV o credenciales. Emisor, alias, últimos cuatro dígitos ficticios, límite PEN y ciclo de días 1–28. Sin deuda inicial ni cambio histórico de ciclo.
- Registro de compra y cargos reales (interés, seguro, comisión y membresía). Moneda original PEN/USD/EUR y monto efectivo facturado PEN. Cuotas sin interés de 1–36 con redondeo exacto y cronograma proyectado.
- Pagos parciales/totales de una cuenta PEN; sin sobrepago, sobrelínea, fechas futuras o retroactividad dentro de la tarjeta. Distribución estimada por vencimiento más antiguo, no reproducción de reglas del banco. Límite ajustable no inferior a deuda; archivo solo con deuda cero.
- Compra: gasto contra pasivo. Pago: pasivo contra activo sin gasto duplicado. Detalle de asiento, historial y CSV; deuda separada de liquidez. La reversión genérica se bloquea hasta incorporar reversión y devolución específicas.
- Persistencia local aislada por espacio y coordinación con la misma Web Lock del libro.

## Pruebas

40 pruebas automáticas aprobadas (34 anteriores y 6 nuevas), ESLint y compilación de producción. Chromium: creación, rechazo de sobrelínea, consumo internacional en 3 cuotas exactas, asiento, pago parcial, rechazo de sobrepago y archivo con deuda, saldos correctos, recarga, escritorio y móvil a 390/320 px sin desbordamiento ni errores JS.

## Límites

La facturación de tarjetas y pagos se limita a PEN. El monto extranjero es informativo. No hay cálculos de intereses contractuales, diferencias cambiarias, calendario bancario real, pago mínimo, disposiciones de efectivo, devoluciones o reversión específica, historial de cambios de línea ni tarjetas compartidas. Próxima ampliación E04-B. Sin conexión bancaria, pago real, PostgreSQL u OAuth activos. Usar datos ficticios.
