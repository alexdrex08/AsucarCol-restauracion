# Asuras Beta 3.1 — Azoe v0.3
- Rama beta-3.1 basada en Sprint 5. No se fusiona main.
- Navbar: contexto de apilamiento explícito, dropdown por encima de las superficies con blur y debajo de modales Bootstrap.
- Analítica: pestañas Resumen, Objetivos, Comparativa, Por día y Asesores. Acumulados expandibles. Se mantienen los indicadores, fórmulas y formularios existentes.
- Azoe identifica al usuario mediante MyUserDetails del servidor; las consultas personales se filtran por usuarioRegistra.id. No recibe identidad del navegador.
- SPV completo o cuatro cifras finales. Coincidencias ambiguas se desambiguan. Consulta del usuario que registró el SPV.
- Conteo por fecha de creación, usuario y estado actual (no estado histórico a una fecha). Semanas domingo-sábado; meses/años calendario, a diferencia del calendario comercial de marcaciones. Sin periodo explícito, todo el histórico. Consultas de eventos históricos masivos no soportadas.
- Recuento con opción Ver lista y páginas de ocho registros ordenados por creación descendente e ID. Lista: SPV, fecha de creación y nombre del cliente; no documento, teléfono ni correo. Filtro conservado en sesión, consulta actualizada en cada página.
- Respuestas informales a saludo, agradecimiento, identidad y preguntas sobre IA; no se presenta como un modelo de IA.
- No hay cambios de esquema ni dependencias. Se conserva alcance de permisos heredado de restauraciones. Pendiente ejecutar Maven y verificar visualmente navegadores y contraste.
- app.version=3.1-beta, novedades actualizadas; version_sistema persistida no se modifica automáticamente.

- Pruebas nuevas en AzoeServiceTest: identidad, consulta personal y seguimiento, paginación, estado actual, calendario, sufijo ambiguo, autor y respuestas informales. Ejecutar mvn "-Dtest=AzoeServiceTest,MarcacionAsistenteTest,MarcacionCalculosTest,MarcacionAnaliticaTest,MarcacionReporteTest" test.
