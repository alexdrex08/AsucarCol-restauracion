# AsurasCol 4 — Aurora Next Generation (nombre de trabajo)
Estado: Sprint 6.0 P1/P2, planificación en validación. Base 3.3.0 / Azoe 1.0 aprobada 34/34 en 5fb3bce; usuario informa instalación laboral funcional. No certificar producción ni modificarla desde esta rama.
## Visión aprobada
Azoe 2 será integral con el contenido de la aplicación; navegación, widgets y Asuras Home Workspace son ejes prioritarios. Azoe debe colaborar con todos los módulos habilitados y permitidos, no tener acceso indiscriminado ni sustituir las reglas de negocio.
## Ramas
stable/3.3 apunta a 5fb3bce; beta-4/sprint-6.0-foundation comienza en esa misma base. main y beta-3.3/sprint-5.3-rc4 intactas. Hotfix 3.3.x separado; portar a 4 únicamente cambios revisados y probados. Sin tag, release público, despliegue ni cambio de versión runtime en esta entrega.
## Plan de sprints (alcance general acordado; detalles sujetos a especificación)
| Sprint | Tipo | Resultado |
|---|---|---|
| 6.0 Foundation Audit | Q | P1 ramas/entornos; P2 inventario; P3 navegación; P4 widgets/home; P5 Azoe; P6 contratos y aceptación |
| 6.1 Aurora Navigation | F | Registro de destinos, navegación, historial, búsqueda y accesos |
| 6.2 Aurora Layout & Widget Engine | F | Motor común de organización, tarjetas resumen, restricciones, arrastre, resize, colisiones, reflow y catálogo de widgets |
| 6.3 Home Workspace & Layout Integration | I | Integrar organización en vistas y centro flotante, persistencia por cuenta y reset global |
| 6.4 Aurora Refinement | C | Correcciones visuales, móviles, continuidad, accesibilidad y entrega NOV-001 |
| 6.5 Azoe Intelligence | F | Intenciones, entidades, contexto y ambigüedad |
| 6.6 Azoe Advanced Queries | F | Rangos, agrupaciones, comparaciones, resultados estructurados |
| 6.7 Azoe Actions & Navigation | I | Integración Azoe con módulos, navegación, Home y ventanas |
| 6.8 Azoe Reliability | C | Casos límite, permisos, confirmaciones y coherencia |
| 6.9 Quality & Performance | Q | Regresión integrada, seguridad, accesibilidad, recuperación y mediciones |
| 7.0 AsurasCol 4 Pre-Release | Q | Versiones, artefacto, documentación y criterios de RC |
F = funcionalidad; I = integración; C = corrección; Q = calidad. Seguridad, privacidad, accesibilidad y rendimiento son transversales. Parches críticos no esperan sprint C. No calendarizar plazos sin capacidad confirmada.
## Definición de terminado
Requisito identificado; alcance y no-alcance; caso positivo, negativo, permisos y error; pruebas reales con evidencia de commit; checklist del usuario; regresión, documentación y riesgos; aprobación explícita. Parches conservan identificador original y evidencia. No marcar pruebas no ejecutadas como aprobadas.

Actualización de alcance: base 3.3.1 aprobada (0c9a252); P4 abierto. Referencia primaria y distribución corregida propuestas en 12-original-scope-and-layout.md.

Estado 2026-12-14: P4.1 31/31, concepto aceptado y acabado visual pendiente AGB-REF-001. P5 especificación Azoe 2 en revisión; P6 pendiente. Ver 13-p41-approval.md, 14-azoe2-specification.md y 15-azoe2-acceptance.md.

Estado actual: P5 15/15 aprobado. P6 Architecture Contracts en validación; persistencia por cuenta obligatoria, reset global propio y control de concurrencia. Ver 16–18. 6.1 depende de aprobación P6 y evidencia de regresión LAB.

Estado 2026-12-15: Foundation Audit 6/6 aprobado. 6.1 P1 Navigation Registry entregado para validación en beta-4/sprint-6.1-navigation. Stable 3.3.1 independiente; Home/Layout/Azoe 2 y AGB-REF-001 mantienen alcance.

