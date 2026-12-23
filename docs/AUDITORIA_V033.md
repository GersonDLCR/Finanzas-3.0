# Auditoría funcional v0.33 · Ola 02: cierre contable y reversión temporal

Se contrasta AMP-006 y A01 de los documentos originales, RF-012 y RF-098 asociados. Continúan los 29 requisitos revisados, sin marcar los 106 restantes como aprobados. Ambos controles A01 se mantienen parciales.

## Implementación
- Cierre acumulativo hasta el último día de un mes ya finalizado, por espacio y rol local Propietario, motivo y registro temporal. No se habilita cierre legal o servidor.
- El diario central utiliza el mismo Web Lock para cada publicación y el cierre, rechaza nuevos asientos en fechas cerradas (incluidas las operaciones especializadas y recurrentes); las aperturas retroactivas están bloqueadas. Comprueba el estado antes de grabar; una repetición idéntica de un asiento existente no crea otro.
- Verificación de la imagen contable anterior: asientos reconstruidos, aperturas inmutables, datos iniciales de demo. Se comprueba en integridad, copias y guardado. La restauración global explícita admite restaurar el estado histórico completo, incluso cierres anteriores.
- Una reversión general conserva el asiento original e invierte importes, partidas y moneda en fecha de periodo abierto. El resultado mensual, reportes, CSV y presupuestos reconocen el ajuste en ese mes. Las reversiones del mismo mes se compensan y las fechas anteriores al original se rechazan.
- No se cambia el banco de escenarios. No se activa base externa, OAuth, credenciales ni proveedores monetarios.

## Límites
- La reversión posterior de tarjetas, préstamos, activos, trabajo, vehículos, negocios y tributación requiere políticas específicas de dependencia; no se finge compatibilidad. Sus reversiones en la fecha original se bloquean si el período está cerrado.
- No se congelan todas las referencias, valoraciones o parámetros auxiliares de los submódulos, ni los nombres de catálogo. El cierre local protege el diario y las aperturas, no es inviolable ante manipulación directa del navegador; no implica cierre fiscal o auditoría legal. No hay reapertura selectiva.
- Coste histórico de salida de divisas, comisiones específicas, pago mixto con tarjeta, detalles con descuento/recargo, importación de extractos y archivo de cuentas con obligaciones siguen pendientes.

## Validaciones
- npm run verify: 148/148 pruebas, ESLint, TypeScript y compilación de producción aprobados.
- Chromium: carga de demo integral, registro ficticio previo al cierre, cierre de noviembre, rechazo del intento retroactivo, reversión de diciembre vinculada al original, persistencia al recargar, control de integridad, rol Consulta y ausencia de desbordamientos a 390 y 320 px. Sin errores JavaScript observados.
