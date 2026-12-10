# Sprint 5.1 — Asuras 3.3 RC2: Cuentas y privacidad
RC1 aprobada 54/54, base d41b27b. Se conserva Azoe v0.11 y las funciones aprobadas. No se publica versión estable.
## Cuentas
Se retira la contraseña por defecto de alta. Política compartida de nueva contraseña: mínimo 12 caracteres, máximo 72 bytes UTF-8, no solo espacios. Se valida en servidor al crear, cambiar o restablecer. Los hashes previos no se modifican: el titular puede seguir autenticándose y cambiar su clave. El límite evita truncamiento de BCrypt. No es un sistema de detección de contraseñas comprometidas ni política completa de identidad. Formularios indican límites y conservan mensajes de error.
## Acceso
| Recurso | Empleado | Administrador |
|---|---|---|
| Directorio HTML | Nombre, rol y estado actual | Directorio completo |
| Detalle HTML y API por ID | Solo propio | Cualquier cuenta |
| API lista/buscar por correo | No | Sí |
| API historial estado por usuario | Solo propio | Sí |
| API historial global/por ID de evento | No | Sí |
| API cambio de clave | Configuración personal (filtro existente) | Solo propia; para terceros, restablecimiento verificado |
La reducción de campos se realiza también en el modelo del servidor, no solo CSS. La comprobación se hace antes de consultar el registro ajeno. Se conserva el directorio básico para operación interna; confirmar su necesidad. No se restringen todavía fotos compartidas ni restauraciones por registro sin decidir modelo de acceso. Se retiran impresiones de depuración identificadas.
## Privacidad y tratamiento
Inventario de trabajo, no política legal definitiva: cuentas (nombre, identificación, correo, rol, hash), datos de contacto de clientes/proveedores, registros comerciales y fotos de restauraciones/perfil. Finalidades previstas: gestión interna, autenticación, trazabilidad y servicio. Almacenamiento de sesión: JSESSIONID y mecanismos CSRF; preferencias en base de datos, Continuity y avisos temporales en almacenamiento del navegador. Revisar inventario real de cookies y terceros en navegador; no se incorpora analítica nueva. Identificar responsable real, contacto, finalidades, base de tratamiento, conservación, derechos, encargados y avisos/consentimientos aplicables antes de publicación. No inventar datos legales ni publicar políticas genéricas como garantía. Las páginas legales finales requieren estos datos y revisión aplicable.
## Validación
Ejecutar node tests/run-all.cjs y mvn clean verify contra BD de prueba. Pruebas nuevas de autorización antes de DAO y límites UTF-8. Probar alta sin clave, corta, válida; cambio propio; reset administrativo; directorio, acceso directo a detalle y API ajena, sesión revocada. Mantener recuperación y módulos. No enviar credenciales ni datos personales en reportes. El perfil release, HTTPS, SCA, datos históricos, backups y rollback siguen pendientes de evidencia real. Sin cambios de esquema, merge o despliegue.

## Evidencia de esta entrega
- 22/22 comprobaciones del contrato RC1 adaptado a RC2 ejecutadas en V8 con adaptadores Node; 16/16 comprobaciones de la clase PoliticaContrasena aislada, compilada y ejecutada con javac/java (incluidos límites UTF-8 y caracteres suplementarios). No equivalen a compilación de Spring ni a ejecución completa de las suites.
- Añadidas AccesoCuentaTest y PoliticaCuentaServiceTest para autorización, validación antes de operaciones, hash en alta, cambio con clave actual, sin escritura en rechazos. Pendiente Maven local; el entorno de edición no dispone de Maven. También validar interfaz y respuestas HTTP reales. El directorio conserva el estado actual para operación interna, no el historial ajeno. La autorización completa de todos los registros, archivos, el perfil HTTPS, el último administrador y demás bloqueantes continúan pendientes.
