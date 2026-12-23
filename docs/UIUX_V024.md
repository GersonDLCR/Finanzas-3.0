# v0.24 — UX operativa del núcleo financiero

## Cambios
- Dashboard: los indicadores enlazan al diario con el conjunto exacto de operaciones que aporta ingresos, gastos o resultado, según el resumen existente. Sin cambiar el cálculo financiero.
- Diario: vistas de aportes, filtros combinables, reinicio visible, totales contables de la selección, paginación de 25 filas; CSV conserva el conjunto completo de filas filtradas. En móvil se conserva el contexto de cuenta y fecha.
- Cuentas: atajo de registro con cuenta activa preseleccionada. Transferencias y distribuciones evitan seleccionar cuentas duplicadas; se conservan las validaciones de dominio.
- Formulario: revisión opcional previa sin escritura, con equivalente PEN y asiento debe/haber. Se reutiliza la misma lectura de formulario y el constructor contable del guardado. Los cambios de formulario invalidan la revisión; el guardado vuelve a validar.

## Alcance
La revisión no equivale a guardar y no añade datos ficticios en producción. Se mantiene el modelo de almacenamiento local, las reglas del diario y la autenticación desactivada. No se activan proveedores, servicios externos ni bases de datos. Esta fase se centra en los tres módulos de mayor uso; otros módulos conservan el sistema visual v0.23.

## Validación
- 121/121 casos automatizados, incluida la equivalencia de aportes a resultados y resumen, las páginas sin pérdidas y la lectura común del formulario; ESLint, TypeScript y compilación aprobados.
- Chromium: detalle por ingresos/gastos/resultado, reinicio, cuenta preseleccionada, revisión sin persistir, invalidación con edición, guardado, cambio de cuenta de origen, transferencia excluida del resultado, paginación con 42 operaciones y CSV de todas ellas; navegación móvil 390/320.
- Regresión E12: copia, restauración, diario, recordatorios, espacios, roles, archivo alterado y 23 pantallas revisadas. No equivale a validación de todos los formularios de cada módulo.
