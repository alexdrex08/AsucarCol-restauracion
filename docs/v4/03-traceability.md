# Trazabilidad y control de cambios
Estados: propuesto -> especificado -> implementado -> pruebas ejecutadas -> validado por usuario -> aprobado. Incidencia puede reabrir requisito. No aplicar aprobaciones automáticamente a otro commit o ambiente.
## Registro por entrega
Sprint/parche, requisito(s), descripción, rama/commit, archivos, pruebas ejecutadas con resultado y entorno, checklist real, riesgos y deuda aceptada, reversión no destructiva, decisión del usuario. Mantener bitácora privada fuera de GitHub; este documento contiene únicamente metodología y requisitos técnicos.
## Inicio
6.0 P1: ramas stable/3.3 y beta-4/sprint-6.0-foundation creadas desde 5fb3bce. P1 separación Git implementada; separación LAB/WORK efectiva pendiente.
6.0 P2: inventario estático y deuda documentados. Sin cambios de runtime. P3-P6 requisitos preliminares; especificación y criterios finales pendientes. No ejecutar pruebas de DB hasta confirmar LAB. La validación inicial es documental, no 31 suites ni Maven.
## Condiciones de salida transversales
No exponer datos del trabajo. Revisar dependencias y licencias, terceros, datos mínimos, políticas, autorización, retención y derechos; no afirmar cumplimiento legal. Guardar evidencias de pruebas sin información privada. Las incidencias graves detienen entrega. Mantener modo degradado ante fallo y rollback probado antes de despliegue. La estabilidad 3.3 se limita a aprobación funcional; no declara seguridad de producción.

## P4.1 — 14 diciembre 2026
Informe 31/31 en ff80cbd, P4 documental y piloto aprobados para continuar; deuda visual AGB-REF-001 abierta. LAB aislado y Maven arranque según informe de usuario, verificación integral no acreditada. Ver 13-p41-approval.md. P5 entregado para aceptación documental: 14-azoe2-specification.md y 15-azoe2-acceptance.md. No cambiar código ni stable.

## P5/P6 — 14 diciembre 2026
P5 aprobado 15/15 en 394fd48, aclaración: layouts y widgets únicos por cuenta, persistentes entre páginas, logout/login y alternancia de usuarios. P6 contratos entregados en 16–18; revisión documental y verificador integrado pendientes. AGB-REF-001 abierto. No cambios runtime/DB ni autorización de producción.

## 2026-12-15
P6 y Foundation Audit aprobados por usuario en bfbc2fe; informa ejecución satisfactoria, sin salida adjunta. 6.1 P1 registro declarativo implementado en rama independiente; ver 19–20. Regresiones locales y navegador pendientes.

## 6.1 P2 — 15 diciembre 2026
P1 aprobado 19/19 en ca6d9e0. NAV-001/002: Core usa registro, resultados por solicitud tipada, compatibilidad solo ausencia/incompatibilidad del registro. Ver 21–22. Pruebas aisladas ejecutadas, suite integrada y navegador pendientes.

## 6.1 P3
P2 aprobado 24/24 tras confirmación routeSource. NAV-001/002, ACC-001: navbar/sidebar organizados, marcadores del registro, pruebas estáticas. Ver 23–24. Navegador/Maven pendientes.

## 6.1 P3.1 — NAV-P3-01
Usuario reporta 36/37 suites JS en e174931; falla aurora-navbar.test.cjs. Reproducción aislada: 13/15 comprobaciones originales correctas, fallan nombres de controles independientes Perfil y Configuración, reemplazados por Cuenta en P3. Se actualiza exclusivamente el contrato de prueba: nombres accesibles de controles actuales y enlaces textuales dentro de Cuenta, preservando dimensiones y compatibilidad móvil. No se altera runtime. Suites aisladas con fixtures: navbar 19/19, Navigation Experience 49/49. Node local, run-all y validación visual pendientes.

