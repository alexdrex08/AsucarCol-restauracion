# Sprint 6.1 P6 — Aurora Navigation Quality & Regression
Base 9b06338. El usuario confirma 42/42 suites, Maven y LAB, foco limpio y funcionalidad sin regresiones; jerarquía visual parcialmente aprobada, hover rechazado. Autoriza continuar a P6 después de retirar el hover y diferir el refinamiento visual. No equivale a aprobación de P5.2 en su totalidad.

## Alcance de implementación
- Retirar el hover de escala y desplazamiento de vecinos en Aurora Search, incluida respuesta automática al puntero; conservar los keyframes originales de entrada y cierre P5.1, focus accesible y Cristal Sense. Feedback solo al pulsar (escala .99, transición 180 ms). Nada cambia en las consultas ni las guardas.
- NAV-P4-04 / AGB-REF-001: deuda visual no bloqueante de jerarquía de materiales Search para Sprint 6.4. No reintroducir hover animado sin aprobación. Conservar referencia Home 31 y las reglas de layout en 12/17.
- Suite nueva `tests/aurora-navigation-integration.test.cjs`: ejecuta módulos reales Registry, Core (clasificador), Search y Azoe Navigation juntos con DOM, Shield y dispatch simulados. Comprueba selección autorizada por menú, coincidencia de rutas, contexto anidado, revalidación de acceso, guardas de diálogo/borrador/operación, consultas explícitas, cancelación, carreras entre consultas y entre cierre/reapertura, cambio de cuenta y scope, resultados mínimos/tipados, errores y límite. No comprueba autorización real del servidor ni simula éxito de Maven.
- Sin escrituras en registros, DB, dependencias, política legal, Home, Workspace o rama estable. Sin tag ni despliegue.
 
## Evidencia técnica obtenida
Node v24.24.0, archivos de las suites y dependencias recuperados de la rama exacta base y cambios P6 aplicados en copia de trabajo aislada; no es una clonación íntegra ni instancia LAB.
- 43/43 suites de JavaScript mediante `node tests/run-all.cjs`.
- Nueva suite de integración: 55 comprobaciones correctas.
- Search Refinement: 2841 comprobaciones de contrato/contraste calculado; Search Motion: 26 correctas.
- Maven, navegador real, base de datos, medidas PC/iOS y comparación de rendimiento siguen pendientes en LAB. No afirmar seguridad de producción, WCAG ni aprobación funcional en nuevo commit hasta validación del usuario.

## Matriz de salida (06, N01–N16)
| Casos | Evidencia automática local y límite | Validación LAB |
|---|---|---|
| N01–N04 | Registry, Core, Experience, P6 integración: rutas tipadas, menú vigente, contexto, bloqueo de enlaces inválidos; no verifica servidor real | Roles admin/normal; enlace directo denegado; sidebar/navbar/Search/Azoe llegan al mismo lugar |
| N05–N08 | Core, drafts, continuity, workspace/limits: fixtures; P6 delega guardas | Atrás/adelante, refresco, cancelar/aceptar edición, fotos/carritos, guardado éxito/fallo, ventanas/Dock |
| N09–N10 | Core/recovery, Search Motion y P6 integración: abortos, generación, cuenta/scope, errores | Conexión offline/HTTP, sesión caducada y navegación rápida con vista coherente |
| N11–N13 | Global/Record Search y P6: consultas explícitas, validación, límite, control de errores y stale; no certifica autorización/persistencia servidor | Buscar destinos/alias, SPV completo/últimos 4, cliente por documento/nombre, coincidencias, vacío y error; sin datos innecesarios ni escrituras |
| N14 | Contratos CSS, safe-area, mobile Dock, Search Refinement/Motion: no navegador | PC/iOS, claro/oscuro, focus, Tab/flechas/Enter/Escape, zoom, viewport/teclado, hover eliminado |
| N15 | Azoe bridge, navigation, remote, trato, UI y P6: guardas y precedencia simulada | Navegación y flujos comerciales reales con datos sintéticos, SPV/PSV y confirmaciones |
| N16 | Aurora Performance/Visual Performance: métricas locales y contratos; no medición de hardware | Comparación reproducible y registro de muestras; no imponer umbral arbitrario |

