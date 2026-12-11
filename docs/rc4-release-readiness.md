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

## P1 — primera entrega de seguridad y permisos (10/12/2026)
Se revisaron las dos cadenas SecurityConfig y MarcacionSecurityConfig, controladores de cuentas, restauraciones, clientes, inventario, ventas, reportes, pedidos, marcaciones, Azoe y catálogos seleccionados; además, la escritura y entrega de fotos. No equivale a auditoría exhaustiva de cada servicio, DTO o método.
### Cambios
- Identidad de la sesión obligatoria en POST de venta, movimiento de inventario, generación de reporte y alta de producto REST. ID omitido se completa con titular; ID distinto se rechaza antes de invocar servicio, incluso ADMIN. La creación de producto sigue reservada a ADMIN. No se modifican servicios internos ni registros históricos.
- Lecturas /uploads/** solo para perfil o restauracion, nombre simple JPEG/PNG y referencia actual en Usuario.fotoPerfil o FotoRestauracion.urlFoto. El recurso debe resolver a su ruta real dentro del directorio configurado; no se sirven archivos arbitrarios o huérfanos. Se conserva el uso compartido de las fotos referenciadas entre cuentas autenticadas, incluido el historial de restauraciones. No elimina archivos del disco, ni restringe por propietario o tienda. Fotos antiguas con otros formatos/rutas o nombres deben inventariarse antes de publicar. Cache privada no-store y sin caché de resolución.
- Mutaciones POST/PUT/PATCH/DELETE de siete catálogos globales (categorías, tipos de movimientos, estados de pedidos, tipos de correo/dirección/teléfono/proyección) reservadas a ADMIN; lectura autenticada. Decisión de mínimo privilegio propuesta para validación funcional, no regla previamente aprobada. No afecta la creación operativa de pedidos, clientes, ventas, restauraciones o marcaciones.
### Matriz inicial
| Recurso | Lectura | Escritura |
|---|---|---|
| Cuentas e historial privado | titular/admin (RC2); directorio mínimo compartido | admin; clave propia |
| Fotos perfil | sesión + referencia actual | titular/admin |
| Fotos restauración | sesión + referencia histórica registrada | sesión, reglas existentes |
| Restauraciones y clientes | sesión, compartido actual | sesión, reglas existentes; borrar cliente admin |
| Ventas/movimiento/reportes | sesión, compartido actual | sesión + actor real |
| Productos | sesión | admin + actor real en alta |
| Marcaciones | sesión | sesión + actor real; presupuesto admin |
| Azoe | sesión, contexto de la cuenta | sesión, confirmaciones y revalidación existentes |
| Catálogos seleccionados | sesión | admin |
| Pedidos | sesión | sesión, reglas actuales |
| Debug y generación manual de alertas inventario | sin GET mutante | admin y CSRF |
### Pendientes
Confirmar si el equipo necesita acceso compartido a clientes, ventas, reportes y fotos o aislamiento por tienda/registro; no inferir propiedad a partir del usuario creador. Evaluar políticas de eliminación de fotos, DTO de contacto, otras APIs de mantenimiento, catálogos/filtros restantes, recuperación del último admin y permisos de diagnósticos en release. Los datos existentes, credenciales y SCA continúan en P2/P3. No ejecutar pruebas con registros reales.
### Evidencia
IdentidadOperadorTest y AuroraShieldSecurityTest incluyen regresiones de identidad ajena, catálogo, archivos no referenciados, revocación de referencia, lectura permitida, login, CSRF y caché. Tests escritos y revisados estáticamente; Maven y runner completos pendientes de ejecución local. No se afirma que el build haya pasado. Sin merge, despliegue o versionado estable.

## Aceptación P1 — 10/12/2026
Commit 175475638cdee2a804688ab39cbc8eeba2946a2e aprobado por el usuario 35/35 (Maven clean verify, todas las suites JS, identidad, fotos, roles y regresión). No certifica todos los permisos ni autoriza distribución.

## P2 — Data Integrity & Credentials
- Inventario remoto de la base P1: tres SQL, dos con inserciones, uno con tablas de usuarios, clientes, contactos, restauraciones y otras; dos fotos versionadas. No se reproducen valores ni se clasifica su autenticidad sin el responsable. El historial de application.properties en la rama P1 contiene diez revisiones inspeccionadas, cuatro con valores literales de URL, usuario y contraseña; configuración actual externalizada. Se consideran potencialmente comprometidas hasta verificar rotación y revocación. No se ha probado que sigan activas.
- Nuevo auditor local de índice Git y revisiones alcanzables de archivos application*.properties actualmente conocidos (incluida la ruta principal aun si se borra). Inspecciona SQL por patrones, cuenta archivos privados, detecta referencias de conexión no conformes, historial superficial o truncado. No muestra valores, registros ni nombres de archivos privados; no ejecuta SQL ni cambia archivos. --strict bloquea ante hallazgos; no se suprimen por aprobación funcional. Límite 500 revisiones por configuración. No escanea todos los tipos de secretos, rutas históricas renombradas, reflogs o referencias no descargadas.
- Gitignore ampliado para futuros archivos de runtime, copias comprimidas y llaves/certificados potencialmente privados. No afecta archivos ya versionados. No se han eliminado datos, cambiado usuarios DB, reescrito historial ni generado dumps.
- Pruebas nuevas: 18 comprobaciones ejecutadas con Node y Git reales en repositorio temporal sintético (incluye valor literal, referencia segura, histórico, archivo huérfano de privacidad, índice, eliminación de configuración y límite). Los blobs publicados coinciden con los probados localmente. Runner global y Maven pendientes de ejecución sobre copia del proyecto. Véase docs/rc4-p2-data-runbook.md.

## Aceptación P2 — 27/27
El usuario confirma compilación, Maven, suites JS, auditoría y regresiones correctas en ad2d3dd. Instancia MySQL exclusivamente local de pruebas y datos expuestos ficticios. Se conservan históricos; no se reescribe Git. No se infiere que claves históricas estén revocadas: no reutilizar, verificar aislamiento y emplear credenciales nuevas independientes para producción. El modo estricto conserva hallazgos.

## P3 — Privacy & Deployment
Cuatro páginas legales preliminares públicas GET/HEAD. Contacto/suscripción suspendido hasta autorización verificable. Footer sin afirmaciones comerciales ni redes sin destino. Se retira Recordarme no implementado. Avisos de minimización en clientes, proveedores, usuarios y restauraciones; no prueban consentimiento del titular. Etiquetas de campos principales. Referrer-Policy no-referrer en ambas cadenas. SRI en referencias conocidas de Bootstrap y Font Awesome de login y recuperación; Chart.js pendiente. No se añade analítica ni banner ficticio. Ver docs/rc4-p3-privacy-deployment.md. Pruebas nuevas de contrato y filtros escritas; ejecución Maven y suites locales pendiente. Sin cambios BD ni publicación estable.

## P3.1 — legal theme, navigation and restoration privacy
Validación P3 comunicada por el usuario: 33/36, commit 57a3cdb. Maven y suites JS correctas. Pendientes: tema legal no sigue cuenta, aviso restauraciones no visible y proveedores no se usa en esta instalación. El usuario observó que desde sesión autenticada solo podía volver por navegador o ir al login. No se aprueba P3 todavía. Se conserva el módulo proveedores y se clasifica su validación funcional como no aplicable para esta instalación (no se afirma que haya pasado); su aviso permanece. Las cuatro páginas usan temaAurora (preferencia cuenta, claro/oscuro explícito) con fallback a dispositivo para invitados. Botón superior e inferior a /principal para sesión válida y /auth/login para invitados; sin logout ni nueva autenticación intencionada. Retorno al panel, no necesariamente a la vista exacta de origen. Los avisos se colocan dentro de la sección Cliente en creación y antes del selector en gestión de estado, con etiquetas explícitas de comentario/fotos. Sin cambios de esquema, permisos, Azoe o servicios comerciales. Pruebas de contrato ampliadas, Maven/runner y comportamiento real pendientes de revalidación. 

## Aceptación P3.1 y P3
Commit b249e60 aprobado 18/18 por el usuario; P3 funcionalmente aprobado, 33/36 inicial con dos correcciones verificadas y proveedores no aplicable (no prueba pasada). No certifica SCA, WCAG, HTTPS ni cumplimiento legal. P4 inicia sobre esta base.

## P4 — Release Verification
Se agrega verificador integrado local con confirmación explícita de entorno de pruebas, suites JS, auditorías de datos, Maven clean verify, comprobación de commit/árbol limpio e inventario de nombres de entradas WAR; resumen sin valores sensibles. No interpreta históricos ficticios como bloqueo funcional local ni oculta advertencias. No autoriza producción. Procedimiento de mediciones reales, recuperación aislada y condiciones de salida en docs/rc4-p4-verification.md. Pruebas nuevas de contrato escritas, ejecución local pendiente. Sin cambios de aplicación, versión Azoe, esquema, merge ni despliegue.

## Aceptación P4 — 11/12/2026
El usuario reportó 41/41 en c468965: 20 comprobaciones nuevas, suites JS, Maven, verificador integrado y WAR correctos, localVerification true. También aprobó regresiones Aurora, Azoe v0.11, clientes, restauraciones, marcaciones, exportaciones, autenticación, seguridad, privacidad y estabilidad. La primera ejecución se detuvo con cleanBefore false por CSS Tailwind generado modificado; se indicó respaldarlo con stash limitado al archivo. No se confirma eliminación de stash ni publicación de package-lock.json no versionado. No alterar cambios locales del usuario.
Mediciones de usuario en Brave (segundos, tres observaciones, precisión indicada por el usuario):
| Operación | Muestras | Mediana | Máximo |
|---|---|---:|---:|
| Login | 1, 1, 1 | 1 | 1 |
| Listado restauraciones | 1, 1, 2 | 1 | 2 |
| Ventana Aurora | 3, 2, 1 | 2 | 3 |
| Consulta Azoe | 1, 1, 1 | 1 | 1 |
| Exportación marcaciones | 2, 1, 1 | 1 | 2 |
No hay dispositivo, red, tamaño del dataset o medición instrumentada informados; referencia orientativa local, no SLA. No se recibieron resultados de backup/restore, SCA, revisión integral de licencias, HTTPS ni validación legal de producción. RC4 queda validado funcionalmente en entorno local, no autorizado para producción pública.
