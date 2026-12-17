# Sprint 6.2 P3 — Aurora Layout Editor & Accessible Interaction
Base e67344a aprobada explícitamente por el usuario. Rama beta-4/sprint-6.2-layout. Requisitos LAY-001/002/003 y ACC-001. No se crea laboratorio ni página ficticia: la entrega es el componente reutilizable que se montará en vistas reales durante 6.3.

## Contrato
Cargar, en este orden, aurora-layout-model.js, aurora-layout-placement.js, aurora-layout-editor.js y aurora-layout-editor.css desde un adaptador explícito de integración futura. No se agregan al head ni se autoactivan. API congelada `window.AuroraLayoutEditor` v1:
- `createSession(surface, grid, initial)`: valida esquema/descriptor y copia inmutable del candidato. Devuelve resultado tipado. `open()` entra en modo edición sin tocar base; `state()` expone phase, base, candidate, dirty, gesto actual (sin callbacks ni datos comerciales).
- `start(kind, instanceId)`, `preview(dx, dy)`, `drop()`, `cancelGesture()`: desplazamientos enteros relativos al inicio del gesto. Resize anclado arriba-izquierda; P2 valida límites, formas, reflow y conserva último candidato válido. Drop confirma exclusivamente en memoria. Cancelar gesto no revierte movimientos anteriores.
- `step(kind, id, dx, dy)`: ajuste discreto para teclado/botones, rechaza sin modificar el borrador si el resultado no es válido.
- `perform(operation)`: operaciones programáticas P2, incluidas add/remove para catálogo futuro; solo dentro de edición sin gesto activo.
- `apply()`: devuelve candidato válido en memoria, conservando revisión del servidor sin incrementarla. `cancel()`: restaura base al inicio de toda la edición, incluso si hay gesto. `dispose()`: descarta edición y cierra controlador; sesiones independientes.
- `mount({host, content, surface, grid, candidate, summary, cellHeight, gap, onApply})`: host explícito vacío; content opcional es elemento hermano con contenido funcional existente, no recreado ni extraído. Durante edición se conserva el árbol original (hidden/inert); al cerrar o destruir se restauran estados previos. No duplica inputs, IDs ni listeners del contenido. Se exige adaptador confiable para geometría representable y resumen textual. summary(p,descriptor) puede devolver {title,detail}; se inserta como texto, nunca HTML. No se invocan acciones del contenido.
- Lápiz lógico mediante botón Editar organización, tarjetas resumen con selección por identificador, handle de arrastre y resize inferior derecho; Pointer Events, captura, selección primaria, delta por celdas, deduplicación de coordenadas. No se recalcula por cada píxel. pointercancel/lostpointercapture y Escape descartan gesto; Escape sin gesto cancela edición. Flechas sobre controles de tarjeta y controles independientes (selección, operación, dirección) permiten ajustar sin arrastre. Los controles exponen nombre accesible, foco y estado por región viva. DOM de tarjetas estable durante reflow. Aplicar notifica onApply con candidato, sin persistir ni prometer confirmación remota. Cancelar no invoca callback. destroy elimina exclusivamente componente propio; integrador coordinará cambio de ruta/sesión.

## Pendiente de integración real
No se habilita mediante --app.aurora.glass-beta=true. El Home piloto y vistas actuales permanecen intactos. P4 catálogo/renderers y lectura autorizada; P5 pruebas/estado/error. 6.3 adapta viewport, safe areas, scroll, gestión de foco global, guardas de borradores, sesión, montaje en vistas, Home y preferencias por cuenta, reset y concurrencia. El adaptador debe cancelar/desmontar antes de cambiar identidad, viewport o ruta; no reutilizar candidato de otra cuenta. El CSS es material base original y aislado; ajuste final Aurora Glass, animación, distribución de iconos y comportamiento táctil/scroll se revisarán en navegador real. No se ha medido rendimiento por frame; no se certifica accesibilidad mediante el DOM simulado. No se introduce librería externa, datos de clientes, cookies, analítica, red ni DB.

## Evidencia
Node v24.24.0, copia aislada de fuentes y pruebas: 109 comprobaciones P3 (sesiones, multi-gesto, full reflow, cancel, drop, límites, scroll y DOM/puntero simulados, teclado, accesibilidad semántica, original intacto, destrucción y ausencia de persistencia). P1 249/249, P2 712/712, 46/46 suites JS. Maven y arranque LAB específicos de este commit no ejecutados en este entorno. Navegador real no ejecutado (binario no disponible). Pendientes con usuario: actualización, suites, LAB; interacción visual solo cuando exista integración real.

## Gate inmediato
- Actualizar rama y revisar commit.
- Ejecutar la suite P3 y todas las suites JS.
- Arrancar LAB aislado, asegurar navegación, Search, Azoe, Workspace y Home piloto sin regresión.
- Aceptar avance hacia P4 sin fingir validación visual.


## Aprobación
Informe de usuario 5/5 en be1e342: actualización, 109 comprobaciones, 46 suites, Maven/LAB y continuidad conformes. P3 aprobado; validación de la interacción visual pendiente hasta montaje real en 6.3.
