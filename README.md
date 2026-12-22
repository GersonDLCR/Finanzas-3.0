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
E00–E02-A: plan de producto, rediseño adaptable, dashboard, cuentas y movimientos ficticios, filtros, búsqueda global, modo oscuro y exportación CSV. Registro de ingresos y gastos en PEN con persistencia local al navegador, validación y asientos de dos líneas equilibradas. No hay inicio de sesión real, sincronización, almacenamiento durable en servidor ni conexión bancaria o tributaria. No ingresar datos personales o financieros reales.

- [Plan maestro](docs/PLAN_MAESTRO.md)
- [Matriz de 135 requisitos](docs/requisitos.csv)

- [Validación E02-A](docs/E02A_VALIDACION.md)

La persistencia durable, el núcleo transaccional completo y la seguridad continúan pendientes en E02. Las reglas y pruebas históricas no se consideran aprobadas.

### Autenticación prevista
Google y Apple ID como proveedores iniciales, ampliables mediante OAuth/OIDC según requerimientos. Requiere configurar credenciales oficiales por entorno y comprobar sesión segura, recuperación y pertenencia a organizaciones. No hay autenticación simulada presentada como real.
