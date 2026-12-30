# Finanzas Gliwy 3.0 — Manual de usuario de la demostración (v0.43)

## 1. Antes de comenzar
Abre https://finanzas-gliwy-3.vercel.app/ desde un navegador actualizado. La aplicación es una demostración web, con datos ficticios y almacenamiento local por navegador y origen. No ingreses datos reales, claves SOL, contraseñas, CVV o números completos de tarjetas. El acceso Google/Apple está preparado pero apagado; el dashboard no requiere sesión real. No hay sincronización entre dispositivos, ni pagos, facturación fiscal o declaraciones automáticas. Los datos se pueden perder al limpiar el navegador; descarga copias periódicas.

## 2. Navegación y espacios
En el menú lateral selecciona un módulo; en móvil usa Abrir navegación. El encabezado muestra el espacio activo. Usa Espacios financieros para elegir, crear (hasta 20) o renombrar un espacio personal, familiar, empresarial o laboral. El espacio personal trae ejemplos; los nuevos no heredan movimientos. Buscar (Ctrl K) encuentra opciones y registros; el botón del tema cambia claro/oscuro. El icono de campana abre Alertas. En Configuración puedes cambiar el rol de prueba: propietario, administrador, operador o consulta. Es una simulación de permisos, no una barrera de seguridad real.

## 3. Dashboard, cuentas, categorías y diario
- Dashboard: cambia el periodo para consultar ingresos, gastos, resultado, saldos por moneda, categorías y movimientos. No sumes saldos de distintas monedas sin valoración.
- Cuentas: crea cuentas PEN/USD/EUR, nombre/tipo y apertura patrimonial. La apertura no es ingreso; no se modifica una apertura registrada. Renombra o archiva una cuenta sin borrar su historial.
- Categorías: alta de categorías/subcategorías, tipo de ingreso/gasto/ambos, edición y archivo.
- Movimientos: registra ingreso, gasto o transferencia con fecha, cuenta, concepto, categoría e importe. Selecciona la cuenta correcta y tipo de cambio manual para moneda extranjera. Ingresos/gastos permiten distribuir en hasta cinco cuentas; las transferencias requieren origen y destino diferentes. El detalle de productos/servicios es opcional en PEN. Antes de guardar verifica importes y moneda.
- Abre un movimiento para ver debe/haber, importes nativos y valoración PEN. Revierte un original local mediante asiento compensatorio, no editando el original. Para tarjetas, préstamos, patrimonio, negocios y honorarios usa el módulo de origen. Los datos semilla no se revierten. Filtra y exporta CSV con el permiso de prueba correspondiente.
- Recurrentes: programa ingresos/gastos semanales o mensuales; confirma solo el próximo vencimiento hasta hoy; pausar no modifica los movimientos anteriores.
- Conciliación: selecciona cuenta y extracto, fecha, importe, referencia y movimientos compatibles; permite asignaciones parciales o múltiples. Desconciliar conserva historial. No registra dinero adicional.

## 4. Tarjetas
Crea una tarjeta indicando emisor, últimos cuatro dígitos, moneda, línea, fechas de corte y vencimiento. Administra tarjetas adicionales, condiciones y puntos manuales. Registra consumo directo o cuotas sin interés, comisiones u otros cargos, devolución vinculada o disposición de efectivo ya realizada. Consulta deuda, cupo y estados proyectados. Paga desde una cuenta, con conversión explícita si corresponde. Corrige la última operación vigente mediante reversión especializada. Consulta simuladores de financiación/TCEA estimada/pago mínimo sin contabilizar sus resultados. Las fechas y estados son proyecciones, no extractos bancarios.

## 5. Préstamos y deudas
Usa Préstamos cuando otorgas dinero y Deudas cuando recibes. Registra contraparte, importe, cuenta, moneda, tasa, método, frecuencia, cuotas, comisiones y seguros pactados. El desembolso modifica el diario pero no se trata íntegramente como ingreso/gasto. Consulta capital, cronograma, mora e historial; registra pagos/cobros parciales, mora efectivamente pagada/cobrada, amortización anticipada y refinanciación. Revierte desde el contrato y descarga constancia local. No es comprobante oficial ni contrato jurídico.

