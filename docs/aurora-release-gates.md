# Aurora Foundation — Condiciones de salida hacia Release Candidate
Estado de referencia: 4.9.5 aprobado por el usuario 48/48; 4.9.6 pendiente de validación local. Una Release Candidate no equivale a producción.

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
