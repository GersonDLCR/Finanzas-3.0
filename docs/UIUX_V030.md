# v0.30 — Espacios, configuración y recuperación local

## Cambios
- Vista de espacio activo y capacidad de 20 espacios; filtro por nombre/tipo, búsqueda sin tildes y orden con el activo primero.
- Configuración por secciones con accesos que trasladan el foco, preferencias de tema con estado accesible, y controles de navegación con referencia al menú.
- Recuperación en tres pasos: copia actual, verificación de archivo, confirmación del reemplazo. Estado de la última inspección y del archivo separados; hora de Lima, fecha de copia y retiro de archivo sin cambios financieros. Confirmación explícita y botón de peligro.
- Se conserva la validación SHA-256, las restricciones de propietario de prueba, la comprobación del estado local y los bloqueos coordinados.

## Validación
- `npm run verify`: 137/137 pruebas, ESLint, TypeScript y build de producción correctos.
- Chromium local: creación, renombrado, búsqueda y filtrado de espacios, cambio de contexto, tema persistente, foco en ajustes, integridad, rechazo de JSON inválido, copia descargada, confirmación incompleta bloqueada, restauración real de datos ficticios y restricción de rol Consulta.
- 390 y 320 px: espacios y ajustes sin desbordamiento horizontal; sin errores JavaScript en el recorrido.
- No es una auditoría de accesibilidad ni seguridad. Los respaldos son locales y no cifrados; no se prueba recuperación ante cierre abrupto ni se activa login/persistencia remotos.