6.1 P1 aprobado 19/19, P2 Navigation Engine entregado para validación. P3 experiencia visual después de aprobación. Alcance original y requisitos AGB-REF-001, LAY-004, NOV-001 intactos.

6.1 P2 aprobado 24/24. P3 Navigation Experience entregado para validación; P4 Global Search pendiente. Alcance original intacto.

6.1 P3 aprobado 31/31; P4.1 búsqueda local y refinamiento responsivo en validación; P4.2 registros autorizados pendiente. Mantener alcance original.

6.1 P4.1 aprobado 32/32; P4.2 Global Record Search entregado para validación. P5 pendiente. Alcance original intacto.

6.1 P4.2 aprobado 34/34; P5 Azoe Navigation Bridge y refinamiento visual Search entregado para validación. P6 pendiente. Alcance original intacto.

P5.1: referencia audiovisual Search aplicada, P5 aún en validación; conservar f0611ea para comparación. Home Workspace futuro: ver 31-aurora-motion-reference.md en 6.2 y 6.3 P3/P4 (gaps, cobertura progresiva/umbral y entrada derecha).


6.1 P5.1 aprobado 17/17 en 55929f6: usuario prefiere Fluid Motion sobre P5 y reporta 41/41 suites JS, 26/26 comprobaciones de motion, LAB inicia; refinamiento NAV-P4-03 pendiente de P5.2. P5.2 Search Refinement entregado para validación: foco limpio, jerarquía de vidrio, hover sin reflow. Siguiente: P6 Quality & Regression como cierre de 6.1 antes de 6.2 Layout & Widget Engine; no iniciar Home antes de su fase. Ver 32.


6.1 P5.2 validado parcialmente en 9b06338: informe de usuario 9/11 plenamente conformes, jerarquía parcial y hover rechazado; reporta 42/42 suites, Maven/LAB y sin regresiones. Usuario autoriza avanzar a P6: eliminar hover, conservar entrada/salida y diferir jerarquía visual como deuda NAV-P4-04 / AGB-REF-001 para 6.4. P6 Quality & Regression entregado para validación: nueva suite integrada y gate LAB (33); tras aprobación avanzar a 6.2. No iniciar Home ni modificar stable.


6.1 P6 Aurora Navigation aprobado 20/20 en 9becc18 según informe del usuario: 43/43 suites JS, Maven y arranque LAB con BD/uploads aislados, permisos, navegación, Azoe, Workspace, Search y PC/móvil conformes. N16 se acepta realizado o pendiente explícito; no se remitieron valores numéricos, conservar medición comparativa pendiente para 6.9 hasta obtenerlos. NAV-P4-04 / AGB-REF-001 permanecen como deuda visual en 6.4. Rama 6.1 preservada en el commit aprobado. 6.2 P1 Layout Model & Constraints entregado en beta-4/sprint-6.2-layout desde 9becc18; validación de descriptor y candidato puro, sin activar vistas. 6.2 P2 colocación/reflow tras aprobación. Ver 34–35.


6.2 P1 Layout Model & Constraints aprobado 14/14 en cb183a4 según informe de usuario: 249/249 comprobaciones, 44/44 suites, Maven/LAB y continuidad conformes. P2 Placement & Reflow Engine entregado: propuesta de colocación, reordenamiento por colisiones, límites, conservación de candidatos válidos y transacción por gesto. 712 comprobaciones nuevas, 45/45 suites en copia aislada. Sin conexión a vistas, DB ni Home real. Siguiente P3 interacción/resumen accesible tras aprobación. Ver 36–37. El usuario solicita recuperar checklist interactivo y comandos de Git Bash copiables en entregas.


