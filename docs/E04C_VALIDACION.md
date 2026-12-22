# E04-C · Tarjetas · v0.11

## Validación local
- 51 pruebas automáticas (46 previas y 5 nuevas), sin fallos.
- Casos: devolución de 30 sobre compra de 100, saldo 70, gasto 70 y recuperación/reversión; disposición de 100 sin resultado, activo y pasivo +100; pago cruzado USD 50 con PEN 200 y posterior USD 50 con PEN 175, diferencia de gasto/ingreso PEN 12.50, cancelación exacta; pago inverso PEN desde USD; condiciones y adicional con línea compartida.
- Compilación Next.js y análisis ESLint.
- Chromium: alta de tarjetas PEN/USD, condiciones y cambios, compra, devolución, disposición, pago cruzado, dashboard, recarga, reversión y anchos móviles 390/320 px, sin errores JS.
- Datos de prueba únicamente. Se conserva el esquema local anterior; no se ejecuta migración destructiva.

## Límites
- Devolución hasta deuda y compra vigente; valoración histórica media del pasivo, no crédito a favor.
- Disposición registrada de una cuota, misma moneda de destino, intereses/comisiones aparte.
- Pago cruzado diferencia respecto a valoración manual del origen, no revaluación de activos ni cotización oficial.
- TEA/TCEA y puntos/beneficios manuales; adicionales como identificadores de compras, sin permisos individuales; historial desde la ficha disponible.
- No se efectúan operaciones bancarias; no se configura PostgreSQL ni credenciales de autenticación.
- Siguiente E05: deudas y préstamos. Pendientes E04: líneas multimoneda simultáneas, financiación contractual con interés, crédito a favor, reglas/recompensas bancarias y ampliaciones.
