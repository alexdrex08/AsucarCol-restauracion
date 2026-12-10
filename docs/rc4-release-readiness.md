# Sprint 5.3 — RC4 · Release Readiness (inicio)
## Base y aceptación
RC3 commit 9defe44074bf506ba3e977c9380c343f8ff87dd9, aprobado explícitamente por el usuario el 10/12/2026: 39/40. Safe Area 8/8, Canvas 9/10, Tables 9/9, Dashboard 5/5, regresión 8/8. El usuario confirma las pruebas automatizadas sin errores. Deuda visual aceptada: continuidad del degradado de login en orientación vertical en iPhone. No perseguir mediante otro parche RC3. No implica certificación de producción. Azoe v0.11 sin cambios.
## Primera inspección de la base
- SecurityConfig: rutas públicas de autenticación y estáticos; /debug/** y determinadas mutaciones requieren ADMIN; regla general authenticated(). Revisar autorización de cada recurso, no asumir que la sesión implica permiso por registro.
- WebConfig: /uploads/** mapea un directorio externo configurable, con Cache-Control privado y no-store. Sigue pendiente autorización por registro y revisión de archivos compartidos.
- DebugController: POST de verificación manual ejecuta tareas de alertas y vencimientos, protegido por ADMIN según SecurityConfig; evaluar disponibilidad en producción y efectos.
- Árbol Git: tres archivos SQL versionados; inventariar datos sin imprimir registros. No modificar ni eliminar históricos sin decisión del responsable.
- tests/release-preflight.cjs: inventario local de solo lectura, detecta SQL con inserciones, uploads, configuración local versionada, externalización de claves DB y referencias externas HTML. No es SCA ni auditoría de historial. --strict devuelve 1 ante advertencias, 2 si no puede inventariar.
## Validación inicial local
Usar copia aislada de desarrollo, sin datos de producción. Desde raíz:
```sh
node tests/run-all.cjs
node tests/release-preflight.cjs
node tests/release-preflight.cjs --strict
```
Desde asurasCol:
```sh
mvn clean verify
mvn dependency:tree
```
Conservar resumen de resultados, sin publicar credenciales, datos personales ni contenido SQL. Advertencias de inventario son trabajo pendiente, no se deben ocultar para obtener verde.
## Orden de trabajo propuesto
1. Matriz de permisos por ruta/método/rol y recurso, incluyendo uploads, operaciones Azoe, restauraciones, clientes y ventas. Confirmar reglas de trabajo compartido antes de restringir operaciones legítimas.
2. Revisar secretos históricos, datos versionados, rotación y saneamiento autorizado. No reescribir historial ni eliminar datos automáticamente.
3. Evaluar dependencias y CDN, licencias, SCA; configuración HTTPS, cookies, migraciones, copia y restauración verificadas.
4. Identificar responsable del tratamiento y revisar privacidad, minimización, consentimiento cuando corresponda, terceros, accesibilidad, y políticas según uso interno real. No inventar información legal.
5. Regresión integrada, evidencia, changelog y aprobación explícita de publicación. Sin nueva versión estable ni merge a main.
## Estado
Solo inicio documental y revisión estática de archivos seleccionados. No se han ejecutado tests, SCA ni Maven desde el entorno de esta entrega, no se han corregido todavía riesgos de RC4. No modifica aplicación, esquema, roles ni datos. La nomenclatura RC4 Release Readiness es propuesta para organizar las condiciones de salida ya documentadas en aurora-release-gates.md.
