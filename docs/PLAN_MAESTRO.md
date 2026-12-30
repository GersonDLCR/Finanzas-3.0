# GR – Finanzas Gliwy | Plan maestro
Versión 0.1 · 22/12/2026.

## Alcance y base documental

Preservar los 135 identificadores de Finanzas 4.0 F01-D v1.0-rc1 (99 requisitos y 36 ampliaciones), las reglas de negocio y los controles de calidad. El registro público derivado `requisitos.csv` omite documentos fuente privados y conserva identificadores, dominios, nombres y fase objetivo; no acredita implementación. Los 93 controles de auditoría, 27 precisiones y diez pendientes A01–A10 deberán contrastarse individualmente al implementar cada dominio.

La aplicación inicial será Next.js, TypeScript, GitHub y Vercel, sin MySQL. La persistencia de demostración será local al navegador, no sincronizada ni apta para información real. No usar el filesystem de Vercel como almacenamiento mutable. Preparar una capa de repositorios para sustituirla por almacenamiento durable y autorizado antes de operar con usuarios reales.

## Etapas y puertas de aceptación

| Etapa | Entregable | Aceptación |
|---|---|---|
| E00 | Plan, matriz y diagnóstico | 135 IDs únicos y asignación de etapas |
| E01 | Identidad visual, shell adaptable, dashboard de muestra | Compilación, lint, navegación y datos claramente ficticios |
| E02 | Modelo de dominio, núcleo de partida doble, organizaciones y persistencia | Asientos equilibrados, reversión, idempotencia y aislamiento; distinguir demo y autenticación real |
| E03 | Cuentas, movimientos, categorías, transferencia, conciliación | Pagos mixtos, multimoneda, saldo inicial sin ingreso, no duplicación |
| E04 | Tarjetas y cuotas | Consumo, saldo, pagos, ciclos, cargos y beneficios coherentes |
| E05 | Deudas y préstamos | Capital/interés, cronogramas, amortización y reversión |
| E06 | Presupuestos, metas, patrimonio e inversiones | Reservas no son gasto, valoración separada, rendimiento verificable |
| E07 | Vehículos | Combustible, kilometraje, documentos, llantas, seguros, siniestros |
| E08 | Trabajo y taxi | Jornadas cruzando medianoche, bonos, comisiones, gastos vinculados y rentabilidad |
| E09 | Negocios | Compras, ventas, terceros, inventarios, cobros y pagos sin duplicación |
| E10 | SUNAT e integraciones | Registro y simulación; servicios reales solo con contratos oficiales y autorización |
| E11 | Calendario, alertas, reportes y documentos | Conciliación, exportación y vínculos de origen |
| E12 | Calidad transversal, seguridad, recuperación y manual | Pruebas negativas, accesibilidad, regresión y revisión de los 135 requisitos |

La asignación a una etapa es objetivo, no una exclusión de dependencias: seguridad, permisos, documentación, pruebas y UX son transversales desde el inicio. El plan podrá refinarse con decisiones explícitas, sin sustituir IDs ni borrar requisitos.

## Reglas no negociables
- Un hecho económico tiene una identidad estable, aunque aparezca en varios módulos.
- Dinero en unidades menores o decimal exacto; no usar coma flotante para sumas contables.
- Separar liquidez, resultado, reservas, deuda, patrimonio y estimaciones.
- Un préstamo recibido, transferir entre cuentas propias o amortizar capital no son ingreso/gasto ordinario.
- Los borradores y simulaciones no contabilizan. Los eventos publicados son inmutables y sus correcciones se compensan.
- No guardar credenciales SOL ni PAN/CVV; no presentar datos tributarios sin autorización y contrato vigente.
- No usar datos privados en fixtures, logs o repositorio público.

## Estado inicial
E00 documentado; E01 interfaz de demostración implementada y comprobada localmente. Los 135 requisitos conservan estado PENDIENTE hasta contar con evidencias de aceptación. No se declara cerrada ninguna incidencia histórica por la existencia de documentación.

## Identidad y acceso (confirmación del propietario 22/12/2026)

Se prioriza inicio de sesión real con Google y Apple (cuentas Google e iCloud/Apple ID), y una arquitectura extensible a otros proveedores OAuth/OIDC definidos durante E02, según viabilidad y autorización. Confirmación explícita del propietario, coherente con F4-RF-093/094/097 y AMP-001/002/003/004.

- No construir formularios que imiten Google o Apple ni pedir contraseñas de terceros.
- Usar flujos oficiales del proveedor; validar callback, state, nonce/PKCE según el protocolo y establecer sesión de servidor segura.
- Mantener identidad del proveedor separada del perfil interno y las membresías de organizaciones. No vincular cuentas automáticamente solo por coincidencia de correo; exigir un proceso autenticado y verificado.
- Registrar recuperación, cierre de sesión, revocación y protección de rutas privadas. No considerar un selector de perfil de demostración como inicio de sesión.
- Los secretos de integración se configuran únicamente en variables de entorno seguras de Vercel y nunca se publican en el repositorio ni se envían por chat.
- Google y Apple requieren sus credenciales y configuración oficial (incluidos callback y dominio); el acceso real y la persistencia durable se validarán antes de usar información de clientes. No introducir MySQL en la versión inicial.
- En E01 seguir mostrando exclusivamente datos ficticios; ningún usuario debe ingresar datos reales.


## Avance E02-A – identidad visual y núcleo local

Referencia visual autorizada por el propietario: https://finanzas-gliwy.vercel.app/. Se conserva la intención del diseño (marfil, detalles dorados, navegación modular) con una interfaz propia, tonos verde profundo, mayor contraste, espacios, jerarquía, animaciones moderadas y adaptación móvil. La referencia no se modifica.

