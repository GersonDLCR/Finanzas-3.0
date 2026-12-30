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
E00–E12: plan de producto, rediseño adaptable, dashboard, cuentas y movimientos ficticios, filtros, búsqueda global, modo oscuro y exportación CSV. Registro de ingresos, gastos y transferencias en PEN con persistencia local al navegador, asientos equilibrados, consulta de debe/haber y reversiones compensatorias. Espacios personales, familiares, empresariales y laborales con saldos, movimientos y exportación separados; creación y renombrado local y vista previa de permisos. Cuentas PEN, USD y EUR y categorías/subcategorías personalizables por espacio, apertura patrimonial (no ingreso), renombrado y archivado sin pérdida de historial. Transferencias multimoneda con importes reales y valoración común en PEN; ingresos y gastos con tipo de cambio manual y distribución en hasta cinco cuentas. Saldos separados por moneda, sin revaluación general. Detalle opcional de productos/servicios en PEN, reglas de recurrencia semanales/mensuales con confirmación manual y conciliación de extractos parcial/múltiple con desconciliación conservada. Tarjetas con moneda de facturación PEN/USD/EUR y límites separados, cargos/consumos con valoración histórica PEN, cuotas sin interés, ciclos proyectados y pagos desde cuentas de la misma moneda. Reversión especializada de la última operación vigente, integración contable sin duplicar gasto y simuladores aislados de financiación, TCEA estimada y pago mínimo. Devoluciones comerciales vinculadas a compras, disposiciones de efectivo ya realizadas, pagos cruzados con diferencia entre el valor histórico del pasivo y la valoración PEN de la cuenta de origen, adicionales con línea compartida, condiciones y beneficios/puntos de registro manual con historial. Préstamos PEN/USD/EUR recibidos y otorgados con desembolso contable, cronograma de capital uniforme con interés simple o efectivo, periodicidad diaria/semanal/mensual/anual, comisiones/seguros pactados, pagos/cobros parciales, mora por atraso, referencias y reversión especializada. Amortización anticipada de capital, refinanciación con desembolso adicional, simulación aislada de refinanciación y TCEA estimada, mora efectivamente pagada/cobrada, constancia local descargable. Los préstamos extranjeros conservan valoración histórica PEN y cuenta de igual moneda. Presupuestos mensuales/anuales PEN, límites generales y por categoría con alertas e historial de ajustes; metas de ahorro y fondos de emergencia PEN/USD/EUR, reservas respaldadas por cuentas, aportes, liberaciones y reasignaciones sin asientos adicionales. Patrimonio e inversiones PEN: alta por compra o bien existente, depreciación lineal manual, venta/baja total, rendimientos cobrados, asientos y reversión especializada; valoración de mercado independiente, patrimonio neto histórico/estimado y escenario hipotético de inversión. Gestión de vehículos: fichas múltiples, vínculo patrimonial y deuda, lecturas monotónicas, combustible múltiple y pago desde hasta cinco cuentas PEN, mantenimiento, otros gastos, documentos y vencimientos, costos por km observado y rendimiento lleno a lleno monocomustible. Cada gasto se integra una sola vez al diario. Neumáticos individuales, rotación, desgaste, recambio de odómetro con acumulado, expedientes de seguros, multas, siniestros, planes, manuales, mejoras y alquileres, con vínculos a asientos previos y sin duplicación. Trabajo y taxi: jornadas nocturnas, canales, viajes, comisiones y bonos, cobros parciales PEN con comisión retenida, gastos laborales vinculados sin duplicación, indicadores de rentabilidad, CSV y simulación. Negocios: catálogo y terceros, compras/ventas internas PEN con pago inicial o crédito, inventario perpetuo por promedio ponderado, cobros/pagos parciales, costos, saldos, alertas y CSV con integración al diario y patrimonio. Los documentos no son comprobantes fiscales. Tributación: perfil ficticio, parámetros versionados no verificados, honorarios devengados, cobros y retenciones PEN, suspensiones referenciales, comprobantes vinculados, obligaciones manuales, estimaciones y CSV. Conexiones SUNAT desactivadas y sin credenciales SOL. Los datos v1 del espacio personal son compatibles; el guardado requiere Web Locks en un navegador actualizado. Pantalla de acceso y ruta de perfil protegida con NextAuth, deshabilitada por defecto hasta configurar credenciales oficiales; no hay sesión con proveedores verificada, sincronización, almacenamiento durable en servidor ni conexión bancaria o tributaria. No ingresar datos personales o financieros reales.