6.2 P2 aprobado explícitamente por el usuario en e67344a: inicialmente 3/16 manuales, 712 comprobaciones y 45/45 suites, Maven/LAB correctos; revalidación autónoma del modelo, colocación y transacciones. Usuario solicita no crear demos desechables y aplazar comprobaciones visuales hasta integración real. P3 Layout Editor & Accessible Interaction entregado: sesión de edición y componente reutilizable de resumen, lápiz, gestos y teclado, sin montaje automático ni persistencia. 109 comprobaciones P3, 46/46 suites JS. Siguiente 6.2 P4 catálogo y lectura tras aprobación. 6.3 integra vistas y Home. Ver 38.


6.2 P3 aprobado 5/5 por usuario en be1e342: 109 comprobaciones, 46 suites, Maven/LAB y continuidad conformes; validación visual diferida. P4 Widget Catalog & Read Services entregado: tres widgets iniciales de Marcaciones, catálogo compatible con geometría, lectura mínima de fuentes existentes, endpoint beta de solo lectura autenticado, estados y lector de sesión. 97 comprobaciones JS, 47/47 suites; 7 pruebas Java añadidas pendientes de ejecutar en LAB. P5 Quality, State & Error tras aprobación; integración de vistas/Home y persistencia en 6.3. Ver 39.


6.2 P4 aprobado 6/6 por usuario en 0e6fa29: 97 comprobaciones, 47 suites, las siete pruebas Java, Maven/LAB y continuidad conformes. P5 Layout Quality, State & Error entregado: coherencia de lotes, deadline y cancelación de lecturas, integración determinista P1–P4 y Shield simulado. 1028 comprobaciones P5, 48/48 suites JS en copia aislada. Gate de cierre 6.2 pendiente de aprobación. 6.3 P1 persistencia por cuenta, revisión y reset global tras aprobación; montaje real y validación visual en 6.3, no en 6.2. Ver 40.


Sprint 6.2 cerrado y aprobado 6/6 en 07f32e4 (1028 comprobaciones, 48 suites, Maven/LAB y continuidad conformes). Sprint 6.3 P1 Layout Preferences entregado en rama beta-4/sprint-6.3-home-layout desde commit aprobado: agregado MySQL independiente por cuenta, revisiones, reset global, API beta, cliente de persistencia explícito y validación de Home. 40 comprobaciones JS nuevas, 49/49 suites en copia aislada. Pruebas Java, migración LAB y MySQL dedicado pendientes de usuario. P2 integra primeras vistas, P3 Home, P4 adaptación/blur, P5 regresión. Ver 41.


6.3 P1 aprobado 8/8 en 482bd17: 40 comprobaciones, 49 suites, Maven, MySQL real dedicado y tabla LAB correctos; sin regresiones. P2 integración operativa real en grupos de Inicio y Marcaciones, organización por cuenta, edición/resumen, guardado confirmado y reset global, adaptación estrecha sin escritura; 45 comprobaciones nuevas y regresión global. Ver 42. P3 Home Workspace real después de aprobación. 

6.3 P2 aprobado 15/15 en b445c7c; primera edición de Inicio/Marcaciones, persistencia y continuidad conformes. P3 Home Workspace real: catálogo inicial de Marcaciones, galería por módulo con 7 formas, información según tamaño, edición/reflow, lectura real y guardado confirmado por cuenta. 70 comprobaciones JS nuevas, 51/51 suites. Se registra sugerencia de biblioteca de referencia sin dependencia nueva y categoría Imagen personal propuesta para P3.1 con almacenamiento seguro; P4 mantiene blur por cobertura, salida/motion y adaptación visual; P5 regresión. Ver 43. 

6.3 P3 cc0017d aprobado 19/19. P3.1 entregado: galería con filtro y nueva categoría Personalización / Imagen, tres formas, persistencia privada por cuenta, transacción layout+foto y reset, aviso preliminar actualizado. 81 comprobaciones Home, 31 Home Photos, 52/52 suites JS; Maven/MySQL y visual pendientes de LAB. P4 retoma referencias de motion y edición directa, blur espacial, adaptación, deuda visual y accesibilidad; P5 regresión. Ver 44.

