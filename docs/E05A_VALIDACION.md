# E05-A · Préstamos y deudas · v0.12

- 57 pruebas automáticas: 51 anteriores + 6 de préstamos.
- Desembolso recibido y otorgado: liquidez, pasivo/activo por cobrar, sin resultado.
- Capital uniforme exacto; interés simple/efectivo; fechas mensuales y anuales con fin de mes y bisiesto.
- Deuda de PEN 1,000, pago de PEN 100: capital 87, interés 10, comisión 2, seguro 1; capital pendiente 913; gasto 13.
- Préstamo de PEN 1,000, cobro de PEN 262: capital 250, interés 10 y comisión 2; capital pendiente 750; ingreso 12.
- Recuperación secuencial y rechazo de pago huérfano, componente manipulado, cuenta no PEN, sobrepago y fecha futura. Reversión íntegra, bloquea reversión de operación anterior a otra vigente.
- ESLint y compilación de producción correctos.
- Chromium: alta de ambos tipos, pagos, dashboard, recarga, detalle del asiento, reversión, ancho móvil 390/320 y ausencia de errores JS.
- Datos de prueba, por espacio, con guardado atómico del evento en almacenamiento del navegador.
- Pendientes: moneda extranjera, amortización anticipada con recálculo, refinanciación, TCEA, mora monetaria, aportes de capital y calendario pactado irregular, comprobantes adjuntos, gestión formal de garantes y cumplimiento. No se activa PostgreSQL ni OAuth.
