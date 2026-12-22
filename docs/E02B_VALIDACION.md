# Validación E02-B – núcleo local

Fecha: 22/12/2026.

## Cambio funcional
- Transferencia PEN de una cuenta propia a otra, una única operación, debe en destino/haber en origen. Rechazo de origen y destino idénticos.
- Consulta del asiento local con los totales debe/haber.
- Reversión por asiento inverso, sin eliminar el original. La demostración usa la misma fecha del original; se conserva el vínculo y se impide repetir o revertir la reversión. Los ingresos y gastos vigentes excluyen originales revertidos y compensaciones.
- Saldos derivados de los asientos locales; cuentas y dashboard coherentes. Filtros y CSV incluyen tipo, destino y estado.
- Compatibilidad con datos locales v1; reconstrucción de registros, sin confiar en los asientos persistidos. Si el almacenamiento contiene filas descartadas o formato dañado se evita sobrescribirlo.
- Coordinación de escrituras del mismo origen mediante Web Locks; UUID de intento estable, protección contra doble envío y detección de colisiones.

## Evidencia
- Lint y build Next.js: correctos.
- Ocho pruebas con Node: exactitud decimal, balance, validaciones negativas, reconstrucción v1 y entradas con reversión, totales, transferencia neutra, restauración de saldo y rechazo de reversiones duplicadas.
- Chromium: rechazo de transferencia a la misma cuenta, registro válido, saldos correctos de origen/destino y totales sin cambio, consulta y reversión de asiento, actualización de otra pestaña, control de repetición, recarga, descarga CSV, vistas 390/320 px sin desbordamiento y sin errores JS. Inspección visual del diálogo.

## Límites
Almacenamiento local, no durable ni autenticado; datos ficticios y una sola moneda. Requiere navegador moderno con Web Locks; si no lo soporta no se guarda. No es garantía transaccional entre versiones antiguas de la web ni dispositivo/usuario distinto. No se ha probado la concurrencia de servidor ni la recuperación ante pérdida del almacenamiento. La fecha de corrección igual a la original es una simplificación de la demo, no reemplaza cierres, auditoría ni políticas de reversión de producción. No se cierran E02 o E03 completas ni requisitos históricos sin evidencia formal.