## 6.1 P4.1
P3 aprobado 31/31 según informe (e174931, suite corregida en afd469e). NAV-P3-02 y NAV-003 primera parte: Navbar responsivo y búsqueda local, registro 25–26. P4.2 búsqueda autorizada de registros pendiente. Validación local pendiente.

## 6.1 P4.2
P4.1 32/32 aprobado en 97eb619. NAV-003 búsqueda explícita de SPV/documento/nombre, DTO mínimo, session scope, CSRF, límite. Ver 27–28. JS aislado ejecutado; Maven, DB, seguridad y navegador pendientes.

## 6.1 P5
P4.2 aprobado 34/34. NAV-P4-03 / AGB-REF-001: buscador con superficies flotantes y tokens Aurora; NAV-004 puente Azoe y resultados tipados. Ver 29–30. Pruebas aisladas; validación local pendiente.

## P5.1
NAV-P4-03 / AGB-REF-001: barra Spotlight original, tipos y resultados escalonados, cierre manual animado con guardas; referencia Home futura y cambio de regla de cierre por gaps en 31. P5 no aprobado todavía.


## 6.1 P5.1/P5.2
P5.1 aprobado 17/17 por usuario en 55929f6; 41/41 suites JS y 26/26 motion, arranque LAB, comparación favorable frente a P5. Solicita pulido del foco automático, jerarquía entre controles y resultados y hover con desplazamiento suave. P5.2 NAV-P4-03 / AGB-REF-001 implementa exclusivamente esos ajustes; sin modificación a navegación/servicios ni al tiempo de motion aprobado. Evidencia en 32; revisión visual LAB y regresión integrada pendientes para P5.2. No cerrar P6 hasta completar gate.


## 6.1 P6 — Quality & Regression
Informe P5.2 en 9b06338: 9 criterios plenamente conformes, jerarquía visual parcial, hover no aprobado. Interpretación de la marca `[ ]x` de móvil: conformidad; usuario indica continuar. Aclaración explícita posterior: eliminar hover, conservar entrada y salida suaves, dejar deuda visual y pasar a P6. No declarar P5.2 11/11. NAV-P4-04 / AGB-REF-001: distinción material de barra/opciones/resultados pendiente en 6.4; no reintroducir hover automático sin nueva aprobación. P6 retira escala y traslación por hover, deja únicamente el feedback breve de pulsación y motion P5.1; añade prueba de integración de registro, búsqueda y Azoe con DOM/Shield/dispatch simulados. 55 comprobaciones nuevas; 43/43 suites JS ejecutadas con los archivos de pruebas y dependencias recuperados del commit. No Maven ni navegador ni DB en este entorno. Gate 33 pendiente de usuario, no autoriza producción.


## 6.1 P6 aprobado / apertura 6.2
Usuario reporta 20/20 en 9becc18, incluye 43/43 suites, Maven y LAB con BD/uploads separados, seguridad y navegación, hover eliminado, Workspace, Azoe y móvil. Marca `[ ]x` de acceso directo se interpreta como conforme por el encabezado explícito 20/20. N16 sin mediciones numéricas remitidas: conservar pendiente para 6.9. No afirmar certificación producción. Ver 34. Rama 6.1 no se modifica. 6.2 P1 LAY-001/002/003, WGT-001 (interface geométrica): nuevo modelo puro, límites por sección/superficie, integridad, errores tipados, rectángulos semiabiertos, cardinalidad explícita, candidatos independientes y congelados. P1 no es reflow, UI, catálogo real, autorización ni persistencia. 249 comprobaciones nuevas y 44/44 suites JS en copia aislada de fuentes y pruebas. Maven/navegador/LAB nuevo commit pendientes de usuario. Ver 35. El alcance y privacidad de 12/16/17, Home/Motion 31 y deuda 6.4 mantienen vigencia.


