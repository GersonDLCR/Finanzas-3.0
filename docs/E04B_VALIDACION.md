# E04-B — Tarjetas multimoneda, reversión y simulación (v0.10)

- Facturación en PEN/USD/EUR de moneda única por tarjeta; tarjetas previas PEN implícito. Saldos, límites, disponible y cuotas nativos, separados por moneda.
- Moneda original de compra y facturada; tasa manual PEN por unidad en cargos extranjeros. Pagos desde cuenta de la misma moneda: reducción proporcional del valor contable histórico medio del pasivo y cierre exacto al cancelar. Sin diferencia cambiaria ni pagos cruzados.
- Reversión especializada de la última operación vigente en tarjeta activa, asiento inverso con fecha original y preservación de historial; impide superar la línea y duplicar reversión, requiere permiso. No es devolución comercial.
- Simulación no contabilizada: anual efectiva, conversión mensual, pagos con cargos fijos, amortización exacta y estimación TCEA por TIR mensual; mínimo ilustrativo parametrizable. No es cálculo contractual, no se registran cuotas con interés proyectado como deuda.
- Exportación CSV con moneda e importe de tarjeta, asientos PEN y saldos nativos.
- 46 pruebas automáticas (40 previas y 6 nuevas), lint, build. Chromium: cuenta y tarjeta USD, cargo y pago USD, reversión de pago y cargo, restablecimiento de saldos/gastos, recarga, simuladores de financiación/mínimo, escritorio/móvil 390 y 320 px sin desbordamiento horizontal ni errores JS.
- No se activan PostgreSQL, OAuth ni conexiones bancarias. Usar datos ficticios. Pendientes devoluciones comerciales, financiación real contractual, pagos cruzados, beneficios y adicionales, disposición autorizada e historial de condiciones.
