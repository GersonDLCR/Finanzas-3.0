# PostgreSQL gestionado — borrador inicial, sin activación

Confirmación: el propietario eligió preparar PostgreSQL compatible con Vercel sin activarlo ni generar gastos. Esta etapa no provisiona instancias, no accede a servicios, no incluye credenciales ni conecta el dashboard a una base externa.

- migraciones/001: `migrations/001_identity_ledger.sql`, crea el esquema gliwy con usuarios, identidades proveedor/subject (sin vinculación por correo), organizaciones y membresías, cuentas, eventos y líneas contables. Usa FK compuestas para evitar cruces, idempotencia por espacio, centavos enteros y validación de publicación y reversión. Todo evento comienza como borrador; las líneas y evento publicados son inmutables por operaciones ordinarias.
- `tests/001_smoke.sql`: prueba descartable después de la migración; revierte las filas de prueba. Fue ejecutada en PGlite con PostgreSQL embebido, no en un servidor gestionado.

## Antes de activar

Elegir proveedor y plan (el propietario autorizará costos y creación), revisar región y condiciones, configurar TLS y credenciales separadas para migración y runtime, aplicar mediante migraciones controladas. Habilitar explícitamente políticas RLS para identidad autenticada y organización, privilegios mínimos sin BYPASSRLS, almacenamiento y rotación de sesiones, recuperación, backups, auditoría y restauración. Revisar concurrencia, locks, cierres, inmutabilidad privilegiada, moneda, idempotencia, permisos y roles; probar con dos usuarios reales aislados. El esquema inicial habilita RLS sin políticas y revoca PUBLIC; **no es un esquema de runtime listo para producción**, el propietario de tablas puede superar RLS. Nunca conectar la app con el dueño de migración. La variable DATABASE_URL se reserva sin uso. No migrar automáticamente la demo a usuarios reales.
