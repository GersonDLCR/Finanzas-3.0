# Auditoría funcional v0.34 · Ola 03: detalle, comisiones y extractos

Profundización de RF-006/007/009/010/011, sin declarar revisados nuevos IDs. 29 contrastados de 135; 7 validados localmente, 18 parciales, 4 bloqueados y 106 pendientes de revisión. RF-006 cumple tratamiento de detalle de movimiento en PEN con descuentos y recargos monetarios fijos, no factura ni inventario.

## Implementación
- Cada importe de línea se calcula en enteros: cantidad con tres decimales, precio con dos decimales, bruto redondeado menos descuento más recargo. Rechaza exceso de descuento, total no positivo, precisión inválida, y discrepancia con el pago. Mantiene formato legado sin ajustes.
- Transferencias con comisión opcional en PEN desde cuenta activa distinta del destino. El principal conserva su valoración; la cuenta pagadora y gasto por categoría tienen partidas separadas. El asiento se revierte completo; se conserva en respaldos y exportación. No se revaloriza ni modifica el histórico.
- Extractos importados como líneas auxiliares en el registro de operaciones (sin asientos), con fecha, referencia, moneda, importe firmado y cuenta. Clave por cuenta/fecha/referencia normalizada. Exactos se omiten y conflictos rechazan el lote. Valida conciliaciones activas compatibles. Plantilla CSV estricta, no formatos nativos de todos los bancos; 500 líneas por espacio, sin edición/eliminación de importados.
- Archivo de cuentas nuevo: exige saldo actual/futuro cero, sin movimientos futuros, recurrentes activos pendientes ni metas activas. Se comprueba bajo el mismo bloqueo de espacio. No se modifica el catálogo de escenarios previo.
- No se activa base externa, conexión bancaria, OAuth ni servicio pagado.

## Límites
Diferencias cambiarias realizadas requieren política de coste histórico para todas las salidas de divisa, incluidas compras, retiros, ajustes y operaciones especializadas; no se calcula comparando dos equivalentes elegidos arbitrariamente. Quedan pendientes también comisiones en moneda extranjera, fondos insuficientes y sobregiros autorizados, pago mixto con tarjeta, obligaciones no vinculadas directamente a cuentas, corrección de líneas importadas y reversiones especializadas de periodos cerrados.

## Validaciones
- npm run verify: 152/152 pruebas, ESLint, TypeScript y compilación de producción aprobados.
- Chromium: escenarios integrales, detalle ajustado, comisión, CSV con columnas correctas, importación y duplicado, rechazo de conflicto, conciliación de línea importada, persistencia al recargar, archivo bloqueado e integridad. Se corrigió desbordamiento del formulario de extracto; nueva compilación y repetición del flujo completo, incluidos 390 y 320 px, aprobadas sin errores JavaScript observados.
