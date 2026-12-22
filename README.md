# GR – Finanzas Gliwy

Aplicación web modular para gestión financiera personal, familiar, laboral y empresarial en Perú.

## Inicio local

Requiere Node.js compatible con Next.js 16.5.3 y npm.

```bash
npm ci
npm run dev
npm run lint
npm run build
```

Abrir http://localhost:3000.

## Estado
E00–E02-C: plan de producto, rediseño adaptable, dashboard, cuentas y movimientos ficticios, filtros, búsqueda global, modo oscuro y exportación CSV. Registro de ingresos, gastos y transferencias en PEN con persistencia local al navegador, asientos equilibrados, consulta de debe/haber y reversiones compensatorias. Espacios personales, familiares, empresariales y laborales con saldos, movimientos y exportación separados; creación y renombrado local y vista previa de permisos. Los datos v1 del espacio personal son compatibles; el guardado requiere Web Locks en un navegador actualizado. No hay inicio de sesión real, sincronización, almacenamiento durable en servidor ni conexión bancaria o tributaria. No ingresar datos personales o financieros reales.

- [Plan maestro](docs/PLAN_MAESTRO.md)
- [Matriz de 135 requisitos](docs/requisitos.csv)

- [Validación E02-A](docs/E02A_VALIDACION.md)
- [Validación E02-B](docs/E02B_VALIDACION.md)
- [Validación E02-C](docs/E02C_VALIDACION.md)
- [Preparación de autenticación](docs/AUTENTICACION_PREPARACION.md)

La persistencia durable, el núcleo transaccional completo y la seguridad continúan pendientes en E02. Las reglas y pruebas históricas no se consideran aprobadas.

### Autenticación prevista
Google y Apple ID como proveedores iniciales, ampliables mediante OAuth/OIDC según requerimientos. Requiere configurar credenciales oficiales por entorno y comprobar sesión segura, recuperación y pertenencia a organizaciones. No hay autenticación simulada presentada como real.