Se incorpora registro local de ingresos y gastos en PEN, con importes exactos en céntimos y un asiento equilibrado por operación. Se reconstruyen entradas válidas al leer el almacenamiento local. Las cuentas, el resumen, los gráficos y las listas se actualizan según los datos. No se da por cerrada E02: faltan persistencia durable, aislamiento, membresías, autenticación, reversión, idempotencia transaccional y pruebas de integración. Los módulos futuros se identifican explícitamente como en desarrollo.


## Avance E02-B – transferencias, asientos y reversión local

Se amplía la demostración a transferencias entre las tres cuentas PEN, consulta de debe/haber y reversión compensatoria de movimientos locales. Se conserva el original y se registra un asiento inverso con la fecha original; ambos quedan visibles. Los gráficos y resultados excluyen los pares revertidos, las transferencias son neutras para resultado y liquidez total, y los saldos se calculan a partir de los asientos locales. El guardado coordina pestañas del mismo origen mediante Web Locks e identifica cada operación con un UUID estable durante su formulario. Los datos anteriores se reconstruyen sin modificar el formato de almacenamiento. No se permite revertir datos semilla ni una reversión.

La fecha de reversión es una regla provisional de demostración, no de contabilidad formal. No se ha implementado cierre de periodos, moneda extranjera, auditoría durable, sincronización o seguridad multiusuario. E02 sigue abierta; la autenticación Google/Apple exige configuraciones oficiales del propietario y almacenamiento seguro. Los 135 requisitos permanecen sujetos a sus puertas de aceptación.


## Avance E02-C – espacios y roles de demostración

Se incorpora selector de espacios personales, familiares, empresariales y laborales, creación y renombrado con identidad estable, registro de movimientos por clave independiente y saldo cero para nuevos espacios. El espacio personal conserva su almacenamiento v1 y datos semilla; la selección se conserva en la pestaña. La consulta, búsqueda, reversión y CSV trabajan sobre el espacio activo. Se añade vista previa de permisos de roles y política de referencia con denegación por defecto por membresía y organización. La simulación no autentica usuarios, ni garantiza aislamiento contra manipulación del navegador.

La preparación de Google, Apple y otros proveedores se documenta en AUTENTICACION_PREPARACION.md. No se habilitan botones de acceso sin configuración ni se crean usuarios reales. El siguiente avance exige elegir almacenamiento durable y configurar los proveedores mediante credenciales oficiales en Vercel, tras seleccionar biblioteca. Sin MySQL; ninguna etapa o requisito se declara cerrado por esta simulación.


## Avance E02-D – primera integración de acceso y migración PostgreSQL

El propietario autorizó preparar PostgreSQL gestionado compatible con Vercel, sin activar un servicio ni generar gastos. Se incluye SQL inicial para usuarios, identidades externas, espacios, membresías, cuentas y partida doble con claves compuestas por espacio, idempotencia, reversión, publicación balanceada e inmutabilidad. RLS se habilita sin políticas de acceso (denegación por defecto); no existe conexión ni se han concedido permisos a un runtime. El esquema se probó en un motor PostgreSQL embebido descartable, no una base gestionada.

NextAuth 4.24.15 integrado con Google y Apple. Pantalla de acceso, ruta de perfil protegida y configuración server-only con activación explícita. Las credenciales, callbacks oficiales, almacén durable, sesión revocable, MFA, recuperación y membresías de servidor quedan pendientes. No se habilita el manejo de datos reales o se importa la demo. E02 permanece abierta, sin nuevos servicios externos ni costos.


## Avance E03-A – catálogo de cuentas y categorías

En modo local se implementan cuentas personalizadas de activo (PEN), apertura en fecha e importe exacto, renombrado y archivo sin eliminación; los saldos archivados permanecen en el total. La apertura se deriva de metadatos inmutables del catálogo como asiento equilibrado de activo contra patrimonio. No aumenta ingresos, gastos ni resultado. Los saldos iniciales de fixtures históricos no se duplican. Los IDs antiguos se conservan y los nuevos son estables. Las cuentas y categorías quedan aisladas por espacio; la misma Web Lock serializa los cambios de catálogo y los movimientos.

Se crean categorías de ingreso/gasto/ambas y subcategorías de un nivel, con restricción de tipo, renombrado y archivo. El histórico utiliza identificadores y resuelve sus nombres actuales (no se sobrescriben los asientos). Se impide registrar operaciones en cuentas/categorías archivadas o antes de su apertura; se conserva la reversión de movimientos previos. Las aperturas no admiten corrección directa en esta DEMO. E03 todavía requiere multimoneda (tipos de cambio), pagos mixtos, detalle por producto, recurrentes y conciliación. E02 mantiene pendientes autenticación real, RLS y base PostgreSQL activada. No se declaran cerrados requisitos sin su aceptación formal.

## Avance E03-B – multimoneda y pagos combinados

La demo admite cuentas de activo PEN, USD y EUR con saldo inicial en moneda nativa y valoración patrimonial en PEN. Los tipos de cambio manuales se almacenan con seis decimales; las conversiones usan enteros y redondeo comercial. Se implementan ingresos/gastos extranjeros, transferencias entre monedas con importes reales y valoración PEN común, y registro de ingresos/gastos distribuidos entre 2–5 cuentas con total equivalente exacto. Los saldos por moneda no se agregan entre sí. Los apuntes contables se mantienen en PEN y el detalle y CSV conservan los importes nativos. Los movimientos anteriores PEN se recuperan sin migración destructiva.

No se calcula revaluación de activos ni resultado por diferencias de cambio, ni se usa una cotización oficial o automática. No se ha activado PostgreSQL ni OAuth. Continúa pendiente E03-C: detalle de movimientos, recurrentes y conciliación; E04 aborda tarjetas. Véase E03B_VALIDACION.md. No se cierran requisitos formalmente.

## Avance E03-C – detalle, recurrentes y conciliación

El detalle opcional de ingresos/gastos incluye hasta 15 productos o servicios, cantidades de hasta tres decimales y precio unitario en PEN. Se exige que el total coincida con el equivalente contable; el desglose no genera otro asiento ni inventario. Se conserva al recuperar, consultar, revertir y exportar.

