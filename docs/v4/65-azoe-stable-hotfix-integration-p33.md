# Sprint 6.5 P3.3 — Integración selectiva de AsurasCol 3.3.2

Base experimental: eb2a382acc53ef70e0ed738f21a2ce7224058e8c.
Fuente estable: cc4e32b61365fd5243f387b2f5fb488f6f5497e7 (3.3.2/Azoe 1.0.2).
El usuario aprobó 29/29 comprobaciones funcionales de 038e3ba, 4/4 visuales de a8653c2 y confirmó el ajuste del texto «Agregar anotación». El informe integrado del commit final indica repositorio limpio antes/después, JS=0, Maven=0, dataAudit=0, strictDataAudit=1, WAR 1088 entradas sin rutas privadas/SQL ni requisitos ausentes, localVerification=true y productionAuthorized=false. La rama stable/3.3 quedó en cc4e32b. No se autoriza producción.

## Alcance trasladado

- Parser de guía individual/contextual y común por lote, antes o después de la observación, preservando texto literal entre comillas. Garantía requiere guía según las reglas existentes; Devuelto Taller admite guía opcional; otros destinos no absorben una guía como observación. Conserva confirmación, cancelación, identidad del actor, límites y revalidación transaccional.
- Anotaciones singulares manuales y por Azoe, explícitas o con SPV activo no bloqueado; confirmación y escritura auditada sin modificar estado/fechas/estadísticas de cambios de estado. Historial distingue notas de cambios; Live Sync notifica la mutación. No incorpora anotaciones por lote.
- Etiquetas de destinos del navbar visibles desde 992px de viewport CSS, con redistribución entre filas; el buscador conserva su modo compacto en tamaños intermedios. Conserva el menú lateral inmersivo, el registro de navegación, Home Workspace y el orden propio de V4 (Dashboard en modo legado).
- Se preservan AzoeIntent, las tarjetas tipadas, caducidades de aclaraciones y selección, cambio de cuenta y bloqueo de referencia de P3/P3.1. No se copia el intérprete de nombres del hotfix, la versión comercial, el encabezado de V3 ni su navegación de enlaces. Sin cambios de rutas, permisos, esquema, endpoints nuevos o servicios externos. El catálogo de capacidades de Azoe 2 continúa como contrato de planificación; la incorporación de escrituras sobre conjuntos y accesos de 6.7 sigue pendiente.

## Evidencia y puerta de validación

- 71 comprobaciones Java puras de guía compuesta/contextual y anotación y 178 de intención y lenguaje, ejecutadas contra los archivos de esta entrega.
- 57 suites JS (incluye nueva regresión de anotación y guía manual). DOM/red simulados y comprobaciones estáticas; no equivale a una prueba visual real. Se conserva la cobertura previa de tarjetas, búsqueda global, navegación y privacidad.
- Maven completo, LAB, flujos reales y verificación visual pendientes. La versión de la rama experimental no se modifica en esta entrega. P4 Quality & Regression solo después de aprobación del gate P3.3.

## Validación para LAB

1. Confirmar rama/commit y lanzar todas las suites JS y Maven.
2. Verificar búsquedas «Ubica a Héctor» y «Ubica Héctor» (aclaración) y «Ubica cliente Héctor» (directa); confirmar que el referente SPV bloqueado no se reutiliza tras búsqueda fallida o cancelada.
3. Probar transición individual y por lote a Garantía, con guía antes/después de observación, vista previa, guía nueva, igual, diferente, cancelación y texto entrecomillado. Verificar Devuelto Taller con/sin guía, y rechazo de guía en Tienda sin escrituras.
4. Registrar anotaciones manuales y con Azoe, consecutivas, confirmación/cancelación, historial, Live Sync, fechas y estadísticas sin cambios de estado.
5. Verificar navbar con etiquetas en escritorio, menú móvil, búsqueda global, Home Workspace, Dock, ventanas y borradores.
