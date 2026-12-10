# Aurora Foundation — Guía técnica y operativa

## Mapa de responsabilidades
| Componente | Propiedad | Contrato |
|---|---|---|
| Aurora Core | Navegación parcial, orígenes remotos, Live Sync | GET autorizado no-store; cancela solicitudes anteriores; preserva formularios protegidos. |
| Aurora Workspace | Ventanas, Dock, geometría | Mueve nodos originales; límites escritorio 3 abiertas, móvil 1, Dock 5 minimizadas. |
| Aurora Floating | Geometría de Azoe y reserva del Dock | Lee viewport y lanzador, no datos comerciales. |
| Aurora Lifecycle | Montaje y destrucción compartidos | Core/Workspace reutilizan efectos; Business/Dashboard solo vistas. |
| Aurora Continuity | Descriptores temporales de ventanas y contexto | Ámbito de cuenta y sesión; recuperación explícita tras reautenticación; no persistir contenido de formularios. |
| Aurora Shield | CSRF, autorización y validaciones | Verificación del servidor; no confiar en el navegador. |
| Aurora Notifications | Avisos temporales | Cola FIFO, 5 s por tarjeta, pausa por foco/hover, texto seguro. Confirmaciones y advertencias persistentes quedan aparte. |
| Aurora Performance | Diagnóstico local | Contadores y últimos 40 tiempos por categoría; no telemetría externa. |
| Azoe | Intérpretes locales y conversación por sesión | Reglas, no IA; vista previa, token único, caducidad y validación de escritura. |
| AzoeEscrituras | Escrituras transaccionales | Revalida identidad, registros y valores; consume token antes de invocar escritura. |

## Guía rápida de usuario
- Ventanas: minimizar al Dock, restaurar desde el icono, cerrar para devolver al apartado. En móvil deslizar el Dock para llegar a las otras pestañas; su capacidad no cambia al cambiar ancho de pantalla.
- Notificaciones: X aplica Bubble Pop; salida automática por orden de llegada; no confundir aviso con confirmación de escritura.
- Azoe: consultar SPV completo o cuatro cifras, elegir coincidencias, revisar observaciones y confirmar o cancelar. Ejemplos: «¿cuánto vendí hoy?», «cambia estado SPV 1234 a tienda», «abre su historial», «minimiza todas las ventanas». Utiliza SPV de prueba. No confirmar cambios de prueba sobre registros reales.
- Sesión caducada: iniciar sesión con la misma cuenta, decidir si recuperar el espacio anterior. Resultado flotante. El cierre voluntario descarta el espacio. No se recuperan formularios no guardados ni operaciones pendientes.

## Validación repetible
Desde raíz `node tests/run-all.cjs`. Cada *.test.cjs ejecuta en proceso independiente, no se considera éxito si un proceso falla. Desde asurasCol `mvn test` (base de prueba configurada). Para verificar resolución real: `mvn dependency:tree`. Conserva el resumen, commit, Java/Node/Maven usados y navegador/dispositivo; nunca adjuntes secretos ni información de clientes.

### Pruebas manuales prioritarias
| Caso | Resultado esperado |
|---|---|
| 320, 375, 390, 430 y 635 px CSS, 1–5 minimizadas | Dock no invade Azoe; ancho idéntico desde tercera; scroll a cuarta/quinta; escritorio intacto. |
| iOS Safari, Android/Chromium, escritorio | Probar toque, teclado, rotación, modo claro/oscuro, reducir movimiento. |
| Expiración | Con datos de prueba, elimina solo JSESSIONID desde herramientas del navegador; navega a ruta protegida y autentícate de nuevo. No cerrar sesión voluntariamente para simular caducidad. |
| Recuperar o descartar | Una notificación de resultado, sin mensaje en contenido ni duplicación en Azoe; la oferta exige decisión. |
| Operaciones Azoe | Sin escritura antes de token; cancelación, caducidad, cambio de contexto, rechazo y Live Sync. |
| Notificaciones con carga lenta | Sin flash inline ni salto; fallback si JavaScript desactivado. |
| Rendimiento | `AuroraPerformance.diagnostics()` antes/después de repetir navegación; no inferir FPS ni latencia MySQL de los contadores. |

## Diagnóstico
- Spring falla al determinar dialecto: verificar MySQL y asuras-local.properties junto al pom.xml, revisar causa JDBC en surefire XML; no forzar dialecto para ocultar error.
- Credenciales o archivos históricos: rotar, revisar permisos y retención; no publicar copias de BD ni uploads.
- Ante fallo de red al confirmar: comprobar registro, no repetir automáticamente. Ante fallo de un test, no saltarlo: informar clase y causa raíz redactada.
- Actualizar rama aprobada sin forzar cambios; usar `git pull --ff-only`. No mezclar ramas sin validación.

Ver [matriz de release](aurora-release-gates.md).