Las reglas de ingresos/gastos semanales y mensuales son de una cuenta; el calendario mensual conserva el día ancla ajustado a fin de mes. Confirmación manual del próximo vencimiento hasta la fecha actual de Lima, con identificador determinista por regla/fecha y tasa manual si es moneda extranjera. Pausar/reactivar no altera asientos. No hay scheduler ni pagos automáticos.

Conciliación manual por cuenta y moneda: registra referencia, fecha e importe del extracto con asignaciones parciales o múltiples, sin sobreasignar saldos nativos pendientes. La desconciliación conserva el registro, libera asignaciones y permite rehacer; un movimiento posteriormente revertido se marca para revisión. No cambia el libro ni saldos. No hay importación bancaria ni conciliación automatizada. E03 mantiene pendientes alcance de tarjetas, comisiones/valoración formal, fuentes de tasas y ampliaciones de conciliación más allá de esta demo. Siguiente: E04, tarjetas de crédito. E02 sigue abierta, sin activar PostgreSQL ni credenciales OAuth.

## Avance E04-A – núcleo de tarjetas de crédito

Ficha de tarjeta con alias, emisor, cuatro dígitos ficticios, límite de crédito PEN, fecha de alta y ciclo fijo (días 1–28); edición de alias/emisor/límite y archivo sin deuda. Alta desde saldo cero. Consumos y cargos reales (interés, comisión, seguro y membresía); moneda original PEN/USD/EUR y total efectivamente facturado en PEN. Compras en 1–36 cuotas sin interés, distribución exacta de céntimos, fechas de corte/vencimiento y proyección de estados agrupados por ciclo; pagos parciales o totales desde cuenta PEN, asignados por antigüedad de vencimiento. Rechazo de sobrelínea, sobrepago, fecha futura y operaciones anteriores a la última de la tarjeta. El gasto se reconoce al consumir con contrapartida de pasivo, no reduce liquidez; el pago debita pasivo y acredita activo sin duplicar gasto. La deuda en el dashboard se presenta separada de liquidez. Catálogo por espacio y Web Lock compartida; asientos dentro del libro existente.

E04-B pendiente: líneas y pagos multimoneda, devolución/reversión especializada, cuotas con interés y simulación de financiación/pago mínimo, TEA/TCEA y condiciones históricas, beneficios, adicionales, disposición de efectivo autorizada y otros requisitos de la matriz. Sin conexión bancaria, cronograma contractual ni pago real. No se activa PostgreSQL ni OAuth.

## Avance E04-B – moneda, reversión y simulación financiera

Tarjetas de facturación única PEN/USD/EUR. Las anteriores conservan PEN implícito; moneda inmutable. Línea/deuda/disponible y cronogramas por moneda, sin sumar monedas diferentes. Los cargos extranjeros almacenan tasa histórica manual y valoración PEN; pagos desde cuenta nativa de la misma moneda cancelan el valor contable PEN medio proporcional del pasivo, con ajuste exacto al liquidar. No se calcula resultado cambiario ni conversión de pago cruzada. Mantiene doble partida y saldos nativos.

La última operación vigente de una tarjeta activa puede revertirse con asiento inverso en la fecha original, sin sobrescribir historial. Revierte tanto cargo como pago, impide duplicidad y superar línea, respeta permisos, cancela cuota o restaura saldo; no equivale a devolución comercial. Los registros anteriores E04-A siguen decodificando sin migración destructiva.

Simulador separado de la contabilidad: cuota fija mensual, TEA a TEM, capital/interés/cargo fijo por periodo, ajuste último céntimo y TCEA estimada por TIR mensual. Pago mínimo ilustrativo configurable (porcentaje de capital y piso más intereses y cargos), no se atribuye a ningún banco. No se registran intereses proyectados como deuda. E04-C continuará devoluciones comerciales, líneas/pagos cruzados si se requiere, condiciones y cambios históricos, tarjetas adicionales, beneficios/puntos y disposiciones de efectivo registradas autorizadas. E02 permanece pendiente de servicios activos; no activar PostgreSQL, OAuth ni banco.

## Avance E04-C – devoluciones, disposiciones y condiciones (v0.11)

Devoluciones comerciales vinculadas a compras vigentes: reducen el gasto por su categoría y la deuda, sin registrarse como ingreso. Se reduce la última cuota de la compra progresivamente y se reasignan los pagos vigentes por vencimiento. Límite por compra no devuelta y deuda total. No admite créditos a favor del titular ni devolución bancaria real. En moneda extranjera se usa el costo histórico proporcional del pasivo; no se reconstruye el tipo de cambio del comercio.

Disposiciones ya realizadas registradas como aumento de activo y pasivo (una cuota y misma moneda de facturación); costos reales como cargos separados. Pagos cruzados permiten indicar importe efectivamente debitado y, cuando corresponde, tasa manual de origen. La diferencia contra el valor histórico proporcional del pasivo queda en una cuenta contable de ingreso/gasto cambiario; no equivale a revaluación integral de activos y pasivos. Los reportes netean devoluciones y muestran la diferencia cambiaria. El gráfico de distribución solo representa categorías de gasto neto positivo.

Adicionales con alias y cuatro dígitos ficticios comparten la línea del titular; se conserva la identificación en el consumo. TEA, TCEA, línea, puntos y beneficios se registran manualmente y sus cambios quedan en el historial de condiciones desde esta versión. No hay cálculo de recompensas automático, permisos de adicionales, financiación contractual con interés, línea de facturación simultáneamente en varias monedas ni integración bancaria. Próximo bloque: E05 deudas/préstamos. Los requisitos pendientes quedan abiertos para refinamiento. E02 continúa sin activar PostgreSQL ni OAuth.

## Avance E05-A – préstamos y deudas (v0.12)