6.3 P3.1 02273a5 aprobado 19/19; Maven, MySQL no omitida y LAB conformes. P4 Immersive Workspace: referencias HIG Widgets y WidgetExamples (solo conceptuales), Home sin respaldo opaco, cierre X/gaps y motion, blur espacial calculado por geometría visible con histéresis técnica, edición directa con contenido real, resize continuo visual y formas canónicas, adaptación móvil. 21 comprobaciones Motion, 119 Editor, 88 Home, 53 suites JS; visual/rendimiento/Maven LAB pendientes. Ver 45.

6.3 P4 82b423f aprobado 23/23. P4.1 Fullscreen Home & Control Bar: tablero 4×4 sin scroll y orientación lógica desde derecha, blur por cuatro columnas invisibles, barra contextual superior derecha, controles operativos compactos a la derecha, lectura automática visible y salida por gaps con guarda. Sin cambio API/BD ni persistencia. Ver 46; P5 tras validación.

6.3 P4.1 5a88582 aprobado 20/20. P4.2 Gallery & Geometry: 8×4, dos celdas cuadradas por cuarto, jerarquía categorías/widget/tamaños, material neutro, cierre animado y scroll bloqueado, controles operativos y dos accesos autorizados de Restauraciones; Estadísticas incluye cumplimiento. Próxima entrega: widgets de datos comerciales revisados (restauraciones, históricos, gráficos). Azoe 2: contexto de entidad y confirmación única, creación de favoritos por propuesta autorizada; ver 47.

6.3 continuidad de entregas: P4.2.1 a5b7bc3 (15/18; móvil pendiente), P4.2.2 4fdfbb8 (14/14, geometría táctil corregida), P4.3 7b334bb (14/14), P4.4 d68f383 (14/14), P4.5 4b0694b (14/17 inicialmente; aprobado explícitamente tras aclarar Favoritos), P4.6 e37156c (15/15), P4.6.1 d02960f (12/12), P4.7 e6f045f (13/13) y P4.8 6857a56 (18/18). Ver 48–56. P5 Workspace Quality & Regression entregado para cierre 6.3: coordinación de revisión Home/vistas, confirmación íntegra del agregado, 2802 comprobaciones nuevas y 54/54 suites JS, ampliación MySQL dedicada pendiente de ejecución local. Ver 57. Al aprobar, avanzar automáticamente a 6.4 Aurora Refinement, sin saltar NOV-001 ni deuda visual; Azoe 2 sigue en 6.5–6.8.

6.3 P5 aprobado 16/16 en 3769d83 por usuario; 54 suites, Maven, MySQL dedicado y LAB conformes. Sprint 6.3 cerrado. 6.4 P1 Search Material & Accessibility entregado en beta-4/sprint-6.4-refinement: diferencia de materiales y jerarquía, controles compactos y teclado/composición, sin hover, 3855 Search Refinement, 43 Search Motion y 54/54 suites JS. Gate visual y Maven/LAB pendientes; NAV-P4-04 sujeto a aprobación. Ver 58. P2 refinamiento vistas/móvil y continuidad; NOV-001 y cierre 6.4 antes de Azoe 2.

6.4 P1 aprobado 13/13 en 9ebed7d: jerarquía, transparencia, animación sin hover, teclado, iPhone/iPad, Maven/LAB y continuidad conformes; NAV-P4-04 aceptado. P2 Operational Continuity & Accessibility: pausa de borrador al estrechar contenedor, contenido confirmado legible, reanudación/cancelación explícitas, guarda/revisión compartida, recuperación bfcache y ajustes visuales/accesibles exclusivos de Inicio y Marcaciones. 134 Editor, 67 Operational Layout, 54/54 suites JS. Ver 59; P3 NOV-001 y cierre tras validación.

6.4 P2 aprobado 14/14 en 8ae6abb, 54 suites JS y Maven/LAB conformes. P3 Aurora Novedades (NOV-001) entregado: aviso resumido de login, página dedicada desde Perfil, configuración global existente (solo ADMIN y CSRF), once por documento, prioridad de recuperación y aislamiento beta. 33 comprobaciones News y 55/55 suites JS; pruebas Java nuevas y visual LAB pendientes. Ver 60. P4 cierre de 6.4 después de validar P3.

