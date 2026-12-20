# Sprint 6.3 P5 — Aurora Workspace Quality & Regression

P4.8 (6857a56), Aurora Custom Shortcuts, aprobado 18/18 por informe de usuario del 2026-12-20. El cierre de 6.3 queda pendiente del informe P5. No se añade un efecto visual, widget comercial ni dependencia en un parche de calidad.

## Correcciones de integración
- Un guardado de Home confirmado notifica a la vista operativa montada sin transmitir datos del usuario. Inicio y Marcaciones recargan la revisión compartida si están en reposo; no se destruye una edición activa. Al aplicar tras un guardado de Home, se recarga y se rebasa el borrador únicamente si la distribución operativa realmente no cambió. Si sí cambió, se conserva la nueva versión sin sobreescribirla; un fallo de lectura exige reconciliación manual. Cancelar recarga sin escribir. La guarda de salida cubre también la reconciliación en curso. Si otra sesión modifica la revisión después de verificar, el CAS del servidor sigue siendo decisivo.
- El cliente comprueba el agregado entero de una escritura confirmada: geometría solicitada, favoritos, vínculos y otras superficies intactas salvo rebase de revisión. Rechaza confirmaciones incompletas o alteradas; no reintenta automáticamente. Rechaza también un valor nulo explícito de vínculos, UUID no textual y metadatos de accesos fuera del límite.
- No cambia el esquema ni el formato persistido, los permisos de navegación, los datos comerciales ni la rama estable.

## Evidencia en el entorno de edición
- 2.802 comprobaciones nuevas de catálogo, proyección sin pérdida y colisiones, tablero mixto, multipart sintético, coherencia de agregado, recuperación y cuenta.
- 504 Home Workspace, 51 Operational Layout, 67 Layout Preferences; 54/54 suites JS. Son geometría, DOM y transporte simulados, no certificación de navegador o medición de rendimiento.
- Ampliada AuroraLayoutMysqlTest existente: foto, favoritos, vínculos y dos vistas en la misma revisión agregada; aislamiento de cuentas, conflicto, rollback de sustitución foto/vínculo y limpieza global. Se ejecuta exclusivamente si ASURAS_LAYOUT_TEST_DB_URL apunta al esquema local vacío asuras_layout_test; no tocar LAB o producción. Maven/JDK de compilación, MySQL y dispositivos físicos no están disponibles en el entorno de edición.

## Gate local
Actualizar rama y ejecutar node tests/run-all.cjs, mvn clean test con configuración de MySQL de pruebas y arranque LAB aislado. Confirmar cinco superficies, conflicto y rollback, Home→Inicio/Marcaciones sin recarga manual, guardado/cancelación y protecciones, navegación y Azoe, pantallas táctiles, teclado/temas, ausencia de regresiones. Sin cifras de frame time o carga reales, las mediciones de rendimiento siguen pendientes de 6.9; el pulido visual pendiente (NAV-P4-04 y AGB-REF-001) continúa en 6.4. No certificar producción.

Tras aprobación P5: abrir Sprint 6.4 Aurora Refinement (revisión visual, móvil, continuidad, accesibilidad y NOV-001). Posteriormente 6.5–6.8 Azoe 2: consultas por nombres parciales/ambigüedad, anotaciones de historial sin cambiar el estado efectivo y accesos personalizados creados por Azoe con confirmación.