Módulos operativos separados para préstamos otorgados y deudas recibidas en PEN. Un desembolso registrado crea simultáneamente el activo por cobrar o el pasivo y la contrapartida en la cuenta de liquidez; el contrato forma parte del evento inmutable en el mismo libro y no requiere un segundo almacenamiento. Alias ficticio del acreedor/deudor, garantía/garante descriptivo, tasa anual simple sobre principal original o TEA efectiva sobre saldo proyectado, capital uniforme distribuido al céntimo, 1–120 cuotas, frecuencia diaria/semanal/mensual/anual (ancla de fin de mes). Comisiones fijas por cuota, seguro en deuda recibida; no se calcula TCEA contractual. Sin intereses devengados automáticamente.

Pagos/cobros reales parciales o completos, hasta saldo contractual, asignación por antigüedad de cuota y orden seguro → comisión → interés → capital. Interés/comisiones/seguros se reconocen al pagar o cobrar, el capital nunca es ingreso/gasto. Adelantar cuotas conserva el cronograma pactado; no es amortización anticipada con recálculo. Fecha/referencia opcional de comprobante, historial visible y reversión de última operación vigente, incluso apertura sin pagos vigentes. Recuperación secuencial desde eventos y validación de vínculo y asignación. Dashboard, filtro de transferencias y detalle contable, exportación CSV, conciliación de movimientos de la cuenta y saldos nativos. Cuotas vencidas identificadas por fecha y días de atraso, sin intereses moratorios automáticos.

E05-B pendiente: capital no desembolsado inicialmente, multimoneda, cronogramas pactados no regulares, recálculo por amortización anticipada, simulación y refinanciación, TCEA, políticas de mora, elección de componente, documentos y detalle de garantes, cumplimiento contractual ampliado. No se activa PostgreSQL, OAuth ni transacciones reales.

## Avance E05-B – préstamos avanzados (v0.13)

Contratos PEN, USD y EUR: mismo libro de partida doble, importes y cronogramas nativos, cuenta de liquidez de igual moneda y valoración PEN histórica fija del contrato. El capital se valora por diferencia de saldos históricos redondeados, de modo que la liquidación cancela exactamente el activo/pasivo. Los intereses y cargos se valoran a la misma tasa histórica; no se calcula diferencia cambiaria en préstamos ni revaluación, tampoco cotización actual para desembolsos adicionales. Los contratos PEN de E05-A conservan esquema y comportamiento.

Amortización anticipada real de capital (parcial o total) para contratos sin cuotas exigibles ni parcialmente pagadas; desde la fecha pactada reinicia el cronograma sobre capital restante con el número de cuotas pendientes, manteniendo condiciones vigentes. No devenga automáticamente intereses acumulados hasta esa fecha; el usuario registra únicamente condiciones previamente acordadas. Refinanciación con desembolso adicional real en la misma moneda, sin cuotas exigibles/parciales, reemplaza condiciones futuras con nueva tasa/método/plazo, comisiones y seguros; registra solo el capital adicional, sin resultado. Revisiones inmutables en el evento contable, reversión especializada LIFO y reconstrucción secuencial. El cronograma muestra la versión vigente, no los cronogramas históricos completos, pero los eventos e importes previos permanecen consultables.

Simulador de refinanciación con capital pendiente + adicional opcional (incluido cero), primera cuota, total y TCEA estimada por TIR de cuotas de intervalo uniforme; no registra eventos. No es cotización contractual ni cálculo con días exactos. Registro de interés moratorio efectivamente pagado/cobrado mientras existan cuotas vencidas, no capitalizado ni calculado por banco. Constancia TXT local no fiscal con identificación, fecha, importe, referencia y estado; exportación sujeta al rol. No hay documentos adjuntos ni reglas bancarias. Quedan abiertos la renegociación sin desembolso adicional como evento real y la refinanciación de atrasos/parciales, cambio de moneda, valoración cambiaria real, calendarios irregulares, devengo y mora automática, documentos y cumplimiento ampliado. Próximo bloque E06: planificación financiera.

## Avance E06-A – presupuestos, ahorros y metas (v0.14)

Presupuesto mensual o anual en PEN, límite general o por categoría (incluye subcategorías de una categoría principal). Comparación con gastos netos reconocidos en el libro: incluye intereses/cargos que sí son gasto, excluye capital y transferencias, netea devoluciones y reversiones. Umbral configurable, alertas de aproximación, límite alcanzado y exceso. Versión de cada ajuste/archivo con fecha; un presupuesto por alcance y periodo, sin sumar límites superpuestos. Dashboard muestra alertas de presupuestos del mes y año seleccionados. Los límites son informativos, no impiden registrar gastos.

Metas personales, familiares, de negocio o trabajo según espacio local, incluyendo fondo de emergencia: cuenta de respaldo, moneda de cuenta PEN/USD/EUR, objetivo, fecha, aporte inicial y frecuencia flexible/semanal/mensual con importe pactado. Registro manual de reservas en un subregistro de planificación por espacio y con el mismo Web Lock del libro. Guarda la creación y reserva inicial en una sola actualización. Aportes, liberaciones y reasignaciones entre metas de la misma cuenta con historial; no modifica liquidez ni genera gasto/ingreso. Se impide reservar más que el saldo real no asignado, superar el objetivo, liberar más que lo reservado, mover entre cuentas o archivar con reservas pendientes. Si un gasto posterior deja la cuenta sin respaldo, se muestra déficit; no se impide gastar ni se transfieren fondos reales. Dashboard muestra total reservado actual separado por moneda.

Pendiente E06-B: registro de bienes e inversiones, valoración, depreciación, venta y baja, patrimonio neto, indicadores y escenarios de proyección. E06-A no automatiza aportes, no mueve dinero, no bloquea gastos y no hace transferencias intercuenta entre metas; almacenamiento de demostración local, sin activar PostgreSQL ni OAuth. Los límites e importes se definen por el usuario, no son recomendaciones financieras.

## Avance E06-B – patrimonio e inversiones (v0.15)