## 6. Presupuesto y ahorros
Crea límites mensuales/anuales generales o por categoría; revisa consumo, alertas y ajustes históricos. Crea metas de ahorro o fondos de emergencia, cuenta de respaldo, monto y fecha. Reserva aportes, libera o reasigna sin registrar un gasto nuevo. Las reservas no son transferencias externas ni saldos adicionales. No excedas la disponibilidad de respaldo.

## 7. Patrimonio
Registra un activo adquirido o existente (vehículo, inmueble, inversión, criptoactivo u otro), costo, cuenta si corresponde, vida útil y restricciones. Consulta composición y patrimonio histórico; registra valoración de mercado manual separada, depreciación lineal, rendimiento cobrado, venta o baja total. Revierte la última operación permitida. Simula escenarios sin asiento. No incluye cotizaciones, ventas parciales, lotes o tratamiento fiscal integral.

## 8. Vehículos
Crea ficha con identificación ficticia, combustible, fecha y odómetro inicial; vincula activo/préstamo si aplica. Registra lectura, sustitución de odómetro, abastecimiento (incluso varios combustibles y cuentas PEN), mantenimiento preventivo/correctivo/predictivo y otros gastos. Revisa costo por km y rendimiento lleno a lleno monocom­bustible. Registra SOAT, inspecciones y vencimientos, neumáticos, montaje/desmontaje/rotación, inspecciones, expedientes de seguro, multa, siniestro, plan, manual, mejora y alquiler. Enlaza registros de gasto existentes cuando proceda para evitar duplicarlos. Las coberturas y expedientes son informativos, sin liquidación automática.

## 9. Trabajo y taxi
Crea jornada indicando actividad, vehículo opcional, inicio/fin, pausas, kilometraje, canales y viajes. Registra bruto, comisión, descuentos y bonos por canal; liquida cobros parciales o completos, guarda gastos o vincula uno existente. Revisa rentabilidad, indicadores y CSV. El simulador de jornada no genera movimientos reales. No se conecta a aplicaciones de transporte.

## 10. Negocios
Crea productos/servicios y clientes/proveedores. Registra compra o venta interna PEN con cantidades enteras, precio, referencia, tercero, pago inicial o crédito y vencimiento. Revisa stock, costo promedio, márgenes, cuentas pendientes y reposición. Registra cobro/pago parcial sin duplicar ingreso/gasto ya reconocido. Revierte documentos en orden inverso de operaciones vigentes; exporta CSV. No emite comprobantes fiscales; un único almacén por espacio, sin lotes o seriales.

## 11. Tributación
En Perfil y parámetros registra un contribuyente ficticio, régimen y supuestos de cálculo versionados. En Honorarios registra referencia, cliente, concepto, bruto, vencimiento y condición de retención; el cobro bruto, retención y neto se distinguen. Consulta suspensiones y obligaciones manuales; vincula comprobantes y pagos cuando sean compatibles. Revisa resumen, IGV documental y simulador. No uses resultados como determinación tributaria: los parámetros no han sido validados contra normativa vigente. Conexiones oficiales permanece apagado; no se almacena SOL ni se emiten, importan o presentan declaraciones.

## 12. Calendario, alertas, reportes y documentos
- Calendario: navega meses, selecciona día, filtra origen/búsqueda, consulta pendientes sin fecha y abre el origen del vencimiento. Crea, completa o reabre recordatorios manuales. No liquida pagos.
- Alertas: ajusta anticipación (1–365 días), fuentes y Solo sin leer; marca leída/no leída. No envía correos, SMS ni notificaciones externas.
- Reportes: selecciona hasta 24 meses (desde noviembre de 2026), módulo y término para el detalle. Compara ingresos/gastos reconocidos, categorías, resultado y efectivo por moneda; el patrimonio/saldo global es independiente del filtro de módulo. CSV resumen, página o total filtrado. Imprimir/guardar PDF incluye resumen y página visible. Simula saldo futuro PEN con entradas/salidas supuestas sin registrar operaciones.
- Documentos: guarda nombre, fecha, tipo, referencia textual, observación y asiento opcional. Edita/archiva. No se suben archivos.

