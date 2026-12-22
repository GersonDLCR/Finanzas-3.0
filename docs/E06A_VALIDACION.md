# E06-A · Planificación · v0.14

## Pruebas automáticas
- 68 pruebas, 62 anteriores + 6 nuevas.
- Presupuesto único por periodo y categoría, historial de revisiones, alertas y separación mensual/anual.
- Gastos de categoría principal y subcategoría, reversión y exclusión de transferencias; presupuesto general incluye intereses/cargos contabilizados de préstamos pero no capital.
- Reservas, aportes, liberación y reasignación en una cuenta sin duplicar fondos. Objetivo y archivo validados. Recuperación conserva eventos.
- Monedas separadas, gasto posterior reduce respaldo, alerta de déficit y bloqueo de aportes sin disponibilidad.
- Rechazo de eventos huérfanos, registro dañado y exceso de reserva.

## Alcance
Presupuesto en PEN sobre movimientos contabilizados con su valoración histórica; no hay conversión en tiempo real. El umbral no bloquea gastos. Metas por espacio y moneda de la cuenta; las reservas no crean asientos, no transfieren dinero, ni impiden gastos externos o posteriores. La frecuencia es informativa, el aporte es manual. La reasignación solo ocurre entre metas de la misma cuenta. El estado actual de la meta se edita; se conserva el historial de reservas y ajustes de presupuesto, no todas las versiones del perfil de meta. Sin activación de PostgreSQL ni OAuth.

## Compilación e interfaz
- ESLint y compilación de producción Next.js: aprobados.
- Chromium: presupuesto mensual con ajuste histórico, presupuesto anual por categoría, dos metas, aporte inicial, nuevos aportes, reasignación y liberación; dashboard conserva gasto original, persistencia después de recarga y ausencia de desbordamiento a 390/320 px o errores JS.