Alta de adquisición contra cuenta PEN o incorporación de bien existente al patrimonio inicial (sin ingreso). Tipos: vehículos, edificaciones, terrenos, equipos, depósitos, inversiones, criptoactivos y otros. Depreciación manual por meses completos, lineal, con residual y ajuste exacto a final de vida útil; baja y venta completa con ganancia/pérdida; rendimiento de inversiones cobrado. Reversión inmutable de la última operación vigente. Valoraciones manuales históricas independientes del asiento; indicadores al corte con saldos, préstamos, tarjetas y activos, y estimación de patrimonio incorporando el último valor manual. Las reservas de ahorro no son un activo adicional. Proyección hipotética de inversión sin registrar movimientos. Validación de escritorio/móvil y 74 pruebas automatizadas.

Alcance de demostración: activos valorados y operaciones patrimoniales en PEN, sin cotizaciones, unidades, lotes ni ventas parciales, depreciación fiscal, devengo automático ni valoración cambiaria actual. Garantías/restricciones son anotaciones, no determinación legal. No se activaron proveedores OAuth, PostgreSQL ni servicios de pago. Los calendarios/alertas generales continúan en E11; E07 sigue con vehículos.

## Avance E07-A – gestión vehicular operativa (v0.16)

Ficha multivehículo con identificación (marca, modelo, año, versión, placa, VIN, cilindrada, color, transmisión, carrocería), múltiples combustibles y archivado. Vinculación opcional y exclusiva por ficha a un bien vehicular patrimonial y a un préstamo recibido ya existentes, sin crear otra partida. Lectura manual de odómetro inicial e histórico monotónico; gastos vehiculares contienen una lectura de kilometraje. Abastecimiento con cantidad, unidad, precio, lugar y llenado completo/parcial; múltiples combustibles y hasta cinco cuentas PEN distintas en un único asiento. Mantenimiento preventivo, correctivo o predictivo, taller/responsable, repuestos y mano de obra opcionales reconciliados con total, días fuera de servicio y próximo plazo por fecha/km. Otros gastos vinculados, categoría y nota. Documentos con emisor, referencia, emisión, vencimiento, historial por tipo y aviso de 30 días. Costos del periodo, cantidades por combustible, costo por km observado y rendimiento lleno a lleno únicamente para fichas monocomustible con dos llenados completos. Consulta del asiento, exportación CSV con vehículo y kilometraje y reversión financiera desde movimiento. No se imputa retroactivamente el demo genérico a ningún vehículo.

Pendiente E07-B: sustitución de odómetro, neumáticos individuales/ciclo de vida/rotaciones/desgaste, manuales del fabricante, planes independientes, seguros con coberturas/cuotas/archivos, multas, siniestros, evidencias, indemnizaciones, mejoras patrimoniales y alquileres. E07-A registra gastos PEN desde cuentas, no tarjeta directa ni facturas, y no integra fuentes externas. Los avisos son locales en módulo, no notificaciones automáticas. El costo por km usa distancia entre lecturas disponibles, no medición exacta por jornada. La fecha y km de apertura son fijos; lectura independiente no genera asiento. Reversión del gasto elimina su lectura del cálculo vigente, no la lectura manual independiente. Continúa almacenamiento demo, sin activar PostgreSQL, OAuth ni servicios de pago.

## Avance E07-B – gestión vehicular avanzada (v0.17)

Subregistro local de neumáticos individuales: medida, DOT, profundidad y costo referencial, estados, montaje/desmontaje por posición según carrocería, intercambio atómico entre dos ruedas, inspección, reparación, baja, kilómetros de uso acumulados (excluye repuesto y almacén), gasto vinculado y costo/km observado. Sustitución de odómetro con lectura final e inicial, ajuste acumulado conservado; los gastos y lecturas posteriores convierten la lectura física automáticamente. Los objetivos de servicio y eventos de neumáticos usan km acumulados. Expedientes manuales por vehículo: póliza, multas/impuestos, siniestros, plan, manual, mejoras y alquileres; entidad, referencia/versionado por registros independientes, detalle de cobertura/daños/condiciones, importe de referencia, vencimiento por fecha/km y cierre conservado. Vínculos exclusivos a movimientos PEN ya registrados; sin nuevo asiento, ingresos permitidos para siniestros/alquileres y totales recalculados ante reversión. El diario y los costos operativos no se duplican.

Límites: expedientes informativos, no submódulos de liquidación contractual; coberturas, cuotas pactadas, evidencia, descuentos, recomendaciones y condiciones son campos manuales de texto; no cargas de archivos, cotizaciones automáticas, capitalización automática, indemnización devengada, renta programada ni pagos automáticos. Los costos vinculados a movimientos genéricos se consultan en expediente y no se reclasifican como gastos operativos del vehículo. Pendientes de ampliación documentados para fase de mejoras, almacenamiento remoto y E11 alertas generales. Se conserva la demo local, sin PostgreSQL, OAuth ni servicios externos activados. Próximo E08: trabajo/taxi.

## Avance E08 – trabajo y taxi (v0.18)

Jornadas de hasta 24 horas con inicio/fin en fechas distintas, pausas, vehículo y kilometraje acumulado opcional, sin solapamientos. Canales múltiples con viajes, bruto, descuento, comisión y bono fijo/porcentaje del bruto, meta de viajes en la jornada. Cobros PEN parciales o totales en fecha real, con comisión retenida desglosada en asiento balanceado: ingreso neto de descuento, gasto de comisión y entrada neta a cuenta. Gastos laborales registrados directamente o vinculados a gastos ordinarios/vehiculares PEN existentes de las fechas de la jornada, sin duplicar asientos. Consulta de detalle, reversión, pendientes, indicadores de tiempo, distancia, canales, combustible, resultado cobrado y previsto, rentabilidad por hora/km, filtros y CSV. Simulador de costos de operación aislado. 91 pruebas automatizadas y validación de escritorio/móvil.

