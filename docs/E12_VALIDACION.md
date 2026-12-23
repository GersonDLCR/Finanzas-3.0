# E12 – Calidad transversal, recuperación y revisión de alcance (v0.22)

## Cambios
- Configuración: verificación global de datos locales (formatos, decodificación y reconstrucción de diarios, montos/partidas, referencias seleccionadas), resumen por espacio. La detección es estructural, no auditoría financiera ni autenticación de datos.
- Copia JSON de todos los espacios y los 12 registros conocidos por espacio, con versión, fecha y SHA-256. No incluye cookies, sesiones, credenciales, almacenamiento de otros sistemas, ni adjuntos. No cifrada. La huella comprueba alteración accidental, no autoría.
- Vista previa sin escritura, rechazo de archivo desconocido/alterado/inconsistente, copia previa obligatoria, confirmación explícita, bloqueo coordinado de registro y espacios y rechazo si el estado cambió desde la copia previa.
- Reemplazo global, no fusión. Reversión ante error de escritura cuando es posible; localStorage no garantiza atomicidad frente a cierre abrupto. Copia de rescate de datos inconsistentes descargable, no restaurable directamente.
- Permisos locales de prueba: solo propietario para respaldo y reemplazo, sin afirmar seguridad multiusuario real. Mejoras de foco y adaptación móvil. 
- Manual de usuario en Markdown y revisión individual de los 135 requisitos, según alcance de implementación de E02–E12 (68 operativos en demo, 62 parciales, 5 pendientes). Es una revisión de cobertura funcional, no 135 pruebas de aceptación independientes. 
- Scripts npm test y npm run verify para repetir regresión, lint, TypeScript y build.

## Pruebas
- Suite 115/115 (108 anteriores y 7 nuevas). Allowlist de claves, copia exacta multi-espacio, controles de huella/versionado, diario corrupto/duplicado y referencias faltantes, restauración con fallo simulado de cuota y rollback, compatibilidad v1, 3000 operaciones repartidas en 3 espacios (1000 por espacio). No es una prueba de concurrencia multiusuario real.
- No se activaron PostgreSQL, OAuth, SUNAT, servicios externos ni operaciones fiscales o bancarias. Datos de prueba exclusivamente.
- TypeScript, ESLint y build de producción aprobados. npm test: 115/115.
- Chromium producción: creación de movimiento, recordatorio y espacio; exportación, estado cambiado/rechazado, restauración exacta, archivo alterado rechazado, rol consulta sin acceso, 23 vistas, móvil 390/320 px en pantallas principales y sin errores JS. Endpoint de OAuth apagado devuelve 503/no-store y perfil redirige a acceso.
- Regresión adicional: flujos E08–E11 (jornada/cobros/gastos, inventario/compra/venta/cobro/reversión, honorarios/retenciones/obligaciones, calendario/reportes/exportación PDF) y comprobación de integridad/copia con registros ficticios generados por cada flujo.
