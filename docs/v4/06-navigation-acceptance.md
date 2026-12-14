# P3 — matriz de aceptación propuesta
Aprobación P3 es documental; las pruebas siguientes son criterios de 6.1, NO ejecutadas.
| Caso | Requisito | Evidencia esperada |
|---|---|---|
| N01 | NAV-001 | ID y ruta resueltos de catálogo, mismos permisos y contexto path |
| N02 | NAV-001/SEC-001 | URL externa, credenciales, ruta/param inválido rechazados |
| N03 | NAV-001/SEC-001 | admin/no-admin: menú y búsqueda sin filtración; petición directa revalida |
| N04 | NAV-002 | origen sidebar/navbar/buscador/Azoe produce mismo destino |
| N05 | NAV-002 | atrás/adelante, enlace directo, refresco, ruta repetida sin historial duplicado |
| N06 | NAV-002 | cambios sin guardar: cancelar conserva datos y destino; aceptar navega una vez |
| N07 | NAV-002 | fotos/carritos, guardado éxito/fallo, confirmaciones y fallback de hotfix |
| N08 | NAV-002 | ventanas/dock/recuperación en rutas compatibles; avisar si se perderían |
| N09 | NAV-002 | error HTTP/red conserva vista; sesión revocada invalida contexto; no anuncio falso de éxito |
| N10 | NAV-002/PERF-001 | navegación rápida consecutiva: solo última solicitud confirma |
| N11 | NAV-003 | buscar destinos por etiqueta/alias y resultados de restauración/cliente con autorización |
| N12 | NAV-003 | número ambiguo, coincidencias múltiples, vacío, error, fecha/otro, seleccionar no escribe |
| N13 | NAV-003/SEC-002 | resultado mínimo, sin datos sensibles en logs/storage, sesión caducada cancela |
| N14 | NAV-002/ACC-001 | móvil iOS/PC, safe area, dropdown capa superior, Dock, foco, Escape/teclado y zoom |
| N15 | AZO-005/NAV-002 | prioridad de flujo pendiente; SPV/PSV, selección y corrección no regresan |
| N16 | PERF-001 | medir misma carga/ambiente 3.3.1 vs 6.1; mediana/máximo, errores, solicitudes |
Regresión: ejecutar tests/aurora-core.test.cjs, tests/azoe-navigation.test.cjs, tests/aurora-workspace.test.cjs, tests/aurora-workspace-limits.test.cjs, tests/hotfix-3.3.1.test.cjs y todas las suites mediante verificador. Maven en LAB; navegador real PC/iOS. No declarar conformidad WCAG o seguridad pública por estos resultados.
P3 aprobación documental: 1 catálogo/agrupación; 2 inicio vs dashboard; 3 buscador y privacidad; 4 historial/fallback; 5 protección borradores; 6 continuidad ventanas; 7 integración Azoe; 8 fases 6.1; 9 criterios y límites; 10 actualización de rama/archivos. Aislamiento y pruebas integradas se registran aparte, no marcar como realizadas por aprobar P3.