## 13. Configuración, copias y recuperación
Solo con rol de prueba Propietario:
1. Abre Configuración → Integridad y recuperación local. Pulsa Verificar integridad; examina los espacios, asientos y registros auxiliares. Es una revisión estructural, no una auditoría legal.
2. Descarga copia global JSON; guárdala fuera de la carpeta de descargas habitual, idealmente en almacenamiento protegido. Contiene datos locales sin cifrar; no la compartas públicamente. Incluye todos los espacios y módulos, no sesiones ni cookies.
3. Para restaurar, conserva primero una copia del estado actual. Selecciona el JSON de destino (hasta 12 MiB). Comprueba fecha, espacios, registros y huella SHA-256. Una huella correcta detecta daño accidental, no prueba autenticidad.
4. Escribe RESTAURAR y pulsa Restaurar todos los espacios. Se reemplaza el conjunto de datos local, no se fusiona. Si hubo cambios desde la copia previa, vuelve a descargarla. Si una escritura falla se intenta recuperar el estado previo; ante cierre abrupto o fallo de almacenamiento no hay garantía transaccional.
5. Si el estado actual está dañado, descarga la copia de rescate antes de sustituirlo con una copia válida. Una copia dañada no es restaurable directamente.
6. No borres el almacenamiento ni cierres el navegador durante la restauración. Si cambias de dispositivo, usa una copia descargada y el mismo sitio; no hay sincronización automática. Mantén datos ficticios.

## 14. Diagnóstico y soporte
Si aparece un error de guardado, revisa campos, permisos de prueba y espacio activo. Si el navegador no tiene Web Locks, actualízalo. Si el registro está inconsistente, no lo sobreescribas: verifica y conserva copia de rescate. Si el sitio está en proceso de despliegue, recarga al terminar. Consulta Plan de desarrollo y la matriz de requerimientos para ver qué funciones son parciales o pendientes. No confundas una demo operativa con un sistema apto para producción.

## Navegación renovada (v0.23)
- Usa el selector Espacio activo para cambiar directamente de espacio. El icono de configuración junto al selector abre la administración de espacios.
- Cada módulo tiene enlaces a las siguientes tareas relacionadas; el dashboard incluye accesos rápidos a cuentas, movimientos, calendario y reportes.
- La URL conserva el módulo seleccionado y los botones Atrás/Adelante del navegador permiten regresar a las vistas anteriores. La URL no comparte los datos financieros.
- Busca sin necesidad de escribir tildes y con varias palabras. El buscador distingue módulos y registros del periodo activo.
- El tema claro u oscuro se recuerda en este navegador, independientemente de las copias de datos financieros.

## Operaciones del núcleo (v0.24)
- En el dashboard, pulsa **Ver detalle** en Ingresos, Gastos o Resultado directo para consultar los movimientos que contribuyen al indicador. Las vistas consideran los mismos registros operativos que el resumen y no incluyen originales revertidos. Algunas operaciones especializadas generan efectos en ambos indicadores.
- En Movimientos, usa las vistas de aportes, los filtros de texto, tipo y cuenta, y **Limpiar filtros**. El diario se presenta en páginas de 25 filas; el CSV incluye todos los registros de la selección, no solo la página visible. El importe de la operación no necesariamente coincide con su efecto en ingresos o gastos.
- En Cuentas, el botón + de cada cuenta activa abre el registro con esa cuenta preseleccionada. Para transferir, el destino no puede coincidir con el origen.
- En Registrar movimiento, **Revisar operación** valida los datos y muestra el equivalente PEN y las partidas debe/haber sin guardar. Si cambias los datos, la revisión se elimina; debes revisarlos de nuevo si deseas comprobarlos. Guardar vuelve a validar con las reglas del diario. La revisión no es una operación registrada.