- [Plan maestro](docs/PLAN_MAESTRO.md)
- [Matriz de 135 requisitos](docs/requisitos.csv)

- [Validación E02-A](docs/E02A_VALIDACION.md)
- [Validación E02-B](docs/E02B_VALIDACION.md)
- [Validación E02-C](docs/E02C_VALIDACION.md)
- [Preparación de autenticación](docs/AUTENTICACION_PREPARACION.md)
- [Validación E02-D](docs/E02D_VALIDACION.md)
- [Validación E03-A](docs/E03A_VALIDACION.md)
- [Validación E03-B](docs/E03B_VALIDACION.md)
- [Validación E03-C](docs/E03C_VALIDACION.md)
- [Validación E04-A](docs/E04A_VALIDACION.md)
- [Validación E04-B](docs/E04B_VALIDACION.md)
- [Validación E04-C](docs/E04C_VALIDACION.md)
- [Validación E05-A](docs/E05A_VALIDACION.md)
- [Validación E05-B](docs/E05B_VALIDACION.md)
- [Validación E06-A](docs/E06A_VALIDACION.md)
- [Validación E06-B](docs/E06B_VALIDACION.md)
- [Validación E07-A](docs/E07A_VALIDACION.md)
- [Validación E07-B](docs/E07B_VALIDACION.md)
- [Validación E08](docs/E08_VALIDACION.md)
- [Validación E09](docs/E09_VALIDACION.md)
- [Validación E10](docs/E10_VALIDACION.md)
- [Preparación PostgreSQL](db/README.md)

La persistencia durable, el núcleo transaccional completo y la seguridad continúan pendientes en E02. Las reglas y pruebas históricas no se consideran aprobadas.

### Autenticación prevista
Google y Apple ID como proveedores iniciales, ampliables mediante OAuth/OIDC. Se ha integrado NextAuth 4.24.15 con el flujo deshabilitado salvo configuración explícita del propietario (ver .env.example). El perfil con sesión está separado de la demo. Falta probar los callbacks oficiales, configurar PostgreSQL y comprobar persistencia, membresías, recuperación y MFA.

E11 incorpora agenda financiera, vencimientos y alertas internas por espacio, recordatorios manuales, referencias documentales (sin subir archivos) y reportes históricos de hasta 24 meses con CSV y vista de impresión. [Validación E11](docs/E11_VALIDACION.md).

E12: verificación de integridad, copia global JSON y restauración local coordinada, controles de permisos de demostración, revisión de requisitos. [Manual de usuario](docs/MANUAL_USUARIO.md) · [Matriz de 135 requisitos](docs/requisitos.csv) · [Validación E12](docs/E12_VALIDACION.md).

v0.23 — Renovación UI/UX transversal: nueva identidad visual, navegación por URL, búsqueda sin distinción de tildes, accesos contextuales, cambio directo de espacio y preferencias de tema persistentes. [Validación de interfaz](docs/UIUX_V023.md).

v0.24 — Experiencia operativa del núcleo: indicadores navegables al diario, vistas de impacto contable, paginación y exportación completa, alta desde una cuenta y revisión previa del asiento. [Validación v0.24](docs/UIUX_V024.md).

v0.25 — UX de tarjetas, préstamos y deudas: cartera filtrable, vencimientos por estado, próximos importes por fecha, atajos al detalle e historial y controles de operación visibles. [Validación v0.25](docs/UIUX_V025.md).

