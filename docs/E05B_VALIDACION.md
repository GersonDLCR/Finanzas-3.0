# E05-B · Préstamos avanzados · v0.13

## Casos verificados
- 62 pruebas automáticas: 57 previas + 5 nuevas.
- USD otorgado con tasa histórica PEN 3.75: principal y cash flow separados; cancelación exacta del capital y valoración PEN de los cargos; recuperación y reversión de legs nativos.
- Amortización de PEN 200 sobre PEN 1,000: nuevo capital PEN 800, nueva fecha y proyección, pago posterior reconstruido; reversión recupera cronograma original.
- Refinanciación con PEN 200 adicionales y seis cuotas, nueva tasa y amortización posterior; conserva las condiciones de la revisión cuando se vuelve a amortizar.
- Mora registrada como ingreso/gasto sin afectar capital; exige atraso. Rechazo de amortización con cuota parcial o exigible, liquidación completa y TCEA estimada.
- Diseño y datos de demostración local; no se activa PostgreSQL ni OAuth.

## Limitaciones
- Valorización fija del contrato para todas las operaciones y cuentas de la misma moneda; no es cálculo de diferencia cambiaria real.
- Amortización/refinanciación reinician condiciones futuras ya acordadas, sin devengo automático ni cuotas vencidas/parciales. Refinanciación real requiere capital adicional positivo; sin desembolso se usa el simulador.
- TCEA aproximada según intervalos uniformes, no cotización. Mora ingresada manualmente tras operación efectiva.
- Constancia TXT de registro local, no comprobante bancario o fiscal. Sin adjuntos.

## Compilación e interfaz
- ESLint y compilación Next.js de producción: aprobados.
- Chromium: alta de cuenta USD, deuda USD, amortización, refinanciación con capital adicional, simulación, descarga de constancia, total separado por moneda en dashboard, recarga, reversión e interfaz móvil 390/320 px sin desbordamiento horizontal ni errores JavaScript.