## Tarjetas, préstamos y deudas (v0.25)
- Busca tarjetas por nombre, emisor o los últimos cuatro dígitos ficticios; filtra por moneda y muestra archivadas cuando corresponda. En préstamos y deudas, busca por nombre o contraparte y filtra por moneda y situación contractual (pendiente, con cuotas vencidas, liquidado).
- Selecciona una tarjeta o contrato para ir a su ficha. Los accesos Ver vencimientos / Ver cronograma, Ver historial e Ir al simulador llevan a las secciones de consulta correspondientes.
- En los estados de cuenta de tarjetas y cronogramas de préstamos/deudas, distingue saldo vencido, importe que vence hoy y próxima fecha futura. Pulsa el indicador o un filtro para consultar únicamente los vencimientos de ese estado. La próxima fecha suma solo los importes pendientes de esa fecha, no todas las cuotas futuras.
- Los totales de la cartera permanecen independientes de los filtros de búsqueda. Los importes se mantienen por moneda. Los registros, reversión y condiciones de pago/cobro conservan las reglas ya existentes y no efectúan operaciones con bancos reales.

## Trabajo, taxi y vehículos (v0.26)

- Selecciona un periodo y, si procede, un vehículo para consultar tus resultados. En **Jornadas y cobros**, busca por actividad, canal, vehículo o fecha; filtra sin cobros, cobro parcial o sin saldo pendiente. El CSV y los indicadores corresponden al periodo completo, no a la búsqueda del historial.
- La distribución del neto previsto distingue el cobrado del pendiente. El resultado cobrado descuenta los gastos operativos registrados; el simulador no crea asientos.
- En Vehículos selecciona una ficha. Usa los atajos a costos, documentos, mantenimientos, historial y gestión avanzada. La composición del gasto del mes separa combustible, mantenimiento y otros gastos.
- El historial de gastos permite buscar conceptos y establecimientos y filtrar por tipo; el total mensual no cambia. Los mantenimientos próximos consideran todos los registros vigentes del vehículo, no solo el mes mostrado. Se marca atención cuando se alcanza la fecha o el kilometraje definido.
- En Gestión avanzada > Expedientes, busca por título, entidad o referencia y distingue los abiertos sin alerta, los que requieren atención y los cerrados. Los importes referenciales siguen sin generar asientos.

## Presupuestos, ahorros y patrimonio (v0.27)

- En Presupuestos selecciona mensual o anual y el periodo. El límite general muestra el porcentaje consumido y el disponible/exceso. Selecciona uno de los cuatro estados para filtrar los límites activos o usa el buscador y el selector de estado para consultar los archivados. Un límite de categoría puede incluir subcategorías, pero no se suma al límite general.
- En Ahorros, cada moneda tiene su propio resumen de reservas y objetivos activos. Busca por nombre o cuenta y filtra por estado y moneda. Una meta con fecha de hoy tiene su propio estado; una meta alcanzada prevalece sobre el vencimiento. El atajo permite revisar el respaldo y distinguir liquidez libre de falta de respaldo.
- En Patrimonio, consulta la distribución contable de activos (PEN histórico) y filtra bienes por nombre, estado y tipo. Los totales patrimoniales no dependen de los filtros. Si un componente contable es negativo, se muestran los importes y no una distribución porcentual engañosa. Las valoraciones manuales y el simulador siguen siendo informativos.

## Negocios, tributación y documentos (v0.28)

- En Negocios, registra artículos activos y terceros para habilitar compras y ventas. El resumen señala obligaciones vencidas, las que vencen hoy y artículos en su mínimo o por debajo; selecciona una tarjeta para abrir su listado filtrado. Los saldos e inventarios son actuales y el resultado corresponde al periodo.
- En catálogo, busca por SKU o nombre y filtra productos disponibles, reposición, servicios o archivados. En terceros filtra clientes/proveedores activos o archivados. En Compras y ventas, busca referencias, conceptos o terceros y filtra por estado de vencimiento y tipo de operación; las operaciones revertidas se conservan.
- En Tributación, consulta la distribución mensual de honorarios percibidos (neto y retenciones registradas), filtra honorarios por vencimiento/cobro/reversión, comprobantes por tipo y vínculo y obligaciones por estado y búsqueda. Los importes del resumen no se modifican al buscar. Los parámetros y comprobantes siguen siendo de prueba, sin conexión a SUNAT.
- En Documentos, las referencias son textuales: no se almacenan archivos. Busca nombre, referencia o asiento y filtra por tipo, vínculo y archivo. El estado del vínculo identifica asientos revertidos o no disponibles. Selecciona Ver asiento para consultar una operación existente.