Límites: registros manuales, sin importación de plataformas, bono automático entre periodos, devengo formal de cuentas por cobrar, ni asignación automática de depreciación/costos fijos. Los km observados no modifican el odómetro. El rango selecciona jornadas por fecha inicial e incluye sus cobros posteriores; el diario usa fecha efectiva de cobro. Un pago puede corresponder a una cuenta PEN, varios cobros permiten cuentas diferentes. No se activaron OAuth, PostgreSQL ni servicios de pago. Próxima etapa E09: negocios.

## Avance E09 – gestión de negocios (v0.19)

Catálogo de productos/servicios, SKU, unidad, precio, stock mínimo, edición/archivo; clientes y proveedores con roles, datos referenciales, contacto y saldos. Compras y ventas internas PEN, partidas múltiples, fecha/vencimiento, pago inicial, cuentas por cobrar/pagar y pagos/cobros posteriores parciales. Inventario perpetuo con costo promedio ponderado móvil, validación de stock y redondeo exacto; servicios sin existencias. Asientos balanceados: compras de mercadería capitalizadas, compras de servicios a gasto, ventas a ingreso y costo; cobranza/pago contra obligaciones, sin duplicar resultados. Inventario/obligaciones incluidos en patrimonio y egresos por categoría en presupuestos. Historial, consulta de asiento, reversión ordenada, indicadores y alertas de stock/vencimiento, filtros y CSV.

Límites: documentos internos sin emisión fiscal, PEN, cantidades enteras, almacén único por espacio, sin lotes, seriales, transferencias entre almacenes, devolución parcial, ajustes de existencias, impuestos desglosados ni integración con facturación externa. Registro cronológico; la reversión conserva fecha original y exige orden inverso de operaciones vigentes. El margen comercial solo incluye costos/gastos del módulo. OAuth, PostgreSQL y servicios externos siguen desactivados. Próxima etapa E10: tributación, SUNAT e integraciones simuladas.

## Avance E10 – tributación y SUNAT (v0.20)

Perfil tributario ficticio, regímenes y actividad, parámetros versionados por fecha con fuente anotada y tasa/umbral/UIT configurables (supuestos de prueba no verificados), suspensiones de cuarta categoría referenciales. Registro interno de honorario, devengo con cuenta por cobrar, cobranza parcial PEN con retención ingresada manualmente como activo tributario y reconocimiento de neto recibido sin duplicar ingreso, reversión especializada y patrimonio. Comprobantes de compras/ventas con base y tasa manual, crédito supuesto y evidencia referencial, vínculo exclusivo a documento comercial por fecha/tipo/total sin duplicar asientos; IGV documental estimado y simulador de renta de tasa única. Obligaciones por periodo/vencimiento y pagos parciales mediante constancia o vínculo a gasto previo, corrección conservada y CSV. Interfaces fail-closed separadas SIRE/RHE/comprobantes/obligaciones; no se solicitan credenciales SOL. 103 pruebas automatizadas.

Límites: sin normativa verificada vigente, cálculo legal de impuestos, presentación de declaraciones, emisión fiscal, importación SIRE, adjuntos, validación RUC/suspensión, liquidación de retenciones, desglose fiscal del asiento comercial ni vencimientos SUNAT automáticos. No activar servicios reales, OAuth, PostgreSQL o gastos. Próxima E11: calendario, alertas, reportes y documentos.

## Avance E11 – calendario, alertas, reportes y documentos (v0.21)

Agenda mensual y pendientes sin fecha, integración de vencimientos de módulos existentes, vínculos al origen, recordatorios personales completables/reabribles, preferencias por fuente y anticipación, estados de lectura que no liquidan compromisos; referencias documentales editables y archivables con vínculo opcional al diario. Reportes de ingresos/gastos reconocidos, variación de cuentas por moneda, patrimonio histórico, comparativo mensual, resultados por módulo, filtros, CSV y vista de impresión/PDF. Escenario hipotético de saldo PEN separado de los registros.

Alcance local y ficticio: no se ejecutan pagos ni recurrencias automáticamente, no se envían notificaciones externas, no se suben adjuntos ni se emiten documentos fiscales. Solo próxima recurrencia pendiente, sin inventar fecha de cobro; reportes históricos hasta 24 meses, impresión del resumen y página seleccionada. PostgreSQL, OAuth y servicios externos siguen sin activación. Próxima etapa E12: calidad transversal, seguridad, recuperación y manual.

## Avance E12 – calidad transversal y recuperación local (v0.22)

Verificador de formatos, diarios y referencias seleccionadas, respaldo global versionado, huella SHA-256, vista previa sin escritura, copia previa obligatoria y restauración con Web Locks de registro y espacios. Reversión de cambios ante fallo de escritura cuando el almacenamiento lo permite; no transacción durable ante cierre abrupto. Se excluyen credenciales, cookies y almacenamiento ajeno. Permisos de prueba restringen copia y reemplazo al propietario. Manual de usuario y revisión individual de los 135 requerimientos en requisitos.csv (operativo en demo, parcial, pendiente). Ninguna categoría implica certificación de producción; las mejoras pendientes incluyen seguridad/roles de servidor, OAuth/MFA, PostgreSQL, adjuntos y servicios oficiales, pruebas de carga real y auditoría de accesibilidad completa.

## Renovación UI/UX transversal (v0.23)
- Sistema visual coherente para los 23 módulos y las pantallas de acceso y perfil.
- Mejora de navegación, búsqueda, vínculos relacionados, espacios y tema.
- No modifica el alcance transaccional, autenticación ni persistencia durable. Ver [UIUX_V023.md](UIUX_V023.md).

## Refinamiento operativo UI/UX (v0.24)
Primera fase de profundización por módulos: Dashboard, Cuentas y Movimientos. Detalle de indicadores, diario filtrable y paginado, registro desde cuentas y revisión del asiento mediante el constructor contable existente. Ver [UIUX_V024.md](UIUX_V024.md).

