# E02-C – espacios financieros y vista previa de roles

Fecha: 22 de diciembre de 2026.

## Alcance implementado
- Espacios iniciales personal, familiar y empresarial; creación de nuevos espacios de esos tipos y laboral. Máximo 20 espacios, nombres únicos, renombrado sin cambio de ID o tipo; no se elimina información.
- El espacio personal conserva exactamente la clave local anterior gliwy:local-demo:v1. Los otros espacios usan claves derivadas de su identificador estable y empiezan con saldo cero. Los datos de muestra existentes se conservan en el espacio personal.
- Selección por pestaña (sessionStorage); registro, saldos, gráficos, búsqueda, reversión, filtros y CSV calculados por espacio activo. El nombre del espacio figura en las exportaciones.
- Vista previa de propietario, administrador, operador y consulta; restricción de acciones de demo en UI y funciones locales. Política pura de referencia para identidad/membresía/organización, con denegación por defecto. No es autorización de producción.
- Perfil de demostración y estado pendiente de Google/Apple/OIDC, plan técnico sin secretos.

## Evidencia
- Lint y build exitosos. 12 pruebas unitarias aprobadas (8 anteriores y 4 de espacios, validación, permisos y saldos).
- Chromium: espacio personal conservado, familiar y empresarial inicialmente vacíos, nuevos espacios con movimientos independientes, selección conservada al recargar, rechazo de nombre duplicado, creación laboral y renombrado con saldo intacto, rol consulta bloquea registro/reversión/exportación, CSV limitado al espacio, escritorio y pantallas 390/320 px, sin errores JS. Revisión visual de la pantalla de espacios.
- Las pruebas previas de transferencias/reversiones se conservan; la integración E02-C usa las mismas operaciones con ámbito local.

## Límites y decisiones
Se usan tres cuentas PEN predefinidas por espacio. No hay autenticación real, miembros compartidos, persistencia durable, copia de seguridad o control de acceso servidor. Los permisos son una vista de prueba que se puede cambiar libremente. Cualquier persona con acceso al navegador puede manipular los datos locales. No registrar información real. Las categorías siguen siendo comunes; la personalización de cuentas/categorías se abordará en E03. E02 sigue abierta. No se declaran cumplidos los requisitos de identidad ni los 135 requisitos sin evidencia formal.