v0.26 — UX de trabajo y taxi, vehículos: historial filtrable, estados de cobro, distribución de ingresos y gasto vehicular, atajos y expedientes por atención. [Validación v0.26](docs/UIUX_V026.md).

v0.27 — UX de presupuestos, ahorros y patrimonio: clasificación accionable, metas por moneda, progreso y respaldo, composición contable y cartera filtrable. [Validación v0.27](docs/UIUX_V027.md).

v0.28 — UX comercial, tributaria y documental: preparación de catálogos, prioridades de inventario y vencimientos, filtros de historiales y clasificación de vínculos. [Validación v0.28](docs/UIUX_V028.md).

v0.29 — UX de calendario, alertas y reportes: prioridades, filtros de lectura, navegación día/mes, gráficos con línea cero, periodos rápidos y detalle filtrable. [Validación v0.29](docs/UIUX_V029.md).

v0.30 — UX de espacios, preferencias y recuperación: estado activo, búsqueda y filtro por tipo, navegación de ajustes, pasos de respaldo y confirmación de reemplazo. [Validación v0.30](docs/UIUX_V030.md).

v0.31 — Banco de escenarios QA: 673 movimientos y 310 registros auxiliares en tres espacios nuevos, mediante carga local segura desde Dashboard o Espacios. [Casos de prueba y límites](docs/DATOS_DE_PRUEBA_V031.md).

v0.32 — Inicio de auditoría funcional E02/E03: matriz de los 135 requisitos, índice de controles históricos y correcciones de recurrentes, idempotencia local y filtro múltiple de categorías. [Informe de ola 01](docs/AUDITORIA_V032.md).

v0.33 — Auditoría del cierre local y ajustes entre meses. [Informe de ola 02](docs/AUDITORIA_V033.md). El cierre bloquea nuevos asientos y aperturas retroactivas por espacio; la reversión general puede contabilizarse en el periodo abierto. La corrección especializada posterior sigue pendiente.

v0.34 — [Auditoría de movimientos y conciliación](docs/AUDITORIA_V034.md): comisiones PEN separadas en transferencias, descuentos/recargos por línea, importación local de extractos CSV con deduplicación y controles para archivar cuentas.

v0.35 — [Auditoría de divisas y medios de pago](docs/AUDITORIA_V035.md): venta de divisa a PEN con costo promedio histórico verificable y resultado separado; control de distribución de pagos.

v0.36 — [Auditoría de tarjetas](docs/AUDITORIA_V036.md): disposición con deuda bruta, neto y comisión, canales, producto versionado, deuda facturada/proyectada/vencida y verificación histórica.

v0.37 — [Auditoría de préstamos y deudas](docs/AUDITORIA_V037.md): cronograma pactado, frecuencia cada quince días, aplicación explícita por componente y mora confirmada con referencia única.

v0.38 — [Auditoría de amortización y garantías](docs/AUDITORIA_V038.md): comparación de plazo y cuotas, adelanto íntegro según pacto, vínculo patrimonial y aval con liberación referenciada.

v0.39 — [Auditoría de reprogramación y trazabilidad](docs/AUDITORIA_V039.md): nuevas versiones pactadas/calculadas, refinanciación sin desembolso y hora de pago declarada.

v0.40 — [Auditoría de presupuestos y metas](docs/AUDITORIA_V040.md): corte histórico, aportes previstos frente a reservas efectivas, versiones y motivos. [Plan posterior de simulación integral](docs/PLAN_SIMULACION_INTEGRAL.md).

v0.41 — [Auditoría de patrimonio e inversiones](docs/AUDITORIA_V041.md): venta parcial de lotes, costos, comisiones y referencias; valoración manual y garantía.

v0.42 — [Auditoría de calendario y alertas](docs/AUDITORIA_V042.md): vistas semanales, pago/cobro de cuota exigible, preferencias y severidad.

v0.43 — [Auditoría de reportes y documentos](docs/AUDITORIA_V043.md): corte intramensual, exportación trazable, indicadores de caja y versiones de referencias.
