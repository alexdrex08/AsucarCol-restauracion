# Aurora Foundation — Condiciones de salida hacia Release Candidate
Estado de referencia: Aurora Foundation 4.9.6 aprobado por el usuario 42/42 (ajuste visual trasladado a 5.0). RC1 validada funcionalmente 54/54 por el usuario; RC2 en validación. Persisten riesgos de despliegue. Una Release Candidate no equivale a producción.

| Condición | Estado / evidencia necesaria |
|---|---|
| Regresiones JavaScript | Ejecución completa del runner en Node local, sin suites omitidas; conservar resumen y commit. |
| Maven e integración real | BUILD SUCCESS contra base de prueba; validar arranque y módulos comerciales. |
| Dock, recuperación, accesibilidad | Validación Safari iOS real, Chromium y escritorio; teclado, contraste, reducción de movimiento; no afirmar conformidad WCAG sin auditoría. |
| CSRF y autorización | Revisar todas las rutas, métodos y permisos por registro, especialmente recursos históricos y uploads; verificar cuentas revocadas, recuperación y operaciones Azoe. |
| Secretos | Rotar credenciales históricas, revisar ramas/historial, configuración de despliegue y usuario DB de mínimo privilegio. No limpiar historial sin autorización. |
| Dependencias y terceros | Inventario de directas/transitivas y escaneo SCA actualizado (Maven dependency:tree), revisión de CDN, licencias, integraciones y derechos de imágenes; no asumir ausencia de CVE. |
| Datos y archivos | Inventariar SQL y uploads versionados, revisar datos personales, acceso, retención y eliminación, respaldos y restauración. No eliminar ni publicar históricos sin aprobación. |
| Configuración y recuperación operativa | Aislar entornos; reemplazar ddl-auto=update en producción por estrategia de migración revisada; HTTPS, cookies de sesión seguras, políticas de logs, procedimiento seguro de recuperación del último administrador. |
| Privacidad y legal | Identificar responsable, finalidades, mínimos datos, avisos, derechos y canales; verificar legislación aplicable y consentimiento cuando corresponda. Inventariar cookies/analítica y terceros; no inventar razón social o contactos. Términos/cookies/reembolsos según uso real; sistema interno no implica venta pública. |
| Rendimiento | Medir navegador real y coste de revalidación de cuentas en MySQL. No reducir seguridad para optimizar. |
| Publicación | Etiqueta/versión, changelog, backup y rollback probados, revisión del propietario, aprobación explícita antes de merge o despliegue. |

Ninguna casilla se considera cerrada solo por estar documentada. No se añade analítica externa ni se afirma cumplimiento legal o certificación de seguridad. Priorizar bloqueantes según exposición real; no desplegar con credenciales comprometidas o acceso no autorizado conocido.

## RC1 — evidencia y pendientes concretos
- Inventario de referencia: tres SQL versionados, dos JPG bajo uploads; el SQL principal contiene INSERT en tablas de usuario, cliente, correo, teléfono, dirección y otras. No se ha determinado si son datos reales o sintéticos. No reproducir valores ni distribuir el ZIP fuera del equipo autorizado. Revisar y sanear mediante decisión del responsable; no se ha reescrito el historial ni eliminado archivos.
- Se añade perfil release optativo, protección de caché de archivos y exclusión de futuros uploads/backups locales mediante gitignore. No hay HTTPS configurado automáticamente ni autorización por registro completa. Las lecturas de `/api/usuarios` incluyen identificación/correo de usuarios y actualmente admiten cuentas autenticadas: verificar necesidad y política de acceso con el propietario antes de producción. `/uploads/**` exige sesión pero no distingue pertenencia por registro. No se ha endurecido esa matriz sin validar el modelo de trabajo compartido.
- Bootstrap 5.3.3, Font Awesome 6.5.2 y Chart.js 4.4.3 aparecen en referencias CDN inspeccionadas; inventario y revisión integral de terceros/licencias/SRI pendientes. No se afirma que sean versiones actuales o libres de vulnerabilidades.
- Los tests locales previos 23/23 suites y Maven fueron aprobados para 4.9.6; volver a ejecutarlos en RC1. No se ha realizado escaneo SCA ni probado backup/rollback o HTTPS desde aquí. No publicar etiqueta estable ni desplegar hasta cerrar condiciones aplicables.

## RC2
- Se elimina la contraseña inicial predeterminada y se valida toda nueva contraseña en los flujos revisados (12 caracteres como mínimo y 72 bytes UTF-8 como máximo). No se invalidan contraseñas históricas automáticamente. Rotación de credenciales y revisión de cuentas débiles siguen pendientes.
- API de usuarios: lista y correo solo administración; datos por ID, estados y movimientos titular o administración; API de estados, consulta por usuario titular/admin y lectura global/por ID solo administración. Cambio de clave API exige titular (mantiene filtro ADMIN existente; el empleado usa Configuración). El listado HTML normal conserva nombre, rol y estado actual, sin correo/identificación; el detalle de otros usuarios queda reservado al administrador. Validar necesidades del equipo. No se modifica autorización de restauraciones ni archivos históricos por registro.
- 54/54 RC1 incluyen validación funcional y empaquetado local, no certifican perfil HTTPS, respaldo restaurado, SCA ni cumplimiento legal. Azoe permanece v0.11. Pendiente validar RC2.

## RC3 — Aurora Motion
RC2 aprobada funcionalmente 42/42. RC3 introduce únicamente transición de autenticación, estilo de login, tema claro por defecto y aparición de ventanas remotas. Validar el nuevo flujo de autenticación con filtros reales, rechazo de credenciales y CSRF, fallback nativo, sesión y reautenticación. Los bloqueantes de distribución y seguridad anteriores permanecen abiertos.
