# Auditoría funcional v0.40 · Ola 07, planificación

## Alcance
RF-068 a RF-072, contraste con especificación original de planificación. Acumulado 61/135 (18 validados localmente, 39 parciales, 4 bloqueados, 74 pendientes); controles suplementarios 32 parciales, 98 abiertos.

- RF-068: propósito, cuenta única existente, reserva inicial, progreso y saldo libre. Sin asiento ni variación de liquidez contable.
- RF-069: plan semanal con intervalos de siete días o mensual anclado al día de creación, con vencimientos hasta la fecha objetivo y total limitado a la meta. Asigna la reserva neta a las primeras cuotas previstas, incluyendo reserva inicial y anticipos; libera cobertura al retirar. Muestra esperado al corte, cubierto, pendiente y primer aporte no cubierto; el calendario lo incluye como referencia, no como obligación monetaria ni reserva automática.
- RF-070: aislamiento del espacio sigue local; falta membresía y autorización multiusuario servidor.
- RF-071: motivo de liberar/reasignar, objetivo versionado antes/después, motivo de ajuste, preservación de fechas y validación de respaldo. Reasignación de reserva en misma cuenta; no afecta el diario contable.
- RF-072: límite histórico al día de corte, gasto neto hasta el mismo corte, comparación de versiones con el mismo gasto, motivo de edición. Mensual/anual independientes; límite general no se suma con categorías. Corte histórico deshabilita edición.
- Conserva los registros anteriores; los motivos y versiones de meta se agregan solo en operaciones nuevas. Sin datos reales, MySQL o servicios externos.

## Límites
La programación es una estimación de plan vigente desde creación, no un calendario de compromisos contractuales ni un registro de imputaciones individuales por cuota. No se generan automáticamente aportes. Meta de una cuenta; no compra y liberación simultánea, aportes multiusuario/autor certificados ni sobrecumplimiento configurable. El presupuesto considera gasto publicado, no compromisos ni bloqueo de gastos; el corte usa fechas contables, no sellado de hora. Los permisos son locales.

## Validación
- 184/184 pruebas automatizadas; cinco nuevas de planificación (saldo libre, aportes parciales, vencimientos mensuales, liberación/reasignación, revisión y corte presupuestal). ESLint, TypeScript y build de producción aprobados.
- Chromium: alta y edición de límite 500/600 con motivo, fecha de corte anterior y modo solo lectura, creación de dos metas, reserva inicial, aportes 30/70, reasignación 50, liberación 30, objetivo revisado y motivo; diario idéntico antes/después, recarga e integridad sin inconsistencias, modal a 390/320 px.
