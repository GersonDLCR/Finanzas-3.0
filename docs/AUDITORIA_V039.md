# Auditoría funcional v0.39 · Ola 06 (continuación)

## Alcance
RF-026, RF-031, RF-032, RF-035 y AMP-015. Se amplía la cobertura sin cerrar requerimientos por asociación. 56/135 contrastados (15 validados localmente, 37 parciales, 4 bloqueados, 79 pendientes), 29 controles suplementarios parciales y 101 abiertos.

- Nueva versión pactada, regular o irregular: modificación explicitada de capital, fecha, frecuencia, cargos y cuotas. Capital nuevo = capital pendiente + desembolso adicional o - amortización real. Para liquidación total se exige no introducir nuevas cuotas. No acepta cuotas vencidas, exigibles hoy o parcialmente pagadas, fecha anterior a operaciones, referencia de acuerdo duplicada, capital inconsistente o vencimiento fuera de orden. Guarda referencia ficticia obligatoria; permisos locales reforzados de revisión.
- Reprogramación sin desembolso: evento contractual por importe cero, sin partidas ni movimiento de caja. Se reconoce solo la forma canónica específica, sin habilitar movimientos monetarios cero genéricos. El registro conserva historial y permite reconstrucción, reversión de la última operación, verificación de respaldo y cierre.
- Vista previa de capital y total contractual antiguo/nuevo con tabla de nuevas cuotas, sin escritura antes de confirmación. Comparte cálculo con constructor; no se infieren condiciones del emisor, cargos devengados o derechos.
- Pago/cobro: fecha contable, hora efectiva opcional declarada en Lima, instante UTC de registro local; conserva referencia, cuenta y componentes. La hora declarada no puede superar al registro. La constancia TXT refleja estos datos; no se modifican asientos antiguos.
- Se preservan cronogramas previos de la bitácora. Sin servicios nuevos, costos ni datos reales.

## Límites
No certifica el reloj del navegador, acuerdo o archivo del emisor. Pendientes anexos privados con hash y permisos reales, devengo, cambios de moneda, recálculo del adelanto, acuerdos sobre vencidas/parciales y ajuste especializado en cierre. No se habilita infraestructura de autenticación o base remota.

## Validación
- 179/179 pruebas automatizadas, cinco nuevas de revisión, reversión, límites, cierre, respaldo y trazabilidad; ESLint, TypeScript y build de producción aprobados.
- Chromium local: deuda de S/ 1 000, rechazo de capital descuadrado, comparación sin escribir, reprogramación de cuatro cuotas a dos pactadas sin partidas monetarias, constancia TXT y reversión al cronograma original. Pago con hora declarada, recarga e integridad sin inconsistencias; diálogo revisado a 390/320 px.