6.4 P3 aprobado 16/16 en 4a4aaa8, incluido Maven, AuroraNewsTest y Shield; NOV-001 aceptado. P4 Quality & Regression entregado: cierre seguro de Search/News al revocar, guardas durante animación de novedades y foco, cronología al día, 34 comprobaciones de integración nuevas, 34 News, 505 Home, 68 Operational Layout y 56/56 suites JS. Ver 61; gate LAB pendiente. Tras aprobación P4 cerrar 6.4 y abrir rama 6.5 Azoe Intelligence; mantener pruebas/mediciones globales y pre-release de 6.9–7.0.

6.4 P4 aprobado 14/14 en 3a90785 por el usuario, incluidas 56 suites JavaScript, Maven/LAB, integración y cierre. Sprint 6.4 cerrado. 6.5 P1 Azoe Capability Registry & Planning Contract entregado en beta-4/sprint-6.5-azoe-intelligence: inventario vigente y contrato puro Java de 16 capacidades, parámetros tipados, planificación sin ejecución, confirmación y política explícita de acceso; 251 comprobaciones Java del contrato y regresión 56 suites JS. Maven/LAB pendientes de usuario; no cambia Azoe visible. Ver 62; P2 intenciones e identificadores tras aprobación, P3 contexto/ambigüedad, P4 regresión.

6.5 P1 aprobado 7/7 en e89e7b8 por usuario, Maven, AzoeCapabilityCatalogTest y LAB conformes. P2 Azoe Language & Intent entregado: gramática de lecturas acotada, nombres parciales explícitos, recuento simple y cero, coincidencias existentes enmascaradas, identificadores explícitos SPV/PSV y documento, bloqueo de referente previo en cliente. 91 comprobaciones Java puras, 22 UI y 56/56 suites JS; cinco pruebas Java de integración del servicio y LAB pendientes. Ver 63. P3 contexto/ambigüedad y tarjetas tras aprobación; no anticipar anotaciones o automatización de Home.

6.5 P2 898dc23: usuario reporta fallo en AzoeServiceTest.spvSoloYConsultaDeCliente (158 pruebas, 1 fallo y 1 omitida). P2.1 corrige prioridad del recuento referencial sobre clasificación de nombre, mantiene cliente/elección o solicita identificarlo sin recuento global. 112 comprobaciones Java puras, 56 suites JS correctas; tres pruebas de servicio adicionales, Maven/LAB pendientes. Mantener P2 abierto y no iniciar P3 hasta nuevo informe.

6.5 P2.1 6e57349 aprobado 14/14 (el usuario confirmó expresamente SHA y Maven). P3 Conversational Context & Clarification: hipótesis de nombre suelto, «ubica» con nombre, aclaración de frases incompletas, alias «abre» solo destinos autorizados con prioridad de ventanas, tarjetas de coincidencias, vigencia y revalidación de clientes, protección del referente anterior. 148 Java puras, 49 Navigation, 27 UI y 56 suites JS; Maven/LAB pendientes. Ver 64. P4 regresión tras aprobación; consultas avanzadas 6.6 y anotaciones/accesos 6.7.

6.5 P3 4148fa4 validado 15/16 (Maven/LAB conformes), pendiente «ubica a [nombre]». P3.1 corrige extracción del prefijo personal y conserva búsqueda por nombre y confirmación. 178 Java puras, 56/56 JS; dos nuevos casos de servicio, Maven/LAB y validación pendientes. Nuevo requisito de usuario: contexto de conjuntos de resultados en 6.6 (alcance paginado/total explícito, referencias, inclusiones/exclusiones) y operaciones confirmadas/revalidadas sobre conjuntos concretos en 6.7; ver 64.

6.5 P3.2: corrección adicional reportada por el usuario al incluir guía común en cambio por lote a Garantía. Extracción explícita de guía antes/después de observación, sin ampliar SPV ni sobreescribir guía existente, conserva confirmación y persistencia transaccional. 54 comprobaciones puras, 56/56 JS; seis pruebas de servicio pendientes de Maven y LAB. Validar junto con P3.1 antes de P4.