## Refinamiento operativo UI/UX (v0.25)
Segunda fase por módulos: Tarjetas, Préstamos y Deudas. Filtros de cartera, resumen de vencimientos y navegación focalizada entre ficha, cronograma y operaciones. [UIUX_V025.md](UIUX_V025.md).

## Refinamiento operativo UI/UX (v0.26)

- Jornadas: filtros de historial independientes del periodo y del CSV, etiquetas de cobro y distribución del neto previsto.
- Vehículos: composición de costos operativos, atajos a documentos y mantenimiento, historial por tipo y búsqueda.
- Expedientes: clasificación por fecha/kilometraje y estado de cierre.
- Se conservan cálculos de partida doble y almacenamiento de demostración. Siguiente refinamiento: presupuestos, ahorros y patrimonio.

## Refinamiento operativo UI/UX (v0.27)

- Presupuestos: resumen accionable por estado, saldo/exceso del límite general y búsqueda.
- Ahorros: progreso separado por moneda, filtros por estado/moneda, respaldo de reservas y navegación.
- Patrimonio: composición de activos, búsqueda, estado, tipo y atajos; no se suman valoraciones a la contabilidad.
- Siguiente refinamiento: Negocios, Tributación y Documentos.

## Refinamiento operativo UI/UX (v0.28)

- Negocios: preparación de catálogo y terceros, indicadores de prioridades y filtros de inventario, terceros y compras/ventas.
- Tributación: cobros y retenciones, filtros de honorarios/comprobantes, resumen accionable de obligaciones.
- Documentos: tipos, búsqueda textual y estado de vínculo contable.
- Se conserva la demostración local, sin servicios tributarios ni contables externos. Siguiente refinamiento: calendario, alertas y reportes.

## Refinamiento operativo UI/UX (v0.29)

- Calendario: clasificación por prioridad, leyenda seleccionable, marcadores de fecha, recordatorio contextual.
- Alertas: agrupación, filtros y contadores globales, acceso al módulo y gestión de lectura.
- Reportes: escala firmada, periodos rápidos, navegación por módulo, filtros de detalle y tamaño de página.
- Siguiente refinamiento: Espacios financieros, configuración y accesibilidad transversal; mantener modo local y conexiones desactivadas.

## Refinamiento operativo UI/UX (v0.30)
- Espacios: ubicación activa, capacidad utilizada, búsqueda y filtros por tipo.
- Configuración: acceso por secciones, preferencias seleccionadas y permisos de prueba.
- Recuperación: pasos explícitos, estado local y vista previa del archivo, confirmación de reemplazo.
- Próxima etapa: revisión integral de los recorridos y corrección de incidencias; no activar servicios externos.

## Banco de escenarios QA (v0.31)
Antes de la auditoría funcional módulo por módulo: cargar fixtures deterministas mediante las reglas de dominio, sin alterar datos anteriores. Ver [inventario de escenarios](DATOS_DE_PRUEBA_V031.md). La siguiente revisión debe confrontar matriz, documentación original y controles; no se interpreta la existencia de datos como requisito satisfecho.

## Auditoría funcional v0.32 (ola 01)
Matriz de 135 IDs preservada, 29 contrastados contra criterios originales en E02/E03 y 106 pendientes de nuevas revisiones. Índice separado de 130 registros de control/precisión/pendientes; no se dan por resueltos por asociación. Ver [informe](AUDITORIA_V032.md) y [matriz](AUDITORIA_FUNCIONAL.csv).

## Auditoría funcional v0.33 (ola 02)
- Cierre mensual acumulativo por espacio (Propietario demo), verificación de imagen contable, bloqueo central de publicación y aperturas históricas, copia local. Reversión ordinaria en mes posterior y resultado histórico corregido en diario, dashboard, presupuesto, reportes y CSV.
- AMP-006 y A01 permanecen parciales: ajustes especializados posteriores y autorización durable pendientes. No se amplía aún la cantidad de requisitos contrastados; se profundiza en los 29 de E02/E03.
- Siguiente: coste histórico de moneda extranjera y comisiones, descuentos/recargos, extractos deduplicados, archivo de cuentas y, después, requisitos E04/E05.

## Auditoría funcional v0.34 (ola 03)
- RF-006: descuento y recargo monetarios por línea, suma neta y persistencia.
- RF-007: comisión independiente en PEN y categoría de gasto; principal y comisión equilibrados, efectos en reportes y reversiones.
- RF-009: plantilla de extractos CSV, deduplicación por cuenta/fecha/referencia y conflicto de importe/moneda, importación atómica, selección para conciliación y copia.
- RF-011: archivo nuevo bloqueado por saldo, movimientos futuros, reglas y metas activas; sin cambiar cuentas ya archivadas.
- RF-008 permanece parcial: valoración común en PEN no equivale a coste histórico ni diferencia cambiaria realizada. Se prioriza una política completa y compatible con asientos ya cerrados. Pago mixto con tarjetas y fondos insuficientes siguen pendientes.

## Auditoría funcional v0.35 (ola 04)
- RF-008 y AMP-010: venta USD/EUR a PEN, costo promedio por cuenta verificable, resultado realizado separado de comisión; bloquea stock insuficiente, historias incompatibles y operaciones retroactivas que alterarían un costo confirmado.
- RF-005 y AMP-008: distribución combinada entre cuentas con indicador de saldo pendiente/exceso. No se habilita mezcla con tarjetas todavía.
- Se conserva el histórico; otras salidas siguen con valoración anterior. RF-008, AMP-008/009/010 permanecen parciales. No se agrega fuente de tipo de cambio externo.

## Auditoría funcional v0.36 (ola 05)
- 14 IDs nuevos contrastados en tarjetas: RF-013–024 y AMP-012/013. 43/135 contrastados: 11 validados localmente, 28 parciales, 4 bloqueados, 92 pendientes. Controles suplementarios: 10 parciales, 120 abiertos.
- Bruto, neto y comisión retenida en disposición autorizada declarada PEN/USD/EUR; resultado no duplicado, reversión completa, registro de canal y producto con historial de condiciones, separación de facturado/no facturado/vencido.
- Reconstrucción de deuda/ciclo y reversión de tarjeta en escritura y recuperación; no certifica el emisor ni sus condiciones.
- Próximos pendientes en tarjetas: deuda inicial, estados del emisor, trazabilidad de evidencia, aplicación contractual, pago combinado cuenta/tarjeta y reversión de periodos cerrados. Continuar auditoría de préstamos y deudas según RF-025–034 y ampliaciones vinculadas.

