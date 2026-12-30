# Auditoría funcional v0.41 · Patrimonio e inversiones

RF-073 a RF-077 contrastados contra el entregable original; 66/135 revisados (20 validados localmente, 42 parciales, 4 bloqueados, 69 pendientes). Controles: 35 parciales, 95 abiertos.

- RF-073: alta de lote individual, costo total y unidades enteras; ventas parciales, costo proporcional acumulado en centavos, ingreso bruto, comisión retenida, costo vendido y saldo. Ejemplo: 10 unidades a S/100, venta de 4 por S/520: costo S/400, resultado S/120, 6 unidades con costo S/600. Con comisión de S/10 el neto recibido es S/510 y resultado S/110. Reversión restaura unidades y costo.
- RF-074: principal, rendimiento cobrado y valoración no se mezclan. No hay ejecución externa, custodia ni almacenamiento de claves. Falta devengo, custodio, vencimiento, moneda por instrumento, fracciones y múltiples lotes asociados a un instrumento.
- RF-075: depreciación lineal mensual ya existente; nueva valoración requiere fuente, e incluye cantidad del lote al corte. No se contabiliza y no se reutiliza para una cantidad distinta. Sin estimaciones prospectivas o revaluación contable.
- RF-076: venta de bienes completos con cargos retenidos, neto cobrado, referencia o motivo de baja, valor libro y resultado. Baja sin venta de lotes bloqueada; no permite recuperaciones. Registros anteriores preservados; reversión especializada, protección por periodo y reconstrucción del asiento.
- RF-077: la garantía registrada en Deudas impide toda venta dentro de su vigencia, incluso parcial; liberación por fecha y referencia. No hay titularidades ni cargas legales verificadas; las restricciones de texto libre son informativas.
- Demo: 675 movimientos ficticios en tres espacios, incluyendo lote de 10 unidades con venta de 4. Los espacios ya cargados no se reemplazan.
- Límites transversales: PEN, registro local, permisos de prueba, sin MySQL ni infraestructura nueva; no representa asesoramiento ni cotización real. Los documentos de evidencia son referencias manuales, no validación externa.

## Pruebas
188/188 pruebas automatizadas; cuatro nuevas de lote, redondeo, retiro con comisiones y garantía parcial. ESLint, TypeScript y compilación de producción correctos. Chromium: creación, valoración sin asiento, venta con comisión, restitución por reversión, recarga y verificación de integridad; modal probado a 320 y 390 px sin desbordamiento.