## Calendario, alertas y reportes (v0.29)

- Calendario: el resumen mensual clasifica eventos por prioridad. Selecciona una prioridad, un módulo o busca un concepto. Los puntos en el calendario reflejan la mayor prioridad de los eventos visibles del día. Selecciona un día, ve sus eventos o crea un recordatorio para esa fecha. Puedes ver pendientes sin fecha, completar/reabrir recordatorios y exportar la selección.
- Alertas: los accesos rápidos filtran sin leer, vencido, límite alcanzado o atención. Combina origen, prioridad, texto y lectura. Los avisos se agrupan por prioridad y los contadores corresponden a todas las alertas habilitadas. Marcar leída no paga, cobra ni resuelve una obligación.
- Reportes: usa periodos rápidos (desde noviembre de 2026), el selector de módulo o los enlaces de navegación. El comparativo usa una línea de cero común: muestra importes positivos y negativos con la misma escala. El resultado es contable, no necesariamente movimiento de efectivo.
- Selecciona un módulo en la tabla de resultados para consultar sus operaciones. En el detalle busca concepto/categoría/cuenta/módulo, filtra estado (registrada, revertida o reversión) y elige 10, 20 o 50 registros por página. Los filtros de detalle afectan el CSV de página y el CSV total filtrado, pero no el CSV resumen ni los totales del periodo. Guardar PDF utiliza la impresión del navegador.

### Espacios y configuración (v0.30)
- En Espacios, comprueba el activo y el límite de 20; busca por nombre o tipo y limpia los filtros. Pulsa Cambiar espacio antes de registrar operaciones de otro contexto.
- Configuración ofrece accesos a preferencias, proveedores, roles y recuperación. El tema seleccionado se conserva en el navegador; los roles son pruebas, no autenticación.
- Para recuperar datos, genera una copia global actual y consérvala; selecciona el JSON a restaurar y verifica la vista previa. Escribe RESTAURAR y confirma el reemplazo global. Si los datos locales cambiaron tras generar la copia, descarga otra. Quitar archivo no modifica registros.

### Banco de escenarios de prueba (v0.31)
En Dashboard o Espacios, pulsa **Cargar escenarios de prueba** como Propietario. Se crean tres espacios ficticios (integral, familiar y comercial) sin tocar tus espacios previos. El sistema abre el integral y puedes seleccionar los demás desde el menú. Explora noviembre y diciembre de 2026, vencimientos 2027 y comprueba Configuración → Copias y recuperación. No vuelvas a cargar si ya existen; no se sobrescriben.

### Diario y recurrentes (v0.32)
- En Movimientos, abre Categorías y marca una o varias; al elegir una categoría principal se incluyen sus subcategorías. Las archivadas permanecen disponibles como filtro histórico. El CSV respeta la selección junto con los demás filtros.
- Al crear una regla recurrente, puedes indicar el último vencimiento (incluido). Usa Omitir y confirma la fecha si excepcionalmente no hubo pago/cobro: no se crea ningún asiento y queda el historial. Confirmar registra la fecha mostrada, sin duplicar confirmaciones idénticas.

### Cierre contable (v0.33)
En Movimientos, selecciona un mes terminado. Como Propietario de prueba, revisa el diario y descarga una copia antes de cerrar. Indica el motivo, confirma la casilla y pulsa Cerrar hasta la fecha indicada. El bloqueo es acumulativo desde el inicio del historial y por espacio; no se puede reabrir mes por mes. Los demás roles consultan el estado. Los asientos nuevos de cualquier módulo y las aperturas de cuentas no pueden tener fecha cerrada. Para corregir un movimiento general cerrado, abre su detalle, selecciona Revertir movimiento y elige una fecha abierta; el original conserva su fecha, y la compensación se refleja en el mes de reversión, incluyendo reportes y presupuesto. Las reversiones especializadas de tarjetas, préstamos, activos, trabajo, vehículos, negocios y honorarios cerrados están bloqueadas hasta desarrollar sus ajustes propios. El cierre se guarda y verifica con las copias locales. Restaurar una copia anterior reemplaza todo el estado, incluso los cierres. No es un cierre legal, una autorización real ni un registro inviolable.

