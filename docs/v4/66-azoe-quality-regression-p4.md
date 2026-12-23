# Sprint 6.5 P4 — Azoe Quality & Regression

Base: 7dbbe440a15077694ea10a0cf44c6f162dbe3c5b.
El usuario aprobó P3.3 con 27/27, 57 suites JS, Maven y LAB conformes. Rama de desarrollo: beta-4/sprint-6.5-azoe-intelligence. Stable/3.3 (cc4e32b) permanece independiente.

## Correcciones de cierre
- Continuity distingue revocación sin recuperación (logout o pérdida de permisos) de expiración con checkpoint de ventanas permitido. La notificación de revocación es idempotente. Core detiene navegación parcial, peticiones de ventanas y Live Sync ante esa notificación; no se restaura contexto de otro login.
- Azoe invalida la conversación montada al revocar o cambiar el ámbito de login: cancela la petición cuando AbortController está disponible, elimina respuesta, sugerencias, borradores de chat y token de confirmación local; no emite Live Sync por una respuesta tardía ni permite reabrir el asistente en ese documento. HTTP 401/403 en Azoe obliga a recargar/autenticarse. Una petición ya recibida por el servidor puede haber finalizado: cancelar el transporte no revierte datos; comprobar el registro antes de reintentar. No se reenvían escrituras automáticamente.
- Una búsqueda de SPV o documento fallida/ambigua bloquea el referente anterior en el servicio; la guarda de anotación explícita evita heredar una referencia fallida. Se conserva la selección válida al confirmar una tarjeta de un SPV exacto; ante bloqueo pedir SPV explícito de nuevo.
- En ventanas, no usar el SPV anterior para referencias implícitas mientras el contexto esté bloqueado. Las opciones de selección duran cinco minutos y el servidor vuelve a comprobar código e ID al elegir una coincidencia. Ignorar respuestas de búsquedas remotas iniciadas antes de un reset o cambio de sesión.
- Caducidad de aclaraciones numéricas en servidor y conversación reabierta; cambio de cuenta elimina además el alias anterior. Las reglas existentes de confirmación de escrituras, guía, anotaciones y cancelación se mantienen.

No se crean nuevas capacidades de negocio, dependencias, integraciones externas, endpoints, migraciones ni cambios de interfaz comercial. No se modifica la versión estable ni se autoriza producción. Este cierre no sustituye la evaluación integral de permisos, carga, accesibilidad y recuperación de 6.8–6.9.

## Evidencia
- tests/azoe-quality.test.cjs: 22 comprobaciones de sesión, red, UI, selección, reinicio y revocación mediante DOM/servicios simulados; regresión global 58/58 suites JS.
- Java puro: 71 guía/anotación, 178 intención/lenguaje y 251 contrato de capacidades (500 comprobaciones). AzoeConversacionReliabilityTest amplía cobertura para SPV fallido, bloqueo independiente del cliente, caducidad y cambio de cuenta. Maven no disponible en el entorno de edición, ejecución completa y LAB pendientes.
- Sin pruebas manuales de navegador real en el entorno de edición.

## Gate LAB
1. Verificar commit, las 58 suites JS y Maven (incluido AzoeConversacionReliabilityTest); arrancar LAB aislado.
2. Consultar SPV válido, luego uno inexistente; pedir «abre su historial», «cambia su estado a tienda» o «anota ...». No abrir ni modificar el anterior. Repetir con búsqueda de cliente ambigua y con cancelación de selección. Volver a consultar explícitamente un SPV válido para reanudar.
3. Con coincidencias de sufijo, verificar selección válida, cancelación y caducidad de cinco minutos. Probar aclaración numérica sin resolver y reabrir chat después de cinco minutos; no actuar sobre referencia caducada.
4. Preparar una operación sin confirmarla y cerrar sesión desde otra pestaña; chat, token y referencia anterior dejan de estar disponibles. Abrir una sesión nueva: no hereda conversación ni alias de otra cuenta. Verificar también respuestas tardías en las pruebas simuladas. No probar escrituras reales fuera de LAB.
5. Confirmar cancelación, expiración/reutilización de tokens, ausencia de reenvío y avisos ante conexión interrumpida; revisar el estado persistido si se interrumpió una confirmación.
6. Regresión: lenguaje de nombres, consulta y navegación, Garantía/Devuelto Taller, guía separada, anotaciones, Live Sync, navbar escritorio/móvil, Home Workspace, Dock y borradores.
7. Al aprobar todo, cerrar 6.5 y retomar 6.6 (consultas avanzadas y contexto de conjuntos, con alcance de página/total, inclusiones/exclusiones explícitas). Operaciones confirmadas sobre conjuntos y accesos autorizados pertenecen a 6.7; no anticiparlos.
