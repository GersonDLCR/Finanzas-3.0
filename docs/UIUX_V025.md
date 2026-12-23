# v0.25 — UX de obligaciones y créditos

## Cambios
- Tarjetas: búsqueda por alias, emisor o últimos cuatro dígitos ficticios, moneda y archivado. La tarjeta muestra porcentaje utilizado y alerta si existe saldo vencido, sin convertir monedas.
- Préstamos y Deudas: búsqueda de contratos por alias/contraparte, moneda y estado (pendientes, con cuotas vencidas o liquidados); recuperación explícita de filtros.
- Resumen por instrumento seleccionado de vencido, vence hoy y próxima fecha futura; importe de la próxima fecha suma solo sus pendientes. Los indicadores seleccionan vistas del cronograma, con contadores por estado (todas, pendientes, vencidas, hoy, próximas, pagadas). Los estados de cuenta de tarjetas se agrupan por corte; préstamos/deudas por cuota. Los totales de cartera completa no se filtran.
- Seleccionar instrumento lleva a su ficha. Atajos a vencimientos/cronograma, historial y simulador de tarjetas sin alterar la ruta del módulo. Etiquetas de estado y pie de diálogo visible durante la edición.
- No se cambian los cálculos, condiciones contractuales, aplicación de pagos y cobros, vencimientos, acceso, almacenamiento o límites originales. No se habilitan pagos, bancos, proveedores externos o PostgreSQL.

## Validación
- Suite de 124 pruebas (121 anteriores y 3 nuevas: estados por fecha, suma de próxima fecha y filtros de contrato). ESLint, TypeScript, compilación.
- Pruebas de navegador con datos ficticios en la compilación de producción: creación de tarjeta y consumo en cuotas, pago de cuota vencida, búsqueda y moneda; alta de préstamo y deuda, cobro/pago, liquidación y filtros de cuotas y contratos. Diseño responsive a 390/320 px.
- Esta fase no constituye revisión exhaustiva de accesibilidad ni de todos los flujos avanzados en cada tamaño de pantalla.