### Movimientos, extractos y archivo (v0.34)
- En Movimientos → Registrar movimiento → Transferir, activa Registrar comisión separada (PEN). Introduce el principal sin comisión, la cuenta PEN pagadora (no el destino), categoría de gasto y comisión. La comisión afecta el gasto y el saldo pagador; el principal sigue siendo transferencia. No es un cálculo de la diferencia cambiaria.
- En Ingreso/Gasto → Desglosar productos y servicios, introduce cantidad, precio unitario, descuento y recargo fijos en PEN (opcionales por línea). El total neto debe coincidir con el movimiento; el detalle sigue sin generar inventario ni impuestos.
- En Conciliación, selecciona la cuenta, carga o pega un archivo CSV delimitado por punto y coma con encabezado `fecha;referencia;moneda;importe` y fechas ISO. Abonos positivos, cargos negativos; referencias sin punto y coma ni saltos de línea, moneda exacta de la cuenta. Ejemplo: `2026-12-22;OP-001;PEN;-50.00`. Revisa y guarda el lote (hasta 500 líneas por espacio). Los duplicados exactos se omiten; un conflicto de importe o moneda rechaza todo el lote. Usa la línea para rellenar la conciliación y asigna movimientos. No genera asientos; una conciliación parcial puede desconciliarse antes de volver a asignar. Las líneas importadas no se editan en esta versión.
- En Cuentas → Editar, solo se admite un nuevo archivo si no hay saldo actual/futuro, movimientos futuros, reglas activas pendientes o metas activas. Es posible reactivar una cuenta; las cuentas archivadas en versiones anteriores conservan sus datos.

### Venta de divisa y reparto (v0.35)
En Movimientos, pulsa Registrar movimiento → Transferir. Elige una cuenta USD/EUR como origen y una PEN como destino; indica las unidades realmente debitadas y los soles recibidos sin comisión. Si corresponde, registra la comisión en su apartado. Revisa la operación: verás el costo promedio histórico, ganancia o pérdida y las partidas en PEN. El sistema solo acepta una venta si el saldo nativo y la secuencia de costos son verificables. Una salida histórica incompatible bloquea la venta; no alteres los asientos anteriores para forzarla. El detalle y CSV muestran el costo y resultado, y la reversión conserva el historial.
Al repartir un ingreso o gasto entre dos a cinco cuentas, completa el total PEN, importes originales y cambios. El indicador muestra el importe pendiente o excedente; solo se guarda si el reparto coincide exactamente. Tarjetas combinadas no disponibles aún.

### Tarjetas: producto, canal, disposición y estados (v0.36)
- En Tarjetas → Nueva tarjeta o Editar tarjeta, registra el producto ficticio, emisor, alias y últimos cuatro dígitos. No ingreses un número completo ni CVV. El historial de condiciones muestra la vigencia registrada de producto, línea, TEA/TCEA, puntos y beneficios; no cambia compras anteriores.
- En Registrar consumo / cargo → Compra, elige canal POS/presencial, Internet u otro (opcional), instrumento titular/adicional y cuotas. La línea es compartida; el pago reduce el pasivo, no registra un gasto nuevo.
- En Registrar disposición, usa únicamente una operación simulada o ya realizada y autorizada. Indica la deuda bruta incluyendo la comisión retenida, la comisión y su categoría, y la cuenta de destino de la misma moneda. El formulario muestra el neto recibido. Por ejemplo, deuda 1000 y comisión 30 dejan neto 970; los otros cargos del emisor se registran aparte. No se realiza una disposición bancaria desde el sistema.
- El detalle separa facturado pendiente, por facturar y vencido (el vencido forma parte de facturado). Los cortes y pagos son proyecciones locales, no saldos conciliados del emisor. Las copias locales validan referencias y secuencia histórica; solo se revierte la última operación vigente en un período abierto. El simulador de financiación sigue sin registrar asientos.