## 6.2 P1 aprobado / P2 Placement & Reflow
Usuario confirma 14/14 en cb183a4, 249 comprobaciones, 44/44 suites JS, Maven/LAB, continuidad sin regresiones; solicita checklist interactivo con comandos copiables para Git Bash. P2 LAY-002/003: módulo geométrico puro, operaciones move/resize/add/remove y reflow local antes de redistribución global, propuesta anclada, límites estrictos, fallback al último candidato válido por gesto, cancelación al inicio, preservación de tamaños/IDs y revisión. Búsqueda determinista y presupuesto técnico limitado; fallo de búsqueda no equivale a imposibilidad matemática. 712 comprobaciones; 45/45 suites JS en copia aislada. UI/drag/touch, viewport y persistencia pendientes según 12/16/17. Ver 37. No modificar WORK/estable ni vistas de producción.


## 6.2 P2 aprobado / P3 Layout Editor & Accessible Interaction
P2 e67344a: 3/16 comprobaciones inicialmente marcadas por usuario (entrega técnica), restantes correspondían a motor no integrado. Se ejecutaron 249 P1, 712 P2 y 45/45 suites; se explicó ausencia de UI y se descartó laboratorio por indicación del usuario. Aprobación explícita posterior; validación visual diferida a integración 6.3, no se declara aprobada. P3 LAY-001/002/003, ACC-001: sesión transaccional multi-gesto y adaptador DOM reutilizable con estado de edición, resumen textual, puntero/teclado/botones de dirección, cancelación por gesto y total, candidatos válidos y entrega explícita en memoria; conserva subtree operativo. JS/CSS no incluidos en head, sin datos, catálogo real, endpoints ni cambios de seguridad/autorización. 109 comprobaciones P3 con DOM/puntero simulados, 46/46 suites en copia aislada. Navegador real y Maven no ejecutados aquí. Ver 38. P4 catálogo/lectura tras aprobación; conservar 31, 12/16/17.


## 6.2 P3 aprobado / P4 Widget Catalog & Read Services
P3 be1e342 aprobado 5/5 por usuario, Maven/LAB y 46 suites conformes. WGT-001/002, LAY-001: catálogo inicial de tres métricas de Marcaciones, restricciones propuestas por contenido, instancias con parámetros vacíos y renderer textual; consulta agrupada por tipos explícitos, DAO existentes, semanas comerciales y tarifas históricas, cero frente a ausencia; scope/actor, CSRF de la cadena existente, límite de lectura, no-store, sin identidad ni detalles comerciales privados en DTO. Reader descarta respuesta obsoleta, valida tipos/estados, borra al cambiar sesión y conserva valores únicamente en memoria, stale explícito, no polling. 97 comprobaciones JS y 47/47 suites ejecutadas en copia aislada; 7 pruebas Java añadidas, Maven no disponible aquí y ejecución LAB pendiente. No se monta UI, no se modifica Azoe ni stable, no se introduce migración. Ver 39.


## 6.2 P4 aprobado / P5 Layout Quality, State & Error
P4 0e6fa29 aprobado 6/6 por usuario: 97 comprobaciones JS, 47 suites, 7 pruebas AuroraWidgetReadTest, Maven/LAB y funcionalidades existentes conformes. P5 LAY-001/002/003, WGT-001/002: lote coherente de fechas/estados, rechazo de respuestas incompatibles, deadline técnico inicial 12000 ms tanto cabeceras como JSON, cancelación efectiva incluso si el transporte ignora señal, vaciado en cambio sesión, retry explícito sin datos inventados. Prueba integrada P1/P2/P3/P4/Shield con fixtures y transporte simulado; 240 operaciones reproducibles (dos secuencias de 120), 1028 comprobaciones, 48/48 suites JS en copia aislada. No modificar Java, DB, head, vistas, stable ni activar UI. Maven/LAB del nuevo commit pendientes; validación de permisos HTTP real, visual, rendimiento, persistencia, accesibilidad real y adaptación continúan en 6.3/6.9 según 12/16/17/31. Ver 40. Cierre 6.2 tras aprobación, siguiente 6.3 P1.


