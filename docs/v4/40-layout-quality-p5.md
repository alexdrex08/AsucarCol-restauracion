# Sprint 6.2 P5 — Aurora Layout Quality, State & Error
Base 0e6fa29 aprobada 6/6 por usuario. Rama beta-4/sprint-6.2-layout. Cierre técnico antes de 6.3, sin demo ni montaje.

## Correcciones
- AuroraWidgetReader valida coherencia del lote además de cada DTO: misma semana entre presupuesto/cumplimiento; hoy pertenece a esa semana; presupuesto ausente/0 no habilita porcentaje; días registrados coherentes con día actual cuando se solicita, incluyendo diferencia explícita de cero y ausencia; tienda sin configurar es condición conjunta. Lote inválido no se monta parcialmente. No cambia cálculo ni endpoint Java.
- Deadline inicial 12000 ms, configurable en createReader (entero 1..60000 ms), abarca respuesta y decodificación JSON. Timeout aborta, descarta datos y entrega error read-timeout con mensaje de reintento; no es polling ni promesa de tiempo de servidor. Ajustar con mediciones LAB en fases posteriores. clear/close, cambio de sesión y reemplazo de consulta terminan espera incluso si un adaptador ignora AbortSignal; generación impide recuperar datos posteriormente. No hay reintento automático ni valor de cero fabricado; refresh explícito recupera tras fallos.
- Mantener reglas P4: CSRF mediante Shield, no-store, scope, datos mínimos, estados diferenciados, persistencia futura separada. No se modifica Java, esquema, seguridad global, head, vistas ni rama estable.

## Pruebas
Suite tests/aurora-layout-quality.test.cjs con módulos P1–P4 y Shield reales (DOM/metas/transporte simulados): catálogo real, add/move/resize/remove, colisiones, rollback de gesto y edición, layout vacío, duplicados, formas, revisión sin persistir, independencia; 2 secuencias iguales de 120 operaciones semilla fija, verificación de cada paso contra P2 y modelo P1, integridad y determinismo. Lotes incoherentes, estados válidos, protección de solicitud Shield, falta CSRF, cambio de cuenta, redirect, stale, timeout de respuesta/JSON, abort sin cooperación, resultado tardío, retry explícito. 1028 comprobaciones nuevas, 48/48 suites JS en Node v24.24.0 (copia aislada). P1 249, P2 712, P3 109 y P4 97 comprobaciones conservadas. No se ejecutó Maven ni navegador real en este entorno; user reporta 7/7 pruebas Java en P4, no equivale a ejecución del nuevo commit. No se afirma rendimiento, certificación accesibilidad o validación HTTP real.

## Gate de cierre
Actualizar commit, node tests/aurora-layout-quality.test.cjs, node tests/run-all.cjs; mvn test y LAB aislado (flag beta usual) y regresión operativa. Aprobación explícita cierra 6.2, sin declarar UI real validada.
Siguiente 6.3 P1: preferencias por cuenta en servidor, revisiones y reset global (12/16/17). Luego P2 edición de vistas gradualmente, P3 Home/widgets, P4 cobertura/launcher/foco/adaptación, P5 regresión integrada. No saltar etapas ni introducir persistencia local como sustituto. Conservar deuda visual NAV-P4-04/AGB-REF-001, referencia Home 31 y estabilidad 3.3.1.


## Aprobación posterior
Usuario confirma 6/6 en 07f32e4: 1028 comprobaciones, 48 suites, Maven/LAB, ausencia de regresión y cierre explícito de 6.2. Validación visual diferida hasta integración. 6.3 parte desde este commit en rama independiente.