### Préstamos y deudas: cronograma pactado, pagos y mora (v0.37)
- En Nueva deuda o Nuevo préstamo, elige **Cada 15 días** para vencimientos separados literalmente quince días, o **Cronograma pactado** para indicar las fechas e importes del acuerdo. Completa capital, interés, comisión y seguro de cada cuota. La suma del capital debe coincidir exactamente con el desembolso y el primer vencimiento debe ser posterior a la fecha de operación. El plan pactado no admite recálculo automático; el plan regular conserva su método de capital uniforme y tasa indicada.
- Al registrar un pago o cobro, puedes mantener el orden automático por cuota o activar **Aplicar por componente según el pago real**. Introduce el total y los importes efectivamente destinados a capital, interés, comisión y seguro. La distribución debe coincidir con el total y cada saldo pendiente. Un pago exclusivo de interés deja intacto el capital. El cronograma muestra importes originales y remanentes; la constancia local identifica el tipo de aplicación.
- En Registrar mora, indica el monto confirmado que ya se pagó/cobró y una referencia única del cargo. Solo se habilita cuando hay atraso; la referencia no se puede reutilizar aunque se revierta el asiento. No se infiere la mora sin documento contractual. No se publica ningún cobro hipotético.
- Los planes pactados no admiten amortización o refinanciación con recálculo automático hasta desarrollar una nueva versión explícita. Simular refinanciación permite probar un plan regular alternativo sin guardar ni cambiar el contrato. La moneda, los datos iniciales y los asientos de periodos cerrados conservan las reglas anteriores.

### Préstamos y deudas: amortización, adelanto y garantías (v0.38)
- Amortizar capital: introduce el abono real, fecha y cuenta; compara mantener el número de cuotas o reducir el plazo. Revisa primera cuota, fecha final e importe total con el abono antes de confirmar. El modelo divide capital en partes iguales y reinicia vencimientos; solo admite cuotas futuras completas de cronogramas calculados.
- Adelantar cuotas: indica cuántas cuotas completas futuras deseas pagar/cobrar. Se muestran importe y componentes pactados; no se modifican fechas ni costos de las cuotas restantes. No confundir con amortizar exclusivamente capital.
- Garantías vinculadas: en la ficha del contrato registra un alias ficticio de aval, o en Deudas un bien patrimonial existente. Incluye referencia de respaldo. El registro no añade activos ni contabiliza ingresos/gastos. Si el bien está gravado, no se puede vender ni dar de baja hasta registrar liberación documentada, incluso si la deuda se liquidó. La liberación no borra historial ni certifica efectos jurídicos.

### Nueva versión de préstamos y deudas (v0.39)
- En Reprogramar / modificar pacto, selecciona refinanciación (importe adicional 0 si no hubo desembolso) o amortización de capital con nuevo cronograma. Indica fecha, referencia ficticia única, cuenta de referencia, nuevas condiciones calculadas o cuotas pactadas con fechas e importes exactos. Para liquidación total mediante amortización elige 0 cuotas.
- Pulsa Revisar nueva versión: confronta capital anterior y nuevo, saldo contractual y futuros vencimientos. La vista previa no guarda. Confirma el acuerdo real documentado y registra. El capital debe coincidir exactamente; los vencimientos nuevos son posteriores a la fecha de revisión. Se rechaza si hay cuotas vencidas/exigibles o parcialmente pagadas. Solo dueño/administrador puede modificar y revertir.
- La reprogramación sin desembolso es un registro contractual que no contiene partidas ni modifica caja; las revisiones con capital real generan las partidas correspondientes. Revierte únicamente la última operación/vigente desde Historial.
- Para el pago/cobro indica hora efectiva si la conoces (Lima); la hora no puede ser posterior al momento local de registro. El sistema conserva fecha contable, referencia, instante UTC de registro y hora declarada en la constancia TXT. No ingreses datos ni documentos reales; esto no es un sello de tiempo certificado.