## 6.2 cerrado / 6.3 P1 Layout Preferences
P5 07f32e4 aprobado 6/6 por usuario, 1028 comprobaciones, 48 suites, Maven/LAB y sin regresión. LAY-004/WGT-002/HWS-004: tabla independiente por cuenta, revisión monotónica, reset global confirmado, escritura serializada por PK y actualización CAS, validación estricta de esquema/geometría, API beta con principal vigente, scope y no-store. Cliente sin storage, reconciliación tras conflicto/fallo, identidad/generación y cancelación. Solo Home registrado en P1; no montaje ni nuevas vistas. 40 comprobaciones JS, 49/49 suites ejecutadas; 7 pruebas unitarias Java, 1 prueba de cadena de seguridad y 1 prueba MySQL opt-in añadidas, no ejecutadas por falta de Maven/JDK/DB aquí. Migración aditiva LAB y perfil validate documentados; no cambiar ramas anteriores, ni producción. Ver 41.


## 6.3 P1 aprobado / P2 Operational Layout Integration
482bd17 aprobado 8/8, con AuroraLayoutMysqlTest no omitida. P2 LAY-001/002/003/004, ACC-001: primer montaje real, Inicio (5 módulos) y Marcaciones (3 tarjetas de resumen), formas, cardinalidad exacta en cliente/servidor, movimiento/resize, persistencia explícita, reset global, cancelación y lifecycle de vista/sesión/Workspace. Formulario y DOM operativo conservados. Adaptación estrecha de solo lectura sin sobreescribir. 45 comprobaciones JS nuevas con DOM/HTTP simulados; Java y visual LAB pendientes. Home flotante y ampliación de cobertura no se declaran completados. Ver 42.

## 6.3 P2 aprobado / P3 Home Workspace
b445c7c aprobado 15/15. HWS-001/003/004, WGT-001/002, LAY-002/003/004: sustituye piloto temporal por Home real de cuenta, editor común, galería por módulo, 3 tipos / 7 formas, lectura autorizada, variantes de información por tamaño, persistencia y cancelación. Nuevas escrituras Home 4×4, lectura compatible con layouts P1; sin cambio DB. 70 comprobaciones nuevas, 51/51 JS, Java y visual LAB pendientes. AGB-REF-001: entrada, pop y reflow suave inicial, blur espacial, cierre animado, adaptación y medición pendientes P4. Imagen personal propuesta P3.1, no activada. Ver 43.

## 6.3 P3 aprobado / P3.1 Imagen personal
cc0017d aprobado 19/19. HWS-003/004, WGT-001/002, LAY-004: categoría Personalización, tres formas, filtro galería, preview y reemplazo, bytes normalizados en tabla privada independiente, transacción confirmada y reset, lectura limitada a propietario/scope, sin almacenamiento browser persistente. Aviso de prueba y política preliminar actualizados. 81 comprobaciones Home y 31 de lectura de imágenes; 52/52 JS; Java/MySQL y revisión visual pendientes. AGB-REF-001 y evolución de edición/galería continúan en P4. Ver 44.

## 6.3 P3.1 aprobado / P4 Immersive Workspace
02273a5 aprobado 19/19, Java y MySQL incluidos. HWS-001/002/003/004, AGB-REF-001, LAY-002/003, ACC-001: diálogo inerte con X en acceso, gaps de lectura, salida animada y revocación inmediata; blur local por geometría visible y completo por umbral provisional con histéresis; edición directa opt-in, imágenes draft, formas discretas válidas y reflow, teclado y adaptación móvil. Referencias externas de diseño documentadas, sin dependencia ni código reutilizado. 21 Motion, 119 Editor, 88 Home, 53 JS; validar LAB y métricas antes de cierre. Ver 45.