## Procedimiento reproducible en LAB (sin modificar WORK)
1. Confirmar gate 07: rama y commit exactos; BD de prueba, usuario limitado y uploads aislados; no exponer secretos ni activar túneles WORK. Guardar cambios locales antes de actualizar; no reset destructivo.
2. Desde la raíz ejecutar `node tests/run-all.cjs` (43 suites). Desde asurasCol ejecutar `mvn test` con configuración LAB efectiva. Arrancar con el procedimiento LAB ya aprobado. El verificador RC4 integrado `node tests/release-verify.cjs --confirm-test-db` es adicional y solo tras confirmar aislamiento; no autoriza producción.
3. En PC y, si disponible, iPhone/iPad realizar la matriz. Probar cambio de consulta antes de respuesta, cierre/reapertura y sesión sin datos reales. Verificar no aparecen tarjetas hover ni se desplazan vecinas; entrada/salida de P5.1 permanece.
4. Para medir N16 en el mismo equipo, navegador, datos sintéticos, red y viewport: ejecutar el mismo recorrido (Inicio → Restauraciones → Clientes → Marcaciones → Reportes), misma cantidad de repeticiones (propuesta 5 ciclos después de calentamiento), 3.3.1 y 6.1 en instancias LAB independientes. Registrar mediana y máximo de duraciones de cada recorrido mediante herramientas Performance del navegador, solicitudes/errores en Network, y si disponible `AuroraPerformance.diagnostics().timing.navigation` (count, meanMs, p95Ms, maxMs). No almacenar URL de registros, nombres o contenido. No comparar valores de dispositivos diferentes ni convertir mediciones sintéticas en garantía de fluidez real. Si no es viable, indicar pendiente N16 y acordar deuda/seguimiento en 6.9; no inventar resultados.
5. Reportar errores con paso, expectativa, resultado, commit y datos sintéticos. Preservar 3.3.1 y una reversión no destructiva (retroceso solo en LAB). Al aprobar P6, pasar a 6.2 según alcance original. Si hay fallas materiales de seguridad o pérdida de datos, detener gate.

## Informe de validación P6 (LAB)
- [ ] Commit y 43/43 suites JS.
- [ ] Maven test y arranque LAB, con BD y uploads aislados.
- [ ] Navbar/sidebar y buscador ofrecen destinos autorizados admin/usuario normal.
- [ ] Acceso directo no autorizado mantiene protección backend.
- [ ] Los cuatro orígenes de navegación llegan al destino esperado.
- [ ] Atrás/adelante, recarga y enlace directo preservan la vista correcta.
- [ ] Cancelar salida con borrador conserva datos; aceptar navega una vez.
- [ ] Flujos de fotos/carritos y guardado éxito/fallo mantienen guardas.
- [ ] Workspace, ventanas, Dock y recuperación siguen funcionando.
- [ ] Navegación rápida y fallos de conexión no confirman vistas incorrectas.
- [ ] Búsqueda local y búsqueda comercial conservan resultados correctos.
- [ ] Consultas inválidas, ambigüedad y coincidencia múltiple conservan protecciones.
- [ ] Cambio de consulta, cierre/reapertura y sesión invalidan resultados anteriores.
- [ ] Datos mínimos, documentos enmascarados y ausencia de escrituras involuntarias.
- [ ] Hover eliminado; entrada/salida suave P5.1 y Cristal Sense se conservan.
- [ ] PC/móvil, temas, safe area, zoom, teclado y foco siguen operativos.
- [ ] Azoe navegación y operaciones conservan prioridad/confirmaciones.
- [ ] Medición N16 realizada o pendiente explícita documentada (sin afirmar rendimiento no medido).
- [ ] Deuda visual NAV-P4-04 para 6.4 confirmada, no bloquea avance funcional.
- [ ] Se aprueba cierre 6.1 y apertura de 6.2.


## Aprobación del usuario
Commit 9becc18, progreso 20/20, sin observaciones. Usuario confirma las 43 suites, Maven/LAB, permisos, todas las rutas, integridad de formularios, Workspace/Azoe, Search, hover retirado y experiencia móvil. N16 marcado como realizado o pendiente; no hay valores concretos adjuntos, por lo que la medición comparable queda como seguimiento de 6.9. 6.1 aprobada para continuar, no se autoriza producción. Ver 34. Rama 6.2 nace del commit aprobado, preservando la rama 6.1.
