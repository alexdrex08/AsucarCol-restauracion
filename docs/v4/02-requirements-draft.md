# 6.0 P3-P6 — requisitos preliminares
Los siguientes son contratos propuestos, no funcionalidades entregadas. La visión transversal de Azoe es aprobada; detalles de experiencia y operaciones se validarán antes de implementar.
| ID | Requisito | Sprint | Evidencia de aceptación prevista |
|---|---|---|---|
| NAV-001 | Registro único de destinos con identificador y parámetros tipados, ruta local permitida | 6.1 | destino válido, ruta desconocida, enlace externo rechazado, fallback |
| NAV-002 | Navegación coherente sidebar, inicio, historial, atrás/adelante, ventanas | 6.1 | recorrido PC/móvil, foco, no perder formulario ni Dock |
| NAV-003 | Buscar destinos y registros autorizados, distinguir coincidencias | 6.1 | resultados mínimos, vacío/ambigüedad, no filtrar datos de otro rol |
| WGT-001 | Catálogo de widgets con estados cargando/vacío/error/listo y acción declarada | 6.2 | cada estado, teclado, error aislado sin bloquear Home |
| WGT-002 | Preferencias por cuenta, orden/tamaño permitidos, restaurar predeterminado | 6.2 | recarga, cambio cuenta, límites, configuración inválida |
| HWS-001 | Centro de control flotante vacío con widgets y accesos; reemplaza Dashboard como apartado; Aurora Workspace sigue separado | 6.3 | acceso desde login/inicio, navegación, persistencia, móvil |
| HWS-002 | Blur dependiente de cobertura real, fondo inerte y cierre suave | 6.3 | parcial/completa, fuera de blur, mismo botón X; teclado |
| AZO-001 | Registro de capacidades por módulo; intención consulta/navegación/acción | 6.5 | selección válida, desconocida, ambigua, permiso denegado |
| AZO-002 | Contexto de sesión con entidad, periodo, origen y vigencia; no compartir entre cuentas | 6.5 | referencia válida, contexto vencido, logout, cambio de cuenta |
| AZO-003 | Consulta estructurada con filtros, agregados, periodo y fuente de datos | 6.6 | resultados comparados con servicio, cero vs sin datos, fechas límite |
| AZO-004 | Respuestas textuales, tablas, indicadores, enlaces y propuestas de widget | 6.6/6.7 | tipos validados, valores reales, alternativa accesible |
| AZO-005 | Navegar/abrir ventana/añadir widget mediante capacidades compartidas | 6.7 | destino permitido, límite de ventanas, confirmación de personalización |
| AZO-006 | Acciones de negocio permitidas con previsualización, confirmación y revalidación | 6.7/6.8 | duplicado, concurrencia, rechazo, expiración, auditoría |
| SEC-001 | Autorización efectiva del servidor en cada lectura/escritura, identidad de sesión | todos | acceso cruzado, rol, CSRF, sesión revocada |
| SEC-002 | Minimización, consentimiento aplicable y sin envío externo por defecto | todos | sin secretos/logs privados, revisión integraciones |
| PERF-001 | Medición y regresiones comparables contra base 3.3 | todos/6.9 | mediana, máximo, errores y escenario registrados |
| ACC-001 | Teclado, foco, contraste, alternativas sin gesto y reducción de movimiento | todos/6.9 | pruebas de usuario y herramienta sin certificar WCAG completa |
## Contrato conceptual común
Usuario -> Azoe / Sidebar / Home / Widget -> intención o acción tipada -> registro de capacidades -> servicio autorizado -> resultado estructurado -> vista / widget / ventana. El registro resuelve qué puede hacer el sistema; nunca autoriza por sí solo. Cada servicio comprueba identidad, rol y recurso. No permitir SQL arbitrario, URL arbitraria ni ejecución de texto. No trasladar datos de clientes al almacenamiento de preferencias. Las escrituras comerciales mantienen confirmaciones y trazabilidad existentes; distinguir acciones reversibles de UI de escrituras comerciales.
## Pendientes de diseño antes de 6.1
Definir barra/sidebar, buscador y destinos. Antes de 6.2: tamaños, edición, cuadrícula, catálogo inicial. Antes de 6.3: Home flotante inicialmente vacío, retiro Dashboard, persistencia y restablecimiento global. Antes de 6.5: qué módulos en operación, límites de contexto, lenguaje, resultados y acciones. Antes de 6.7: capacidades mutantes explícitamente permitidas y confirmaciones. No activar inventario/proveedores u otros módulos por inferencia. No contratar API IA externa sin decisión específica.

## Requisitos complementarios de fuente primaria (14 diciembre)
| ID | Requisito | Sprint | Evidencia prevista |
|---|---|---|---|
| LAY-001 | Modo edición con lápiz por vista y tarjetas resumen | 6.2–6.3 | varias vistas conservan controles y datos al editar/salir |
| LAY-002 | Arrastre y resize con límites propios y formatos horizontales | 6.2 | tamaños permitidos/rechazados, teclado/touch |
| LAY-003 | Reflow, colisiones y recomposición válida sin solapamientos | 6.2 | mover y escalar con/sin espacio, rollback y no pérdida |
| LAY-004 | Persistencia por cuenta/superficie y reset global de todas las organizaciones propias | 6.3 | refresh/logout/login, reset atómico y aislamiento |
| HWS-003 | Home adaptable a espacio útil sin scroll en pantallas grandes | 6.3 | cabida, cambios viewport, no ocultar widgets |
| HWS-004 | Persistencia de Home por cuenta y reset global coordinado con LAY-004 | 6.3 | refresh/logout/login, aislamiento y reset |
| NOV-001 | Novedades resumidas, Ver más y acceso voluntario Perfil | 6.4 | modal activado/desactivado, detalle versión/parche |
Ver 12-original-scope-and-layout.md; estos IDs amplían requisitos iniciales sin invalidar aprobaciones de hotfix.

P5 aprobado 15/15; LAY-004/HWS-004/WGT-002 se refuerzan con aislamiento entre cuentas en mismo navegador y sesiones sucesivas, reset propio atómico, rechazo de revisiones obsoletas y limpieza de estado transitorio. Ver 17-layout-persistence-contract.md. P6 pendiente de aprobación.
