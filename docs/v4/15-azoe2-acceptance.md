# 6.0 P5 — matriz de aceptación Azoe 2
Estado: criterios futuros, NO pruebas ejecutadas. P5 se valida documentalmente.
| Caso | Requisito | Resultado verificable esperado |
|---|---|---|
| A01 | AZO-001/SEC-001 | Capacidad existe y está autorizada; permiso revocado o ID desconocido bloquea sin filtrar datos |
| A02 | AZO-001/002 | SPV/PSV y documento exacto, número ambiguo, selección múltiple, fecha/otro, conservación de instrucción |
| A03 | AZO-002 | Corrección de frase conserva contexto válido; búsqueda nueva fallida bloquea escritura vieja |
| A04 | AZO-002 | Pronombre ambiguo solicita aclaración; cambio módulo/ventana no confunde registro |
| A05 | AZO-002/SEC-001 | Cancelación, expiración, logout/cambio cuenta y sesión revocada invalidan operaciones |
| A06 | AZO-003 | Recuento real diario, semanal, mensual y anual; límites y zona horaria comprobados |
| A07 | AZO-003 | Comparación con base cero, periodo parcial, vacío vs cero y unidades no mezcladas |
| A08 | AZO-003/SEC-001 | Filtros, paginación, agrupación y exportación coinciden con servicios y permisos |
| A09 | AZO-004 | Resultado tipado textual, ficha, tabla, indicador, comparación; error/empty/blocked explícitos |
| A10 | AZO-004/ACC-001 | Interacción teclado, foco, lectura accesible, contraste, reduce motion; sin HTML arbitrario |
| A11 | AZO-005 | Abrir destino, Home flotante o ventana con resultado verificado; cancelación de borrador no anuncia éxito |
| A12 | AZO-005/LAY-003 | Propuesta de widget dinámica autorizada, espacio/tamaño válido; sin espacio no modifica layout |
| A13 | AZO-005/LAY-004 | Confirmación de preferencia, cancelación, duplicados y aislamiento por cuenta; reset global solo propio |
| A14 | AZO-006 | Vista previa estado/observación literal; sin confirmación, cancelar, permiso denegado o token expirado no escriben |
| A15 | AZO-006 | Token de un solo uso, doble clic, reenvío, cambio concurrente y resultado incierto sin duplicar |
| A16 | AZO-006 | Instrucción compuesta compatible, error de segunda parte, lote vigente y no escritura parcial silenciosa |
| A17 | SEC-001/002 | CSRF, identidad servidor, acceso cruzado, logs y respuestas minimizadas; no ejecución de código/SQL/texto libre |
| A18 | PERF-001 | Consultas repetidas, cancelación de lectura obsoleta, tiempos mediana/máximo y carga bajo escenario comparable |
| A19 | AGB-REF-001/ACC-001 | Respuestas y tarjetas integradas con Aurora, sin movimiento decorativo excesivo, sin interferir Home/Dock |
| A20 | Regresión HF331 | Suite Azoe actual, literal, contexto y permisos + formularios/dropdowns/ventanas; 35/35 histórico no se transfiere automáticamente |
P5 checklist documental: commit y archivos; aprobación 31/31 registrada con deuda visual; inventario y compatibilidad; capacidades y límites por módulo; contexto y ambigüedad; consultas y periodos; respuestas tipadas y accesibilidad; integración Home/Layout; seguridad y confirmación; reparto 6.5–6.8; matriz de pruebas; mantener 3.3.1 estable y pendientes explícitos. La aprobación no implica implementar Azoe 2 ni ejecutar Maven.
