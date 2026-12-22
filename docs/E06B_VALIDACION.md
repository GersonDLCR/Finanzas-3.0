# E06-B — Bienes, patrimonio e inversiones (v0.15)

## Flujo verificable
1. Crear activo por compra desde cuenta PEN o alta inicial patrimonial; no se trata como ingreso/gasto.
2. Valorar manualmente sin asiento; el último dato conocido al corte sustituye al valor libro únicamente en el patrimonio estimado.
3. Depreciar manualmente según vida útil y residual; meses completos, ancla calendario y redondeo acumulado en céntimos. No aplica a terreno, depósito, inversión o criptoactivo.
4. Vender o dar de baja el bien completo. Debe/Haber elimina costo y depreciación acumulada, registra pérdida o ganancia sobre valor libro vigente. Registrar previamente la depreciación que corresponda.
5. Registrar rendimientos efectivamente cobrados en cuenta PEN, no devengos; ver retorno acumulado nominal.
6. Revertir solo la última operación vigente del activo; no se borra el original. Valoraciones históricas no contables se conservan.
7. Patrimonio: saldos positivos + préstamos por cobrar + bienes vigentes; menos saldos negativos, deuda de tarjetas y préstamos. Base PEN histórica, sin cotización cambiaria actual. El saldo de metas/reservas no se suma dos veces.
8. Escenarios aislados de variación anual compuesta sin aportes/impuestos/costos; no son pronósticos ni asesoría.

## Pruebas ejecutadas
- 74/74 casos Node (68 previos + 6 nuevos), incluyendo compras, alta, depreciación, fechas, retiro y resultado, rendimiento, valoraciones, reversión, reconstrucción, préstamos y cuenta USD histórica.
- TypeScript, ESLint y Next build de producción correctos.
- Chromium local: adquisición, valoración manual, depreciación, venta y reversión, depósito y rendimiento, dashboard, persistencia tras recarga, anchos 390 y 320 px, sin desbordamiento horizontal ni errores JS detectados.

## Limitaciones
Todo permanece en modo demo por espacio, navegador y Web Locks. No se mueven fondos, no se usan cotizaciones reales, no hay trading, unidades/lotes ni ventas parciales. Registro PEN exclusivamente para bienes e inversiones; resto de módulos conserva multimoneda. Depreciación gerencial lineal no fiscal. Restricciones/garantías son declarativas, sin bloqueo ni verificación. Valoración manual sin revaluación contable; fechas de alta desde noviembre 2026. No se activó almacenamiento remoto ni autenticación de proveedores.
