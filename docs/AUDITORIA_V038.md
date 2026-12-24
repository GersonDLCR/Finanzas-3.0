# Auditoría funcional v0.38 · Ola 06 (continuación)

## Alcance
RF-032, RF-033 y AMP-015: ampliación de cobertura parcial. Se mantienen 56/135 contrastados (15 validados localmente, 37 parciales, 4 bloqueados, 79 pendientes), controles suplementarios 29 parciales y 101 abiertos.

- Amortización: vista previa de mantener número de cuotas o reducirlo proporcionalmente al capital residual, redondeo entero superior, modelo de capital uniforme. Compara primera cuota, fecha final, saldo y costo futuro incluido el abono. El constructor comparte cálculo; el abono solo reduce capital. Reinicia fechas desde la operación pactada.
- Adelanto: suma componentes de las próximas cuotas completas, sin alterar fechas ni importes pactados de las posteriores, incluyendo cronogramas irregulares. Exige cuotas futuras completas, sin atraso, exigibilidad hoy o parcialidad.
- Gestión auxiliar: bien patrimonial existente (solo deuda recibida) o aval personal ficticio, fecha y referencia obligatorias, liberación documentada declarada. No genera asiento ni vuelve a sumar un activo al patrimonio. Bloquea disposición sin liberación, fechas de salida anteriores a liberación, garantías patrimoniales superpuestas y reversión de altas vinculadas. Integrado en copia y verificación local.
- Se preservan datos existentes y contratos anteriores. No se conecta a emisores, no se activa PostgreSQL ni se usan datos privados.

## Límites
La simulación no equivale a cotización del emisor. El adelanto no recalcula el costo contractual. La modificación de un cronograma irregular exige nueva versión explícita, pendiente. La referencia no es archivo de evidencia ni certificación de gravamen; no hay liberación automática, garantía múltiple sobre un bien, garantía patrimonial de terceros ni corrección especializada del expediente. Devengo, ajuste cambiario, evidencia de hora del pago y ajustes tras cierre continúan pendientes.

## Validación
- 174/174 pruebas automatizadas: 5 nuevas sobre alternativas y liquidación total, reversión y restauración, adelanto regular/irregular, rechazo de importes/fechas/parcialidad y controles de garantía/backup. ESLint, TypeScript y build de producción aprobados.
- Chromium local: alta de deuda de S/ 1 000, comparación de 5 vs. 4 cuotas, vista previa sin escrituras, registro y reversión; adelanto de dos cuotas, garantía patrimonial, bloqueo de venta/baja y liberación con referencia sin modificar el diario. Comparativa 390/320 px sin desbordamiento de diálogo. Verificación de integridad sin inconsistencias.
