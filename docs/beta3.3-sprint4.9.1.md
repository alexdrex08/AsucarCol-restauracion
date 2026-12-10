# Sprint 4.9.1 — Aurora Shield (primera entrega de Foundation)
Base b1c7f2b (Sprint 4.8 aprobado 55/55). Azoe permanece v0.11. Rama aislada.
## Correcciones
- CSRF habilitado para login, logout, debug y APIs migradas /api/restauraciones, /api/usuario y /api/usuarios. Se conserva la protección anterior de Azoe, Marcaciones, exportaciones y Cristal Sense. POST logout nativo, diagnóstico POST con ADMIN, y restricciones ADMIN para escrituras de API de usuarios. Lecturas de API usuarios conservan política anterior hasta revisión de datos.
- Cliente explícito AuroraShield para las escrituras de restauraciones y fotos conocidas; token de sesión generado por Spring, cabecera CSRF, credenciales same-origin, sin reintentos automáticos. Los formularios Thymeleaf de login/logout/debug incluyen token mediante RequestDataValueProcessor. No se modifica fetch global.
- Fotos: eliminación solo titular o ADMIN; carga valida autorización antes de buscar la cuenta, máximo 2 MB, formato real PNG/JPEG, hasta 4096 por lado y 8 MP, re-encode y nombre aleatorio sin extensión controlada por cliente. Los mensajes de error no revelan excepciones y se renderizan como texto. Se elimina interpolación HTML de tipo de restauración.
## Pendientes / límites
- CSRF NO está resuelto globalmente: la cadena heredada tiene una excepción temporal para escrituras no migradas. Revisar formularios dinámicos, APIs restantes, acciones GET con efectos, registro y recuperación de contraseña en siguiente fase. Revisar autorización a nivel de registro, uploads existentes, validaciones de restauración, secretos/configuración y dependencias. No afirmar auditoría integral ni cumplimiento normativo.
- No se cambian reglas de negocio ni efectos visuales. El límite de fotos es una decisión conservadora; fotos SVG/GIF/WebP ya no se aceptan para nuevas cargas de perfil. Archivos históricos no se modifican.
- Pendientes pruebas reales Maven/Spring Security y navegador; las demás áreas Foundation (arquitectura, rendimiento, fiabilidad, calidad y documentación) no se consideran completadas.

## Verificación
- `node tests/aurora-shield.test.cjs`: 20 comprobaciones ejecutadas en V8 con adaptadores URL/Headers y HTTP simulado. Se verifica cabecera, cuerpo intacto, rechazo de origen externo, ausencia de token, 403 y redirecciones, sin reintento. Nuevas pruebas JUnit de imágenes y permisos pendientes Maven.

- `AuroraShieldSecurityTest` prepara las cadenas reales con MVC y endpoints aislados sin DB; casos CSRF, roles, GET de diagnóstico, logout y excepción temporal. Pruebas añadidas, aún no ejecutadas. Se utiliza PathPatternRequestMatcher para que la excepción temporal comparta las reglas de rutas del framework.

## Corrección de inicialización de pruebas
La ejecución local del usuario reportó 69 pruebas, 0 fallos de aserción y 3 errores en `AuroraShieldSecurityTest.setup`: faltaba `ConfiguracionSistemaService` durante la autoinyección de `NovedadesAuthenticationSuccessHandler`. Se importa el handler real y se registran dobles de los servicios de usuarios y configuración como singletons ya construidos antes del refresh. Se mantienen las cadenas de seguridad y todas las aserciones; no se modifican archivos de producción. Pendiente repetir Maven localmente.