## Auditoría funcional v0.37 (ola 06)
- Contraste de RF-025–035 y AMP-014/015: 56/135 contrastados, 15 validados localmente, 37 parciales, 4 bloqueados y 79 pendientes.
- Cronograma pactado por fechas y componentes exactos, frecuencia cada 15 días, pago explícito por componente sin duplicación del capital como gasto/ingreso, mora real con referencia única y reversión. Conservación de datos e histórico.
- Continúan pendientes garantías/garantes vinculados, recálculo de plazo/cuota/adelanto con vista previa, devengo, evidencia de pago, modificación de pactados y ajustes especializados tras cierre. Priorizar estas brechas antes del siguiente gran bloque (presupuestos y patrimonio).

## Auditoría funcional v0.38 (ola 06, continuación)
- RF-032, RF-033 y AMP-015: mejora de cobertura sin cerrar aún estos requisitos completos; 56/135 contrastados (15 validados localmente, 37 parciales, 4 bloqueados, 79 pendientes).
- Comparación común al registro de amortización; adelanto de cuotas futuras completas con calendario intacto; expediente auxiliar patrimonial y personal, protección de salida y respaldo verificable.
- Pendientes: versión explícita de cronograma pactado, reglas de recálculo real, garantías de terceros y evidencia privada, registro horario, devengo, y ajustes después de cierre. Seguir con las brechas de préstamos y el siguiente bloque de presupuesto/patrimonio.

## Auditoría funcional v0.39 (ola 06, continuación)
- RF-026/031/032/035 y AMP-015: 56/135 contrastados (15 validados localmente, 37 parciales, 4 bloqueados, 79 pendientes); controles suplementarios: 29 parciales y 101 abiertos.
- Nueva versión explícita calculada o pactada, reprogramación sin efectivo, amortización con calendario nuevo, validación previa compartida con constructor, autorización reforzada y trazabilidad local de la hora de pago. Los cambios sin desembolso no generan partidas.
- Pendientes: devengo/capitalización, conciliación con emisor, evidencia documental con hash y autorización servidor, rehabilitación de cuotas parciales/vencidas y ajuste en periodos cerrados. Continuar con presupuesto, ahorro y patrimonio sin declarar completo lo pendiente.

## Auditoría funcional v0.40 (ola 07, planificación)
- RF-068 a RF-072 contrastados: 61/135, 18 validados localmente, 39 parciales, 4 bloqueados, 74 pendientes. Controles suplementarios: 32 parciales y 98 abiertos.
- Programación informativa de aportes netos, calendario, propósito y revisión de metas, motivo de liberación/reasignación, corte histórico y motivos de ajuste presupuestario.
- Pendientes de planificación: participantes reales, aportes de varias cuentas, compra desde reserva atómica, compromisos presupuestarios y autorización de servidor. Siguiente: RF-073–077 patrimonio; después calendario y alertas.
- Se añade la fase posterior a la auditoría solicitada por el propietario: [simulación integral de perfiles y escenarios](PLAN_SIMULACION_INTEGRAL.md). No se adelanta esta fase ni se declara ejecutada.


## Auditoría funcional v0.41 (ola 07, patrimonio)
- RF-073 a RF-077 contrastados: 66/135, 20 validados localmente, 42 parciales, 4 bloqueados y 69 pendientes. Controles suplementarios: 35 parciales y 95 abiertos.
- Lote individual de inversión, venta por unidades con costo proporcional acumulado y comisión; retiro completo con comisión y referencia; valoración manual con fuente y cantidad; bloqueo de ventas parciales con garantía. Dos movimientos ficticios adicionales al generador.
- Pendientes: fracciones y múltiples lotes por instrumento, custodios, moneda original y rendimiento devengado; política prospectiva de depreciación; titularidad/restricciones legales y permisos duros de servidor. Siguiente: calendario y alertas. La simulación integral por perfiles sigue programada después de la auditoría.

## Auditoría funcional v0.42 (ola 07, calendario y alertas)
- RF-078 a RF-081: 70/135 contrastados (21 validados localmente, 45 parciales, 4 bloqueados, 65 pendientes); controles 37 parciales y 93 abiertos.
- Mes/semana/lista; registro de primera cuota exigible desde agenda con previsualización, saldo y versión revalidados, referencia y motor contractual. Umbrales diferenciados y lectura por severidad.
- Pendientes: acciones directas en tarjetas y comercio, preferencias personales reales, zona horaria configurable, historial de ocurrencias, canales externos/worker y autorización servidor. Siguiente: documentos y reportes según matriz. Simulación integral de perfiles después de la auditoría.

## Auditoría funcional v0.43 (reportes y documentos)
- RF-082–085, RF-092 (revalidación) y AMP-026–028: 77/135 contrastados, 24 validados localmente, 49 parciales, 4 bloqueados, 58 pendientes. Controles suplementarios: 54 parciales y 76 abiertos.
- Corte histórico intramensual, conciliación con dashboard, CSV con metadatos y totales, impresión de todo el detalle filtrado; carga de deuda sobre cobros identificados y vencimientos PEN por agenda; huella SHA-256 y versiones de referencia documental, no conservación de archivos privados.
- Pendientes: dimensiones/reportes de estado, snapshots de servidor, escenarios versionados, descarga privada y objetos con verificación/ACL, recuperación coordinada. Siguiente: ámbito SUNAT (RF-086–091 y requisitos vinculados), en modo local y sin credenciales ni activación de servicios. Posterior simulación integral por perfiles.
