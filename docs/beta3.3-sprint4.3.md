# Sprint 4.3 — Azoe Persistent Context (v0.7), primera entrega
Base aprobada 007a5ac. Rama beta-3.3/sprint-4.3. No fusionada.
- Abre ventanas remotas de Marcaciones (7 secciones) y Restauraciones (información, guías e historial por SPV), sin navegar. Identidades por origen y registro, límite global anterior, periodo de Marcaciones vivo o automático del servidor. No se interpretan periodos arbitrarios en estos comandos. Reutiliza formularios y adaptadores; POST tradicional sigue pudiendo recargar.
- Resuelve SPV con GET autenticado /azoe/workspace/spv, no escritura, campos mínimos ID/SPV/estado; máximo 20 coincidencias. Azoe pide elegir si hay ambigüedad. GET HTML no-store, valida identidad/menú y contenido, no ejecuta scripts ni permite rutas arbitrarias. No se modifican servicios de negocio.
- Comandos compuestos hasta 5 objetivos reconocidos, referencia explícita al último SPV, gestión de ventanas remotas, respuestas por resultado; borradores de operaciones y preguntas de fecha pendientes tienen prioridad. Contexto local durante navegación parcial; no persiste tras recarga. No IA externa.
- Immersive Sidebar: barra oculta con CSS estándar y fallback WebKit; desplazamiento nativo intacto; forced colors conserva la barra. No modifica desenfoque.
- Sin nuevas dependencias ni migraciones. Continúan pendientes adaptación de detalle de clientes y formularios complejos, persistencia durante guardado y rediseño integral. Aplicar referencias Modern Web Guidance/Hallmark y conservar identidad visual; no se ejecutó auditoría visual.
- Pruebas en aislamiento JS (DOM/red simulados):
- tests/aurora-persistence.test.cjs: 34 comprobaciones de persistencia correctas (DOM simulado).
- tests/aurora-core.test.cjs: 105 comprobaciones de Aurora Core correctas (DOM, red e historial simulados).
- tests/aurora-sidebar.test.cjs: 60 comprobaciones de ciclo de vida de Immersive Sidebar correctas (DOM simulado).
- tests/azoe-remote.test.cjs: 32 comprobaciones Azoe remoto correctas (servicios simulados).
- Maven y navegador real pendientes; no se declara validado el sprint. Probar con datos de prueba. Recuperación tras recarga reservada a 4.4.
