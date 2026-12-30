# Fase posterior a la auditoría · simulación integral por perfiles

Solicitud del propietario: interpretar roles económicos profesionales y someter el sistema a prueba exhaustiva cuando finalice la auditoría en curso, sin interrumpir su orden. Esta fase está **planificada, no ejecutada**.

## Entrada y orden
1. Terminar el contraste de los 135 requerimientos y 130 controles suplementarios, documentar pruebas positivas/negativas y dependencias.
2. Corregir brechas implementables en demo; separar bloqueos por infraestructura, autorización, normativa e integraciones externas. No cerrar un requisito sin evidencia.
3. Ejecutar simulaciones transversales con instalaciones/espacios ficticios aislados, saldos iniciales trazables y varios ciclos mensuales/anuales, sin datos reales ni servicios de pago.
4. Registrar para cada escenario: perfil, ID de requisito, datos iniciales, acciones, resultado esperado y observado, asientos/ausencia de asiento, saldos, captura o prueba automática, defecto, severidad y decisión. Repetir regresiones tras cada corrección.
5. Verificar rendimiento, recuperación, accesibilidad, UI/UX y manual final. Aprobación antes de declarar listo para operación real.

## Perfiles mínimos (ampliar al catálogo original)
| Perfil | Casos de extremo a extremo |
|---|---|
| Taxista profesional | Jornadas calle/app, propina, comisión, cobro diferido, GNV/gasolina, km, mantenimiento, neumático, seguro, depreciación y costo real sin doble asiento. |
| Dependiente profesional | Sueldo, bonos, descuentos, gratificación/CTS cuando corresponda y en simulación explícita, gastos, obligaciones, ahorro, metas y patrimonio. |
| Usuario avanzado de tarjetas | Multitarjeta y multimoneda, fecha corte/pago, cuotas/cargos, pagos parcial/completo, disposiciones autorizadas, devolución, mora, beneficios, comparación informativa y saldo. |
| Propietario y arrendador de flota | Varios vehículos, arrendatario y garantía, cuotas, incidencias, mantenimiento, multas, tiempos sin alquilar, cobranza, valoración y rentabilidad por unidad sin duplicar registro. |
| Independiente | Honorarios, RHE ficticios, retención referencial, cobros diferidos y gastos, calendario fiscal sin SOL real. |
| Empresa | Compras/ventas al contado y crédito, inventario, cobranzas, pagos, terceros, cuentas, impuestos referenciales, flujo, cierre y reportes. Probar varios giros. |
| Familia y persona | Presupuestos, metas, fondo emergencia, reservas, ingresos variables, obligaciones, fondos compartidos y separación de espacios. |
| Inversionista | Tenencia, adquisición/venta, valoración, depreciación donde proceda, rendimiento/costos, valor histórico y resultado realizado/no realizado separados. |
| Prestamista/prestatario | Capital, cronograma regular/irregular, pagos, mora, garantía, amortización, reprogramación y reversión. |
| Administrador/contador/consulta | Roles y segregación de espacios locales, integridad, filtro, cierre, reversión, respaldo/restauración y exportación; autorización real solo con infraestructura explícita. |

## Criterios transversales
- Independencia de espacios, saldos iniciales, divisas, transferencias internas, duplicados, reversión y periodos cerrados.
- Casos de éxito, error, datos extremos, fechas, pérdidas, faltantes, mora, cancelaciones, insuficiencia de liquidez, devoluciones y concurrencia.
- Reconciliar que un hecho económico produzca el número correcto de partidas y no aumente gasto/ingreso, patrimonio o liquidez indebidamente.
- Móvil/desktop, controles accesibles, estados vacíos, tiempos de carga, registro y restauración; medidas reproducibles sin prometer rendimiento de producción.
- Salidas: matriz de casos con evidencias, lista de defectos priorizada, correcciones y regresión, informe de cobertura y manual revisado. Los bloqueos reales se declaran; no se simula que SUNAT, bancos, autenticación o PostgreSQL estén activos.