### Presupuestos y metas — v0.40
- En Presupuesto, selecciona periodo mensual/anual y fecha de corte. En corte anterior a hoy solo hay consulta; Volver a hoy habilita edición según permisos. El historial muestra límite, motivo y disponibilidad calculada con el mismo gasto al corte. Los cambios son informativos; no crean asientos. La reversión se incluye según su fecha contable, no borra un gasto del corte previo.
- En Ahorros y metas, registra propósito opcional, reserva inicial y programación semanal/mensual. La vista muestra previsto hasta hoy, cubierto con reserva neta, pendiente y primer aporte no cubierto. Anticipos y reserva inicial cuentan hacia las primeras cuotas informativas; liberaciones reducen la cobertura. El plan vigente se recalcula desde la creación bajo la nueva configuración; no se crean aportes automáticos.
- Para modificar una meta, editar un presupuesto, liberar o reasignar reservas, indica el motivo. Guarda los cambios de objetivo (antes/después) y movimientos en el historial; no cambia saldo real. Solo se reasigna entre metas de la misma cuenta y espacio. No hay autorización multiusuario real todavía.

### Patrimonio e inversiones — v0.41
- Nuevo activo: selecciona Inversión o Criptoactivo, indica costo total PEN, unidades enteras y referencia de adquisición. Cada alta representa un lote independiente, no una cuenta de custodia.
- Vender: precio bruto total, unidades (si es lote), comisión retenida y motivo/referencia. Las unidades restantes conservan costo proporcional por acumulación en centavos; la última venta recupera todo el saldo. El importe recibido es bruto menos comisión. No se confunde venta bruta con ganancia.
- Valorar: indica fuente manual y valor total de las unidades vigentes en esa fecha. No genera asiento. Si cambia la cantidad, la valoración anterior deja de aplicarse al saldo; el sistema utiliza el valor libro hasta obtener otra valoración.
- Revertir desde Patrimonio conserva el asiento previo e invierte los efectos. Las garantías activas deben liberarse desde Deudas antes de cualquier venta, incluso parcial. El texto libre de restricción solo informa. La baja sin venta de un lote no está habilitada.

### Calendario y alertas — v0.42
- En Calendario alterna Mes, Semana y Lista. La semana empieza el lunes e incluye días de meses contiguos. Selecciona un día para filtrar; los eventos sin fecha se muestran aparte.
- Desde la primera cuota exigible de un préstamo o deuda, pulsa Registrar pago/cobro. Ingresa el importe real (máximo saldo de esa cuota), cuenta en moneda contractual y referencia. Revisa distribución por componentes y confirma que la operación ya ocurrió. No envía dinero. Si cambió la cuota, vuelve a abrir el formulario. Para cuotas futuras, otras fechas, tarjetas o documentos comerciales, usa el módulo de origen.
- En Alertas > Preferencias elige anticipación general, habilita módulos, umbral por km y excepciones de anticipación por fuente; un campo vacío hereda el general. Marcar leída no afecta el saldo. Una nueva severidad genera una lectura pendiente; las marcas guardadas con el formato anterior no se reutilizan.

### Reportes y referencias documentales — v0.43
- En Reportes elige rango mensual y **Corte del último mes**. Resultados, saldos y patrimonio excluyen operaciones posteriores al corte. El dashboard utiliza cierre del mes o fecha de hoy, y el mismo cálculo de resultados.
- El resumen y la lista filtrada se distinguen. CSV resumen contiene totales contables; CSV página y total filtrado contienen metadatos, IDs y totales de la selección exportada. Imprimir/guardar PDF incluye resumen y todo el detalle filtrado, no solo la página visible.
- Carga de deuda: pagos de préstamos recibidos y tarjetas / cobros operativos identificados en caja, equivalentes PEN históricos. N/D con denominador no positivo o servicio neto negativo. Agenda a 30 días: separa cobros/pagos previstos y vencidos en PEN; no suma metas ni otros importes informativos, no crea movimientos.
- En Documentos puedes registrar un PDF, PNG o JPEG local de hasta 5 MiB **solo para calcular la huella**. No se sube ni almacena el contenido. Conserva tú el archivo original. Al editar, indica motivo; el sistema conserva las referencias, huellas, vínculos y fechas anteriores, hasta 30 revisiones. Una coincidencia de huellas verifica igualdad de bytes, no autenticidad ni ausencia de malware.
