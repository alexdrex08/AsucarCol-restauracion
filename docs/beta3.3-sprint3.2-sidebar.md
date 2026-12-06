# Último parche funcional del Sprint 3.2 — Immersive Sidebar
Rama beta-3.3/sprint-3.2-workspace; no se fusiona ni aprueba el sprint.
- Sidebar original en diálogo nativo top layer, sin duplicar nodos. Controlador único aurora-sidebar.js, menu.js sin listeners, glass-shell conserva tema.
- Escritorio clamp(250px,25vw,360px), tablet clamp(240px,42vw,340px), móvil min(85vw,360px). Tinte gris por tema independiente de Cristal Sense, dos o tres bandas con máscara y blur fijo 3/8/15px. Opacidad y traslación animadas. Sin soporte de filtro/máscara, película y superficie sólida. Movimiento/transparencia reducidos y colores forzados.
- Fondo bloqueado por diálogo modal, fallback inert, restauración de foco, X/Escape/clic fuera; scroll bloqueado. Conserva ventanas, Dock, chat, formularios al abrir/cerrar sin navegar. Modales Bootstrap tienen prioridad funcional. Inicio, Dashboard y Personaliza Aurora Glass en menú, rutas existentes.
- Medición local apertura/cierre con diagnóstico existente; sin cookies, telemetría o paquetes nuevos. No hay selección dinámica de efectos por rendimiento; una banda menos en tablet/móvil.
- Pruebas: 81 comprobaciones correctas (parser, gestor simulado y geometría; no DOM real).
418 comprobaciones de Genie y lenguaje local correctas.
224 comprobaciones de capacidad, partículas y enrutamiento correctas.
40 comprobaciones de ciclo de vida de Immersive Sidebar correctas (DOM simulado).
20 comprobaciones de personalización, tema y borrador correctas.. Maven, navegador real, Safari y coste GPU pendientes. No se garantiza fidelidad visual ni bloqueo en navegadores antiguos sin inert.
