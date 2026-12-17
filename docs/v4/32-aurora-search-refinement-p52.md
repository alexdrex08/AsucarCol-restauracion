# Sprint 6.1 P5.2 — Aurora Search Refinement
Base 55929f6. P5.1 aprobado 17/17 (informe del usuario, 41/41 suites JavaScript, 26/26 Motion, inicia LAB; preferencia por P5.1 sobre P5). P5.2 corrige exclusivamente la presentación; no altera los tiempos ni las guardas aprobadas.

- NAV-P4-03: foco automático conservado, override específico del outline global importante del campo en navegadores con :has; caret e indicador corto bajo icono identifican foco sin anillo rectangular. Foco de select, cierre y resultados intacto; alto contraste/colores forzados restauran outline explícito. Navegadores sin :has conservan el foco anterior.
- Jerarquía: barra reforzada (mezcla de 42% tono sólido con chrome), opciones chrome, resultados y estado material exclusivo con opacidad solicitada 12 puntos menor que el valor de Sense, limitada por safeAlpha con mínimo calculado 4.7:1 para los textos y paletas existentes; el estado es una etiqueta compacta. En todo caso prevalece contraste, no prometer una reducción fija en cada nivel. No modificar material global, endpoint, datos o almacenamiento. Preservar los reflejos de Optics y backdrop de P5.1; fallback opaco y preferencias de accesibilidad.
- Hover solo puntero fino: escala 1.018 sobre tarjeta, anterior/subsiguiente se desplazan visualmente 3 px, 220 ms easing; sin mover layout ni ampliar hitboxes fuera del diálogo. Propiedades individuales de transformación para no sustituir keyframes, y guardas de entrada/cierre; reduced motion cancela escala y desplazamiento. Táctil sin hover persistente.
- Sin cambios en Home, Azoe, Workspace, DB, dependencias o rama estable. No copiar recursos externos.

## Evidencia ejecutada en entorno aislado (Node)
- Aurora Search Refinement: 2840 comprobaciones (contraste calculado en ambos temas, 101 valores por tema y 4 fondos por valor, contratos CSS). No equivale a auditoría WCAG ni a contraste medido sobre navegador real.
- Aurora Clarity: 6373 comprobaciones de material y contratos.
- Aurora Search Motion: 26/26.
- Aurora Global Search: 32/32.
- Aurora Record Search: 40/40.
- Azoe Navigation Bridge: 36/36.
Suite integrada, Maven y navegador real de LAB pendientes. No afirmar aprobación P5.2. Chromium local no pudo iniciar por binario ausente; la inspección visual permanece pendiente. 

## Validación P5.2 (LAB)
- [ ] Commit correspondiente y ejecutar las 42 suites de Node.
- [ ] Maven test y arranque LAB correctos.
- [ ] Apertura con foco automático sin rectángulo alrededor del campo; caret/indicador visibles.
- [ ] Barra, opciones, resultados diferenciados; etiqueta de cantidad compacta.
- [ ] Cristal Sense responde y conserva legibilidad a 0%, 50%, 100% en ambos temas.
- [ ] Pasar puntero sobre una tarjeta amplía suavemente y desplaza vecinas, al retirar vuelve a posición original.
- [ ] Hover no rompe entrada, cambios de consulta ni cierre; reducir movimiento desactiva animaciones.
- [ ] En móvil no hay hover persistente, recortes ni problemas de teclado.
- [ ] Tab, flechas, Enter, Escape y cierre conservan foco, navegación y guardas.
- [ ] Resultados de SPV/cliente, vacíos y errores conservan comportamiento de P5.1.
- [ ] Se mantienen Workspace, Home, Dock, Azoe y navbar.

## Próxima fase: P6 Quality & Regression
Tras aprobación P5.2, revisar matriz de aceptación N01–N16 (06), regressiones cruzadas de navegación y Azoe, aislamiento LAB, estabilidad bajo interacción rápida y accesibilidad en PC/iOS, pruebas Maven/JS y medición reproducible cuando el entorno lo permita. Registrar riesgos y no certificar producción. Gate precede a 6.2 Aurora Layout & Widget Engine. Home y la referencia 31 permanecen en 6.2/6.3.


## Informe posterior del usuario
En 9b06338: confirma actualización, 42 suites JS, Maven/LAB, foco, retorno de tarjetas, Cristal Sense/temas, motion, móvil y ausencia de regresiones. Jerarquía de superficies: parcial. Hover: rechazado. 9/11 plenamente conformes, 1 parcial, 1 rechazado. Usuario aclara: eliminar hover completo, conservar entrada y salida suaves, dejar deuda visual y avanzar a P6. El diseño de jerarquía queda abierto para 6.4 (NAV-P4-04 / AGB-REF-001); no se marca aprobación total de P5.2. La corrección de hover se incorpora a P6, sin reabrir la funcionalidad aprobada.
