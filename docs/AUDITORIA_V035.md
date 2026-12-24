# Auditoría funcional v0.35 · Ola 04: venta de divisa y pagos combinados

Se profundizan RF-005, RF-008 y AMP-008/009/010. 29/135 requisitos contrastados: 7 validados localmente, 18 parciales, 4 bloqueados y 106 pendientes. Los controles suplementarios siguen abiertos según su alcance integral.

## Cambios y criterios
- Conversión USD/EUR → PEN: costo promedio ponderado por cuenta a la fecha del movimiento, con céntimos exactos (BigInt), y resultado realizado como diferencia entre importe recibido y costo de salida. La comisión PEN independiente se conserva.
- Se parte del saldo de apertura inmutable y de las partidas nativas/PEN registradas. Salidas anteriores solo son compatibles si coinciden con el costo promedio reconstruido. Si se detecta saldo insuficiente, incoherencia, falta de precisión o salida anterior incompatible, se rechaza la venta. No se revaloriza el pasado.
- Se reconstruye el asiento desde el costo guardado y las unidades originales; validación histórica en cada escritura del diario bajo Web Locks y en la inspección de copias. Las partidas posteriores utilizan el orden de fecha e inserción. No se admite un movimiento retroactivo que invalide el costo de una venta confirmada.
- Revisión previa, detalle y CSV muestran costo histórico y resultado cambiario. La comisión exportada no incluye la pérdida cambiaria; gráficos agrupan las partidas reales de gasto, incluso si existen varias categorías en una transferencia.
- Reparto entre dos y cinco cuentas: indicador de pendiente/exceso o coincidencia exacta con el total PEN. Se mantiene el registro atómico, una única contrapartida de ingreso/gasto.
- No se altera la semilla integral ni se activa base externa, conexión bancaria, OAuth o servicios de pago.

## Límites
La política no abarca compras/gastos con moneda extranjera, transferencias entre monedas extranjeras, comisiones en divisa, revaloración no realizada, fuente oficial ni normativa tributaria. Las salidas anteriores incompatibles necesitan una corrección especializada futura, no una estimación automática. Pago mixto con tarjeta y cuentas todavía pendiente. Deuda/financiación y demás módulos tienen su propia auditoría pendiente.

## Validaciones
- 157/157 pruebas Node, incluidos promedio de USD/EUR, ganancia, pérdida, comisión, liquidación total, redondeo, reversión posterior, saldo insuficiente, legado incompatible, asiento equilibrado con costo falsificado y operación retroactiva. ESLint, TypeScript y compilación de producción aprobados.
- Chromium en escritorio: alta de cuenta USD, compra, venta con ganancia y comisión, revisión previa, CSV con importes exactos, rechazo de saldo insuficiente, pago combinado (faltante, exceso y coincidencia), persistencia y verificación de integridad. Sin errores JavaScript observados; formulario móvil 390/320 px sin desbordamiento. Regresión de v0.34 (detalle, comisión, extractos, conciliación y archivo) también aprobada.