6.5 P3.3 7dbbe44 aprobado 27/27 por el usuario, incluidas 57 suites JS, Maven/LAB, guías en Garantía/Devuelto Taller, anotaciones, navbar y continuidad de V4. Stable 3.3.2 queda intacta. P4 Quality & Regression entregado: caducidad de referencias y bloqueo de contexto anterior, revocación de sesión en Azoe/Continuity/Core, rechazo de respuestas tardías y comprobación renovada de selecciones remotas. 22 nuevas comprobaciones JS, 58/58 suites en copia aislada. Maven/LAB y aceptación manual pendientes. Ver 66. Al aprobar, cerrar 6.5 y avanzar a 6.6 consultas avanzadas y conjuntos de resultados; 6.7 acciones confirmadas, 6.8 fiabilidad integral y 6.9/7.0 gates globales siguen pendientes.

6.5 P4 e984d74 aprobado 17/17 por el usuario: 58 suites JS, Maven, AzoeConversacionReliabilityTest y LAB conformes. Sprint 6.5 cerrado. Continuidad experimental confirmada desde eb2a382 mediante P3.3/P4; stable/3.3 permanece en cc4e32b. 6.6 P1 Azoe Query Contract & Filters entregado desde e984d74 en beta-4/sprint-6.6-azoe-queries: periodos calendario/comerciales, rangos inclusivos normalizados, cobertura/intervalos comparables, métricas/filtros/paginación tipados y referencia inmutable de resultados de página/conjunto completo. 13.042 comprobaciones nuevas Java puras, 58/58 suites JS en copia aislada; Maven/LAB pendientes. Contrato puro, sin activar capacidades ni modificar el chat o escrituras. Ver 67. P2 consultas de restauraciones y conjuntos reales después de aprobación; P3 marcaciones/presupuesto; P4 clientes/reportes/exportaciones; P5 respuestas estructuradas y regresión. Arranque LAB de V4: mvn spring-boot:run -Dspring-boot.run.arguments="--app.aurora.glass-beta=true" con configuración aislada existente.

6.6 P1 d5ebbb2 aprobado 8/8 por usuario, incluidas 58 suites JS, AzoeQueryContractTest, Maven y LAB Aurora Glass Beta. P2 consultas avanzadas de restauraciones y memoria de resultados reales: filtros, rangos, comparación completa/equivalente, desglose, referencias exactas de página/conjunto y refinamiento de solo lectura; 67 comprobaciones Java puras, 37 JS UI, 58 suites JS. Ver 68. Maven, JPQL, pruebas de servicio y LAB pendientes; sin cambios en rama estable ni IA externa. P3 continúa marcaciones/presupuesto tras aprobación.

6.6 P2 a14c4d9 informado 17/17 por usuario (Maven, JS y LAB conformes), con observación de gramática: no reconocía «restauraciones entre el 1 de enero de 2026 hasta hoy». P2.1 resuelve artículos, conectores y límites relativos con fecha del servidor y conserva restricciones. Incluye guía de frases y protección de la nueva lista explícita. 138 comprobaciones puras Java (71 adicionales), 39 UI, 58 suites JS; Maven/LAB de P2.1 pendientes. Ver 68. P3 tras aprobación.

6.6 P2.1 09c0790 aprobado por el usuario. P3 consultas comerciales de Azoe: cantidades A/B, ventas con tarifas históricas, periodos comerciales y rangos exactos, comparaciones, agrupaciones, presupuesto semanal completo y cumplimiento, contexto conversacional de lectura y alcance de tienda activa. 160 comprobaciones Java puras, 138 de restauraciones, 13.042 de contrato, 42 UI Azoe. Suite JS completa del commit final, Maven/LAB y aceptación pendientes; ver 69. Tras aprobación, P4 clientes/reportes/exportaciones. Sin cambios de persistencia ni en stable/3.3.
