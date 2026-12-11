# RC4 P4 — Release Verification
## Alcance
P1 35/35, P2 27/27, P3 33/36 inicial y P3.1 18/18 aprobados; proveedores no aplicable en la instalación actual. El criterio de P3 de proveedores no se cuenta como prueba pasada. Azoe v0.11. No se publica estable.
## Verificación integrada
Desde raíz, con Git, Node LTS, Maven y JDK en PATH. Verificar manualmente que la configuración efectiva de MySQL y uploads apunta a una instancia aislada de prueba (el flag no valida eso automáticamente).
```sh
node tests/release-verify.test.cjs
node tests/release-verify.cjs --confirm-test-db
```
Exige árbol versionado limpio antes y después y mismo commit; ejecuta suites JS, auditoría de datos normal/estricta, Maven clean verify y lista el WAR con jar tf. Rechaza WAR sin recursos obligatorios, archivos privados o SQL según nombres. Política conservadora: si en una futura versión se incorporan migraciones legítimas, revisar explícitamente ese criterio; no omitirlo silenciosamente. No inspecciona contenido de archivos internos, firmas, JAR anidados ni CVE. No imprime nombres de entradas. El resumen JSON diferencia localVerification y productionAuthorized (siempre false). El modo estricto de auditoría de datos puede devolver 1 por históricos ficticios aceptados para desarrollo; no se cambia el auditor. Salida 1 si verificación falla, 2 por fallo de herramienta o falta de confirmación. No usar en producción.
## Matriz manual
- Navegación escritorio Chromium y Safari iOS real: login, reautenticación, Dock, ventanas, restauraciones, marcaciones, exportaciones; pruebas de teclado, zoom 200%, contraste, reduce motion. Proveedores no aplicable.
- Rendimiento: registrar dispositivo/navegador, red, tamaño de datos ficticios, tres o más mediciones por operación (login, listado restauraciones, abrir ventana, consulta Azoe, exportación). Anotar mediana, máximo y errores; observar Network/Performance y consultas lentas localmente. No declarar SLA ni optimizar desactivando revalidación de sesión. Comparar misma carga y condiciones con base aprobada.
- Recuperación: preparar BD y uploads ficticios en directorio privado fuera de Git, detener escrituras o usar respaldo coherente, respaldar ambos. Restaurar exclusivamente a otra instancia/esquema y carpeta aislados; verificar conteos, fotos, login, operaciones, tiempo de recuperación. No sobrescribir base activa. Registrar resultado y procedimiento de retorno al commit aprobado sin reset destructivo.
- Despliegue real: validar HTTPS, proxy de confianza, cookies, permisos, migraciones y backups, acceso por registro, SCA, terceros/licencias, responsable legal y autorización cuando aplique. Nuevas credenciales independientes. Las políticas preliminares y prueba funcional no equivalen a conformidad jurídica.
## Salida
Entregar resumen del script y checklist manual con resultados reales o pendientes. No compartir logs con datos sensibles. Los puntos de producción no probados siguen abiertos. La aprobación de P4 permite preparar la versión candidata estable para entorno local de pruebas, no desplegar públicamente; publicación, merge y etiqueta requieren aprobación explícita.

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
