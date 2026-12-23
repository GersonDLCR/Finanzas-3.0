# Renovación transversal v0.23 — Finanzas Gliwy

## Criterio de diseño
La versión de referencia fue examinada en modo demo, sin iniciar sesión real. Se tomó como inspiración su organización de métricas y acceso a tareas; Gliwy conserva una identidad propia de verde profundo y superficies claras, con alternativa oscura. No se copiaron los datos ni sus cálculos.

## Implementación
- Navegación lateral contrastada, tipografía de sistema, controles consistentes, jerarquía, márgenes y espacios entre tarjetas, tablas, formularios y diálogos; ajustes para móvil y movimiento reducido.
- Acceso de demostración visible antes de las opciones OAuth, sin activar proveedores. Se mantiene la separación del perfil autenticado.
- 23 módulos con guía contextual y vínculos funcionales a tareas relacionadas. Selector de espacio activo y administración integrada en el menú.
- URL con fragmentos válidos para los módulos, historial del navegador, recarga del módulo, foco de contenido al navegar, cierre del menú móvil con Escape.
- Búsqueda por palabras sin distinción de tildes y mayúsculas, separación de módulos y movimientos del periodo. Filtro de movimientos equivalente.
- Preferencia de tema en clave separada del almacenamiento financiero y de la copia global; no se incorpora a las copias ni se activa almacenamiento externo.

## Límites
Esta etapa mejora la experiencia transversal, no certifica que todas las funciones de la matriz estén terminadas ni sustituye la validación con usuarios. No habilita OAuth, SUNAT, PostgreSQL, sincronización, datos reales o MySQL. Conserva las reglas de diario, divisas, cálculo y reversión.

## Verificación
- Suite de 118 pruebas: 118 aprobadas (115 financieras y 3 relativas a navegación/búsqueda/guías); ESLint y TypeScript aprobados.
- Playwright/Chromium: 23 pantallas recorridas en 1440, 390 y 320 px (69 combinaciones) sin desbordamiento de página. Historial, recarga, búsqueda con tildes omitidas, vínculos contextuales, cambio y persistencia de tema, cambio de espacio, Escape y acceso demo verificados. No se observó error JavaScript.
- Regresión de E12: registro, recordatorio, alta de espacio, verificación de datos, copia, rechazo de estado cambiado, restauración exacta, archivo alterado rechazado, rol consulta restringido y OAuth apagado. 
- La revisión de 69 combinaciones verifica carga y ancho de las pantallas, no es una auditoría WCAG completa ni prueba cada formulario en cada tamaño.
