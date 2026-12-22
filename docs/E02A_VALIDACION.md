# E02-A – Rediseño y núcleo de demostración local

Fecha: 22 de diciembre de 2026.

## Alcance

- Nueva interfaz adaptable, identidad visual marfil/verde/dorado, menú agrupado y búsqueda global, tema claro/oscuro, gráficos calculados y formulario de movimientos.
- Registro local de ingreso/gasto en PEN; validación de importe exacto, fecha, categoría y cuenta; asiento balanceado con dos líneas, lectura validada de persistencia versionada.
- Visualización de datos ficticios; CSV de prueba; los módulos no implementados tienen pantallas explícitas de desarrollo.
- Sin MySQL ni almacenamiento mutable en Vercel. No es una solución autenticada, multiusuario, durable o apta para datos reales. Las operaciones de prueba se guardan únicamente en el navegador y pueden perderse si se borra su almacenamiento. El modo oscuro no se persiste entre recargas.

## Validación local

- `npm run lint` y `npm run build`: correctos.
- `node --experimental-strip-types --test tests/ledger.test.mjs`: pruebas de importes, balance, validación, lectura de almacenamiento y no duplicación en los totales.
- Navegador Chromium, escritorio y vistas de 390 y 320 px: registro, actualización de totales, persistencia al recargar, búsqueda y cambio de módulo, filtro y descarga CSV, cambio de tema y ausencia de desbordamiento horizontal.
- Inspección visual de dashboard de escritorio y móvil.

## Pendientes E02

Autenticación real con Google/Apple y otros proveedores oficiales según alcance; almacenamiento durable por identidad y organización; transacciones, aislamiento, idempotencia, reversión e integridad; pruebas negativas, concurrencia y seguridad. No se modifica el estado de los 135 requisitos sin su evidencia formal.
