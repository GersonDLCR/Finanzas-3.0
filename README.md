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
E00–E01: plan de producto, identidad visual, dashboard, consulta de cuentas y movimientos ficticios, filtros por periodo, búsqueda, modo oscuro y exportación CSV de muestra. No hay inicio de sesión real ni almacenamiento de operaciones, ni conexión bancaria o tributaria. No ingresar datos personales o financieros reales. Vercel sirve esta versión estática de demostración.

- [Plan maestro](docs/PLAN_MAESTRO.md)
- [Matriz de 135 requisitos](docs/requisitos.csv)

El núcleo transaccional, la persistencia y la seguridad se implementarán en la siguiente etapa. Las reglas y pruebas históricas no se consideran aprobadas.

### Autenticación prevista
Google y Apple ID como proveedores iniciales, ampliables mediante OAuth/OIDC según requerimientos. Requiere configurar credenciales oficiales por entorno y comprobar sesión segura, recuperación y pertenencia a organizaciones. No hay autenticación simulada presentada como real.