## 6.3 P4 aprobado / P4.1
82b423f aprobado 23/23. HWS-001/002/003/004, AGB-REF-001, LAY-002/003, ACC-001: viewport completo sin scroll de tablero, cálculo de blur por cuartos invisibles (derecha hacia izquierda, cuarto final activa blur completo), barra contextual con Guardar, control operativo a derecha, polling visible 60 s + invalidación/eventos, guardas X/gaps y acceso por teclado. No migrar preferencias ni alterar API/BD. Ver 46.

## 6.3 P4.1 aprobado / P4.2
5a88582 aprobado 20/20. LAY-002/003, HWS-003/004, WGT-001/002 y ACC-001: geometría 8×4 compatible con coordenadas previas, 1×1 cuadrado, blur por dos celdas por cuarto, galería jerárquica y salida, scroll de página bloqueado, controles operativos por encima de editor y accesos autorizados a restauraciones. Datos y favoritos Azoe requieren entrega posterior; caso de contexto/confirmaciones repetitivas registrado en 47.

## 6.3 P4.2–P4.8 / P5 Quality & Regression
Informes de usuario: a5b7bc3 15/18 (móvil discrepante), 4fdfbb8 14/14, 7b334bb 14/14, d68f383 14/14, 4b0694b 14/17 luego aprobado explícitamente, e37156c 15/15, d02960f 12/12, e6f045f 13/13, 6857a56 18/18. HWS-002/003/004, WGT-001/002, LAY-004 y ACC-001: densidad y paginación táctil, catálogo de métricas comerciales y estadísticas, Favoritos por cuenta, eliminación rápida, selector accesos tipados y barra contextual. Ver 48–56; no afirmar aprobación individual de las tres marcas inicialmente pendientes de P4.5. P5 refuerza revisión compartida y confirmación integral del agregado, prueba de regresión con 2802 comprobaciones, 54/54 suites JS, extensión de AuroraLayoutMysqlTest (pendiente de ejecución local). Gate 57 pendiente; no declarar cierre antes de aprobación del usuario. NAV-P4-04 / AGB-REF-001 y NOV-001 siguen en 6.4, mediciones reales en 6.9.

## 6.3 P5 aprobado / 6.4 P1 Aurora Search Material
3769d83 aprobado 16/16, incluido MySQL dedicado. NAV-P4-04 y AGB-REF-001 (parcial), ACC-001: tinte específico de resultados con límite de contraste, separación visual de controles y estados, adaptación horizontal/estrecha, teclado nativo, IME y anuncios. Conserva ausencia de hover, búsqueda y permisos, selector Home y animaciones. 3855 Refinement, 43 Motion, 54/54 JS; visual y Maven/LAB pendientes. Ver 58. NOV-001 y AGB-REF-001 general abiertos.

## 6.4 P1 aprobado / P2 Operational Continuity
9ebed7d aprobado 13/13 por usuario, NAV-P4-04 cerrado. P2 LAY-002/003/004, ACC-001 y AGB-REF-001 parcial: pausa reversible de edición al estrechar contenedor, protección de borrador y reconciliación tras Home, restauración de bfcache, Escape de ajustes y controles/material operativos. 134 Editor, 67 Operational Layout, 54/54 JS; visual y Maven/LAB pendientes. NOV-001 siguiente, no iniciado.

## 6.4 P2 aprobado / P3 Aurora Novedades
8ae6abb aprobado 14/14. NOV-001 y ACC-001: aviso resumido de login, página de historial accesible voluntariamente desde Perfil, preferencia global existente solo administrador con CSRF, fallback ante error y respeto de recuperación; beta protegida y legado preservado. 33 News, 55/55 JS; 6 pruebas AuroraNewsTest y ampliación de Shield pendientes de Maven, revisión LAB pendiente. No cerrar NOV-001 hasta validación.

