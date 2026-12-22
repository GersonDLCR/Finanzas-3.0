# E02-D — integración inicial de acceso, seguridad y PostgreSQL

Fecha: 22/12/2026.

## Implementación y evidencia
- NextAuth 4.24.15 integrado con Google/Apple; configuración server-only con interruptor explícito, secreto, origen autorizado, callback oficial y cookies de sesión. Pantalla /acceso y ruta /mi-perfil protegida; modo demo separado.
- 16 pruebas automáticas Node (12 anteriores + 4 sobre cierre seguro de configuración, Apple HTTPS, redirecciones y perfiles verificados). Lint, build correctos; npm audit --omit=dev reportó 0 vulnerabilidades en dependencias de producción al momento de la prueba.
- Chromium: proveedores deshabilitados y API 503 si falta configuración; Google disponible solo con configuración sintética, endpoint CSRF, sesión inválida o anónima rechazada, sesión JWT sintética de prueba aceptada, cierre de sesión y nueva solicitud denegada. Vistas de 390 y 320 px sin desbordamiento, sin errores JS. No se inició sesión en cuentas Google/Apple: no se dispone de credenciales reales.
- PostgreSQL: migración 001 y smoke test ejecutados en PGlite descartable: FK cruzada rechazada, asiento desequilibrado rechazado, publicación balanceada, inmutabilidad de evento y líneas, reversión compensatoria y duplicada rechazada. Sin base gestionada ni costos; no conexión runtime.

## Límites
No se validaron callbacks reales, revocación central de sesión, persistencia de identidad, membresías de servidor, RLS completas, recuperación ni MFA. El perfil autenticado no permite datos financieros. Apple requiere configurar el JWT de cliente y la prueba completa de form_post con cookies transitorias seguras. NextAuth usa sesiones JWT que se deben sustituir o complementar con revocación de servidor para finanzas reales. PostgreSQL está en fase de migración inicial, sin políticas runtime ni acceso remoto. E02 aún no se cierra. La demo no cambió a PostgreSQL.
