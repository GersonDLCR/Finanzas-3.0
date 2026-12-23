# Auditoría funcional v0.32 · Ola 01: fundamentos y movimientos

## Base y criterio
La revisión utiliza la matriz original de 135 IDs de Finanzas 4.0 F01-D v1.0-rc1, las especificaciones del núcleo, los requerimientos de Proyecto Finanzas / Gliwy Finances y el banco de escenarios v0.31. No se publican copias de los documentos privados. La matriz histórica de cobertura E12 permanece intacta.

- [Seguimiento de 135 requisitos](AUDITORIA_FUNCIONAL.csv): cada ID original se conserva; 29 contrastados en esta ola (E02/E03), los restantes permanecen por revisar.
- [Seguimiento de controles](AUDITORIA_CONTROLES.csv): 93 controles de auditoría, 27 precisiones y 10 pendientes históricos, individualmente identificados con vínculos. No se dan por cerrados por revisar los requisitos asociados.
- VALIDADO_LOCAL: se verificó comportamiento en la demostración, no certifica producción; las dependencias transversales pendientes se consignan.
- PARCIAL: existe funcionalidad, pero faltan condiciones de aceptación.
- BLOQUEADO: requiere infraestructura/configuración externa que no se autoriza ni activa por esta ola.
- POR_REVISAR: cobertura histórica orientativa, sin nueva aceptación.

## Resultados y correcciones
1. RF-003: filtro múltiple por IDs exactos, incluyendo subcategorías y categorías archivadas en el diario. No duplica filas y usa la misma selección para exportación.
2. RF-004: fecha final inclusiva, omisión explícita sin asiento, historial y exclusión del calendario. El diálogo fija la fecha elegida; evita que un cambio concurrente confirme el siguiente vencimiento involuntariamente.
3. AMP-007: repetición de una confirmación recurrente con misma carga recupera el asiento original; una tasa o carga distinta se rechaza. Es idempotencia local, no durable general.
4. RF-098: la comprobación de copia rechaza una ocurrencia simultáneamente confirmada y omitida; se mantiene compatibilidad de las copias anteriores.

## Brechas prioritarias no ocultas
- Cierre de periodos y reversión en periodo posterior (AMP-006/A01); debe resolverse transversalmente antes de certificar libros cerrados. No simular un cierre sin la política de compensación histórica.
- Costo histórico y diferencia cambiaria, comisiones y distribución combinada con tarjetas; importación de extractos; archivo de cuentas con obligaciones y saldos, descuentos/recargos por detalle.
- Identidad real, membresías, MFA, recuperación, archivos privados y respaldo de BD: bloqueados por la condición de demostración local y credenciales externas pendientes. PostgreSQL permanece preparado pero no activado; MySQL excluido.
- No se modifica el banco de 673 registros financieros y 310 auxiliares. No se modifica ni reemplaza información existente del navegador.

## Siguiente orden propuesto
1. Completar brechas de núcleo y movimientos que se pueden resolver localmente, con pruebas del cierre y correcciones históricas.
2. Tarjetas E04 y préstamos/deudas E05.
3. Planificación/patrimonio E06; vehículos E07; trabajo E08.
4. Negocios E09; tributación E10; reportes E11; seguridad, archivos, recuperación y UX E12.
5. Reconciliar los controles históricos uno por uno y ejecutar regresión integral. Las dependencias externas permanecen explícitas hasta autorización del propietario.

## Validación ejecutada
- npm run verify: 144/144 pruebas, ESLint, TypeScript y build de producción aprobados.
- Chromium con banco integral: selección de dos categorías y subcategorías, CSV completo coherente; regla semanal finita, primera fecha omitida sin alterar diario, segunda confirmada una vez, finalización, recarga, desaparición de la ocurrencia en calendario, integridad con 674 asientos tras la operación ficticia y prueba a 390/320 px. Sin errores JavaScript observados. Se corrigió desbordamiento del filtro de cuentas con nombres largos.
