# E03-B — Multimoneda y pagos combinados (v0.7)

## Alcance
- Cuentas PEN, USD y EUR; moneda y apertura inmutables.
- Saldos nativos separados; resultado de ingresos/gastos en PEN equivalente.
- Conversión manual de hasta seis decimales, redondeo comercial en céntimos con BigInt.
- Transferencias en misma moneda y cruzadas: se registran importes reales de origen/destino; si ambas son extranjeras, el usuario indica el valor común en PEN.
- Ingreso/gasto combinado con 2–5 cuentas distintas y una única contrapartida de categoría; se rechaza total discrepante.
- Asientos equilibrados, detalle nativo, exportación CSV y reversión compensatoria; recuperación de movimientos previos.

## Validación local
- 28 pruebas automáticas (21 anteriores y 7 nuevas) aprobadas con `node --experimental-strip-types --test tests/*.test.mjs`.
- ESLint y compilación Next.js de producción aprobados.
- Chromium: apertura USD/EUR, transferencias PEN→USD y USD→EUR, rechazo de pago mixto discrepante, registro y reversión, consulta de asiento, persistencia tras recarga; formularios comprobados a 1440, 390 y 320 px sin desbordamiento horizontal ni errores JS.

## Límites
Valuación histórica manual de demostración; sin revaluación, diferencia de cambio contable formal, cotizaciones automáticas ni tributarias. Sin servicios bancarios o SUNAT y sin tarjetas de crédito (E04). No es un libro contable oficial. No se activa PostgreSQL ni se habilita OAuth con credenciales; la persistencia es local y aislada por espacio de forma demostrativa. No introducir datos reales.
