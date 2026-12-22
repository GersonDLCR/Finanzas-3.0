# Evidencia E00–E01
22/12/2026. Next.js 16.5.3, React 19.3.1, Node 24.24.0.

- Matriz: 135 filas, 135 identificadores únicos, todas pendientes.
- Instalación: npm ci correcto; advertencias de compatibilidad peer de ESLint 10 heredadas.
- npm run lint: PASS.
- npm run build: PASS, TypeScript y generación estática.
- Prueba manual automatizada con Chromium/Playwright local: PASS, dashboard escritorio, navegación y ancho 390/320 px, periodo noviembre (ingresos S/ 1280), búsqueda por taxi, filtro ingresos, descarga CSV filtrada, sección cuentas, modo oscuro, 11 grupos de hoja de ruta. Sin errores JS observados.
- Revisión visual de escritorio y móvil; corrección de iconos y navegación móvil.

E01 no implementa escritura, identidad real, persistencia, partida doble, SUNAT ni múltiples usuarios. Se trata de un prototipo interactivo con datos ficticios. No se declara superada ninguna prueba financiera de producción. Las dependencias de la plantilla se conservan.
