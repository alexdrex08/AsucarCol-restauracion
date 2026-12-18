# 6.2 P4 — Aurora Widget Catalog & Read Services
P3 aprobado 5/5 en be1e342. Rama beta-4/sprint-6.2-layout. WGT-001/002. Sin demo, sin montaje Home ni persistencia.

## Catálogo inicial
| Tipo | Dato | Formas propuestas (celdas abstractas) |
|---|---|---|
| marcaciones-hoy | Cantidad A+B registrada hoy | 1×1, 2×1 |
| marcaciones-presupuesto-semanal | Presupuesto de la semana comercial actual en COP | 2×1, 2×2 |
| marcaciones-cumplimiento-semanal | Ventas registradas desde domingo hasta hoy / presupuesto × 100 | 2×1, 2×2, 3×2 |

Las formas son valores técnicos iniciales, no tamaños finales aprobados ni compromiso S/M/L. Se ajustarán con contenido real en 6.3. Cada descriptor tiene tipo, versión, readCapability tipada, parámetros vacíos, restricciones y acciones vacías. AuroraWidgetCatalog v1: descriptors/get/validTypes/validateInstance/layoutSections; compatible con P1, mínimo cero por tipo, sin límites de instancias artificiales. La elección de tipos, widget por instancia, revisión y layout se integrarán en 6.3. AuroraWidgetReader.present genera título, valor, detalle y estado en texto, con COP, porcentaje sin truncar a 100, días registrados, guion en ausencia y marca explícita de stale; no crea DOM.

## Lectura real y seguridad
AuroraWidgetReadService usa MarcacionService.tienda y DAO existentes. No replica el módulo comercial: getUnidades/getVenta respetan cantidades y tarifas históricas; MarcacionCalculos.inicioSemana/cumplimiento conservan domingo–sábado y redondeo original. Fecha actual calculada por servidor America/Bogota. En cumplimiento solo consulta días hasta hoy; indica cantidad de días registrados, no confunde ausencia con cero. Presupuesto 0 es ready como importe, pero porcentaje no calculable (unavailable). Ausencia de presupuesto/registro y tienda sin configurar se distinguen. Si se pide un solo widget evita consultar fuentes innecesarias; lote reutiliza filas y presupuesto. No lee asesores o clientes, no escribe ni cambia entidades/DB. DTO contiene tipo, estado, valor numérico, reason, from/through, registeredDays; sin IDs, tienda, nombres, SPV, credenciales u objetos de dominio.

POST /api/aurora/widgets/read, activo únicamente app.aurora.glass-beta=true, sin montaje automático. Parámetros URLSearchParams scope y types repetidos (máximo tres, lista conocida sin duplicados; ningún propietario, tienda o fecha aceptados). Cadena general autentica y revalida SesionVigenteFilter, CSRF obligatorio (AuroraShield envía cabecera); mismo acceso a lectura compartida Marcaciones que vistas existentes, sin introducir permisos nuevos. Controlador fuera de ControllerAdvice de vistas; verifica actor enabled, sesión existente, scope y owner antes/después del servicio; 750 ms por sesión como protección inicial de consultas, no frecuencia final de actualización. 400 entrada inválida, 403 scope/sesión inválidos, 429 límite, 503 fallo de lectura sin detalles, respuestas del controlador no-store. No se exponen resultados tras scope inválido. El filtro vigente mantiene su comportamiento previo; no se afirma prueba de transporte integrada.

## Cliente
AuroraWidgetReader v1, carga explícita después de catálogo, sin tocar head. createReader admite context path local fijo, adaptador Shield y lectura de metas de continuidad/cuenta. refresh(types) lote, loading, abort y generación; valida esquema, fechas, tipos, estados y valores, descarta respuestas tardías/incompatibles, detecta cambio de cuenta/scope, close/clear vacía el estado. markStale reservado para invalidaciones conocidas de futuras integraciones Live Sync; no conserva datos en error/autorización dudosa. Sin polling, almacenamiento de navegador, cookies, analítica, terceros, DOM o datos comerciales en preferencias. Integrador 6.3 coordina invalidación inmediata al salir, logout, cambio de cuenta y cambios de datos. P5 fortalecer regresiones/estados/casos límite y consolidación (no se añade UI provisional). El acceso visual y validación real de datos/renderers serán 6.3.

## Evidencia y gate
97 comprobaciones JS (catálogo, P1, DTO, formatos, sesión, abort, error, stale, respuestas tardías) y 47/47 suites ejecutadas en Node v24.24.0 con copia aislada. AuroraWidgetReadTest incorpora 7 pruebas JUnit/Mockito (lote, tarifas, fechas, cero/ausencia, consulta mínima, scope, límite, respuestas tardías y fallos). Maven/JDK compilador no disponibles aquí: estas 7 pruebas NO se ejecutaron. Usuario: ejecutar node tests/aurora-widget-catalog.test.cjs, node tests/run-all.cjs, mvn test y LAB con BD/archivos aislados, verificar que vistas actuales permanecen funcionales. No certificar prueba visual, seguridad de producción, rendimiento ni integración real antes de 6.3.


## Aprobación posterior
Usuario confirma 6/6 en 0e6fa29: 97 comprobaciones, 47 suites, siete pruebas Java de AuroraWidgetReadTest, Maven/LAB y ausencia de regresiones. P4 aprobado; no equivale a validación de UI de Home, que sigue reservada a 6.3.