## 6.4 P3 aprobado / P4 Quality & Regression
4a4aaa8 aprobado 16/16 (Maven, News, Shield, LAB incluidos). NOV-001 aceptado, NAV-P4-04 previamente cerrado. P4 ACC-001, continuidad y seguridad: guardas de sesión y resultados locales, aviso de novedades bloqueante durante transición, revocación, bfcache y foco; 34 Refinement Quality, 34 News, 505 Home, 68 Operational Layout y 56/56 JS. Gate LAB 61 pendiente. AGB-REF-001 refinamiento visual aprobado por entregas, métricas reales pendientes 6.9. No declarar cierre antes del informe del usuario; luego 6.5 Azoe 2 con alcance de 14–15 y handoff 61.

## 6.4 cierre aprobado / 6.5 P1 Azoe Capability Registry
3a90785 aprobado 14/14 por usuario, con Maven/LAB y continuidad conformes. AZO-001, A01 y SEC-001 (avance de contrato solamente): inventario de servicios vigentes, subconjunto inicial 16 capacidades, parámetros tipados y política de planificación explícita; ninguna ejecución, endpoint ni permiso nuevo, escrituras requieren flujo confirmado. 251 comprobaciones Java directas, 56 suites JS, JUnit/Maven/LAB pendientes. Ver 62. AZO-002, tarjetas de clientes ambiguos y cambios de contexto pendientes P2/P3; anotación y accesos Azoe pendientes 6.7.

## 6.5 P1 aprobado / P2 Azoe Language & Intent
e89e7b8 aprobado 7/7 por usuario. AZO-002, A02 (parcial), A03 (parcial): clasificación explícita de lecturas de cliente/restauraciones e identificadores, nombre parcial por palabras, coincidencias enmascaradas y sin ficha antes de selección, no consulta global ante búsqueda explícita vacía, bloqueo del SPV previo en cliente. 91 Language & Intent, 22 UI y 56/56 suites JS; AzoeIntentServiceTest (cinco pruebas) Maven y LAB pendientes. P3 mantiene contexto autoritativo, revalidación, ambiguos y tarjetas; P4 compatibilidad. Ver 63.

6.5 P2.1 (AZO-002/A03): regresión de «Cuántas restauraciones tiene» detectada por prueba legada de usuario en 898dc23. Recuento contextual no clasifica «tiene» como nombre; cliente seleccionado, elección pendiente y ausencia de cliente tienen rutas distintas. 112 comprobaciones puras, 56/56 JS, ocho pruebas AzoeIntentServiceTest (tres nuevas; Maven pendiente). Se conserva la prueba que falló; P2 aún pendiente de aprobación.

## 6.5 P2.1 aprobado / P3 Conversational Context & Clarification
6e57349 aprobado por usuario 14/14 con confirmación expresa de Maven. AZO-002/A03 parcial: aclaraciones de cinco minutos, búsqueda de apellido/nombre previa aceptación, tarjetas tipadas, revalidación activa del cliente de búsqueda explícita, nuevo alias de navegación con precedencia de ventana y referencias anteriores bloqueadas. 148 Java puras, 49 Navigation, 27 UI y 56/56 JS; cinco pruebas Mockito nuevas pendientes de Maven, LAB y gate de usuario pendientes. Ver 64; P4 regresión. No se añade diccionario externo ni se anticipa 6.7.

6.5 P3.1 (AZO-002/A03): 4148fa4 validado 15/16; defecto lingüístico de la preposición personal en «ubica a [nombre]». Parche acotado a extracción de candidato y gramática explícita, 178 comprobaciones puras y 56/56 JS; dos pruebas de servicio pendientes de Maven, LAB/gate pendientes. Requisito de contexto de resultados acordado para 6.6/6.7 (ver 64); no anticipar escrituras.

6.5 P3.2 AZO-002/A03: cláusula explícita de guía común por lote separada de observación y alcance SPV; preservación de texto citado, rechazo de guías diferentes/ambiguas, confirmación y revalidación existentes. 54 comprobaciones puras y 56/56 JS; seis pruebas Java de servicio pendientes de Maven y validación LAB. Ver 64.
