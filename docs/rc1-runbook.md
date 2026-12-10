# Asuras 3.3 RC1 — Sprint 5.0
Candidata de validación, no estable ni autorizada para producción. Base aprobada 45a0a25 (4.9.6; 42/42). Ajuste Dock: 16px mínimo, área segura +8px, máximo tres pestañas visibles si caben y cinco minimizadas. Azoe v0.11, sin cambio de reglas comerciales.

## 1. Validación de desarrollo
Desde una copia Git en la rama beta-3.3/sprint-5.0-rc1:
```bash
node tests/run-all.cjs
node tests/release-preflight.cjs
cd asurasCol
mvn clean verify
```
Conservar el archivo asuras-local.properties ignorado, base de prueba y directorio de uploads de prueba. No usar registros reales en pruebas que modifican datos. El perfil normal mantiene HTTP local y ddl-auto=update; el comando Maven genera el WAR si supera compilación, pruebas y empaquetado. Registrar versión de Java, Node, Maven, commit y resultado. `mvn dependency:tree` inventaría dependencias, no es un escaneo CVE.

## 2. Perfil HTTPS de staging (optativo, no activado en desarrollo)
El perfil release configura cookie Secure, HttpOnly y SameSite=Lax, validación de esquema sin cambios automáticos, deshabilita inicialización SQL y DevTools, y habilita caché Thymeleaf. Requiere ASURAS_UPLOAD_DIR externo. Verificar propiedades efectivas: archivos locales, entorno y argumentos pueden sobrescribir configuración. TLS, proxy de confianza, firewall, dominio y certificados no están configurados por este perfil. No activarlo en HTTP LAN: la cookie Secure podría impedir iniciar sesión. Usar una instancia aislada con HTTPS real, permisos de DB mínimos y una copia de esquema aprobada.
```bash
# Solo staging HTTPS ya configurado, variables suministradas por el operador.
mvn spring-boot:run -Dspring-boot.run.profiles=release
```
Comprobar Set-Cookie sin copiar su valor, esquema sin mutaciones automáticas, sesión, recuperación, fotos autenticadas con Cache-Control no-store y acceso anónimo denegado. Validar configuración real del proxy/TLS; no inferir que un perfil crea HTTPS. No cambiar producción hasta cerrar condiciones.

## 3. Inventario y bloqueantes
`node tests/release-preflight.cjs` usa git ls-files y lee únicamente SQL, configuración principal y plantillas versionadas para generar conteos y hosts externos, no imprime filas ni credenciales ni nombres de fotos. Inspecciona árbol de trabajo, no historial; no examina todos los tipos de secretos ni dependencias. El modo `--strict` devuelve error si encuentra advertencias conocidas; no es parte del runner normal, pues el árbol contiene históricos pendientes de revisión.
El inventario inicial encontró 3 SQL versionados y 2 JPG de uploads. El SQL principal incluye inserciones en tablas con datos de usuarios y clientes. No se ha verificado si son reales; tratar como potencialmente personales. No divulgar copias. No borrar, reescribir historial ni transferir archivos sin autorización. Revisar además contraseñas históricas, permisos por registro, cuentas, CDN, licencias, cookies y finalidades de tratamiento. Consultar aurora-release-gates.md. No se considera cerrado ningún riesgo solo por añadir gitignore.

## 4. Backup, rollback y verificación
- Antes de cualquier despliegue de prueba, registrar el commit anterior aprobado, guardar una copia coherente de la base de datos y uploads en almacenamiento privado cifrado, con acceso limitado. No añadirla a Git.
- Restaurar el backup en instancia independiente y comprobar conteos y acceso, fotos y operaciones básicas; documentar recuperación y tiempo. No sobrescribir la base activa para probar restauración.
- Si falla RC1, detener la instancia de prueba, volver al artefacto/commit aprobado 45a0a25 sin reset destructivo y usar su configuración compatible. Restaurar datos solo si el responsable confirma necesidad y alcance; no eliminar cambios del usuario.
- No hay migración de esquema RC1, pero el perfil normal previo usa ddl-auto=update. En staging el perfil release falla si el esquema es incompatible; no saltarse validación.
- No se han creado etiquetas, merges o despliegues. La aprobación funcional de RC1 no sustituye autorización de publicación ni cierre de condiciones de seguridad, privacidad, respaldo y despliegue.

## 5. Prueba visual
320–635px CSS: verificar separación visible izquierda, tres pestañas completas cuando caben, mismo ancho con 3/4/5, scroll, foco, rotación, sin superposición con Azoe; escritorio conserva diseño. Recuperación consentida y notificaciones siguen como 4.9.6.

## Parche 1 — directorio temporal de pruebas en Windows
Validación comunicada por el usuario: 79 pruebas Maven, 78 superadas, un fallo de aserción (archivo autenticado esperado 200, recibido 404). Se identificó una causa probable reproducible: TestPropertySourceUtils.addInlinedPropertiesToEnvironment procesa la cadena de configuración como Properties.load, que interpreta las barras invertidas de rutas Windows. Una prueba aislada con Java confirmó la pérdida de separadores y la interpretación de secuencias de escape. Se inyecta el directorio temporal como valor literal mediante MapPropertySource y se comprueba su conservación; el fixture se coloca en una carpeta con espacios. Se mantienen las aserciones de redirección anónima, respuesta autenticada 200, contenido y no-store; se añade 404 para archivo inexistente. No se modifica WebConfig, la configuración productiva ni los permisos. Maven y el resultado HTTP real quedan pendientes de reejecución local; si persiste el 404, revisar el handler y su ubicación efectiva sin exponer archivos reales.
