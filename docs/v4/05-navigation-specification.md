# Sprint 6.0 P3 — Aurora Navigation
Estado: especificación propuesta para aceptación, sin implementación runtime. Base integrada: daff0c4 (3.3.1 / Azoe 1.0.1, hotfix 35/35).
## Aceptación anterior
Informe usuario 8/8 sin objeciones de alcance. Commit original 838bc33; el usuario verificó daff0c4 tras integración aprobada del hotfix. Se acepta P1/P2 documental y se autoriza continuar P3. No implica aprobación del aislamiento LAB ni regresiones ejecutadas en rama integrada.
## Diagnóstico estático
- header.html y sidebar.html tienen enlaces propios y grupos diferentes (Clientes y Reportes están dentro de Restauraciones en la barra superior).
- aurora-core.js ya controla GET parcial opt-in, historial, abortos, rutas admitidas, verificación de identidad/menú/sesión, foco, fallback, ventanas y sincronización. No sustituirlo por otro router.
- azoe-navigation.js tiene catálogo propio (14 destinos) y busca enlaces renderizados; no confundir ese catálogo con autorización.
- /principal es inicio y destino del login; /dashboard es otro destino y actualmente la marca de navbar enlaza allí. Propuesta: marca e Inicio llevan a /principal, conservar dashboard independiente; en 6.3 Home Workspace ocupa /principal sin romper enlaces existentes.
- Azoe y Workspace contienen estados locales y pendientes del servidor; preservar prioridad de confirmaciones sobre comandos de navegación.
- SecurityConfig autentica vistas y restringe operaciones administrativas; controladores/servicios siguen siendo autoridad. No inferir que todo GET de usuarios/configuración es admin-only.
## Diseño funcional propuesto
NAV-001 Registro de destinos: fuente de verdad en servidor o definición compartida generada y comprobada en build; catálogo expuesto al cliente solo con capacidades autorizadas en esa sesión. ID estable, etiqueta española, grupo, icono decorativo, aliases, tipo (página/registro), parámetros permitidos, estrategia (parcial existente o completa), capacidad de abrir panel si existe. No aceptar URL de texto arbitrario. Preservar URL bajo context path; no permitir otros orígenes, credenciales, traversal, query no reconocida, duplicados. La navegación no ejecuta POST ni sustituye validación de recurso.
NAV-002 Una intención de navegación compartida (destino ID + parámetros + origen UI); Aurora Core sigue como ejecutor. Integrar por adaptadores desde sidebar, navbar, búsqueda, Azoe; Home/widgets después. Resultado verificable: completada, cancelada, bloqueada, error o sesión expirada. No anunciar llegada antes de verificar resultado; corregir el anuncio si solo se puede hacer recarga completa. Ruta igual no crea otra entrada del historial. Back/forward, deep link y refresh conservan significado; no inventar historial para ventanas. No ejecutar scripts recibidos en HTML.
NAV-003 Búsqueda global: botón visible y atajo opcional Ctrl/Cmd+K; Escape cierra y devuelve foco. Buscar destinos localmente por etiquetas/alias, y registros autorizados solo por endpoint limitado con sesión válida, búsqueda explícita y debounce/abort; separar secciones Destinos, Restauraciones, Clientes. No descargar todos los datos al cliente ni registrar texto sensible en logs o storage. Resultados mínimos (SPV, estado, tipo si necesario; nombre o documento enmascarado para distinguir clientes conforme a permisos); nunca teléfono/correo completos en lista. No buscar clientes por documento sin tipo explícito cuando número ambiguo. El usuario elige SPV/documento/fecha/otro; fecha no se transforma en SPV. Búsqueda de fecha/otros dirige a filtro o aclaración, no al motor de escritura. No añadir capacidades no aprobadas. Propuesta inicial: máximo 10 por categoría, 300 ms debounce, mínimo 3 caracteres para nombre; SPV sufijo 4 o completo según validaciones existentes, documento exacto con alcance autorizado; ajustar tras medir. Respuestas tardías se descartan; error, cargando, vacío y permisos se distinguen sin confirmar existencia de registros restringidos. No búsqueda remota a cada tecla en formularios sensibles.
## Catálogo inicial (rutas existentes, validar autorización efectiva por perfil)
| ID estable | Etiqueta | Ruta | Estrategia inicial |
|---|---|---|---|
| inicio | Inicio (futuro Home Workspace) | /principal | parcial existente |
| dashboard | Dashboard (resumen general) | /dashboard | parcial existente |
| restauraciones | Restauraciones | /restauraciones | parcial existente |
| nueva-restauracion | Nueva restauración | /restauraciones/nueva | completa protegida |
| restauracion-detalle | Ficha de restauración | /restauraciones/{id} | parcial existente, id positivo obtenido de consulta autorizada |
| restauracion-gestion | Gestionar restauración | /restauraciones/{id}/gestion | completa protegida |
| clientes | Clientes | /clientes | parcial existente |
| cliente-detalle | Ficha de cliente | /clientes/{id} | completa protegida |
| marcaciones | Marcaciones | /marcaciones | parcial, periodo/semana validados |
| reportes | Reportes | /reportes/principal | parcial |
| reporte-general | Reporte general | /reportes/general | parcial |
| exportaciones | Exportaciones | /exportaciones | parcial, modulo permitido |
| perfil | Mi perfil | /perfil | completa |
| config-perfil | Mi configuración | /configuracion/perfil | completa |
| aurora | Personalizar Aurora Glass | /configuracion/cristal-sense | completa |
| config-general | Parámetros del sistema | /configuracion/sistema | completa, según permisos |
| usuarios | Usuarios y roles | /usuarios | completa, según permisos |
| nuevo-usuario | Registrar usuario | /usuarios/nuevo | completa, admin según controles existentes |
| nosotros | Acerca de Asuras | /nosotros | parcial existente si vista compatible |
Compatibilidad: mantener alias histórico de Azoe nueva -> nueva-restauracion. Inventario/ventas/proveedores/pedidos heredados no se activan por inferencia. Confirmar catálogo y distribución con usuario.
## Experiencia
Escritorio: marca/Inicio + módulos de uso frecuente y buscador; agrupar secundarios en menú lateral (Operación: Restauraciones, Marcaciones, Clientes; Análisis: Dashboard, Reportes, Exportaciones; Cuenta/Administración: Perfil, Configuración, Usuarios según permisos). No eliminar rutas ni acciones existentes. Móvil: conservar safe area y sidebar accesible; buscar y acceder a Inicio sin ocultar Dock. No añadir una segunda barra fija inferior que compita con Dock. Diseño visual exacto queda para 6.1; mantener tema claro/oscuro, Glass, foco, contraste y reduce motion. Widget y Azoe siguen sus superficies existentes hasta sus sprints.
## Continuidad y estados
Formulario sin guardar: mismo destino no descarta; otro destino con pérdida potencial abre AuroraConfirm, cancelar conserva URL, foco, valores/fotos, sin ejecutar acción. Si navegación parcial mantiene un borrador de Workspace sin descartarlo, permitir según contrato actual; recarga completa advierte pérdida. Guardar exitosamente no provoca aviso espurio. Browser close/reload usa beforeunload nativo cuando permitido. No evadir confirmación mediante búsqueda o Azoe. No guardar campos en localStorage.
Durante carga, solo la última navegación válida puede comprometer vista; abortar resultados anteriores, no duplicar solicitudes; no bloquear indefinidamente. Error de red conserva vista y ofrece reintento; 401/403, sesión revocada, cambio de cuenta/menú revocan contexto y caché; no mostrar datos previos. Ventanas: conservar hasta límites actuales en rutas compatibles; no abrir ventana arbitraria ni exceder capacidad. Cualquier borrador de negocio pendiente conserva reglas de confirmación y caducidad.
## Implementación 6.1 (propuesta)
P1: registro y contrato (NAV-001), pruebas estáticas de compatibilidad.
P2: adaptador de navegación + estados/resultados, historia y borradores (NAV-002).
P3: navbar/sidebar y adaptación móvil/teclado (NAV-002/ACC-001).
P4: búsqueda global autorizada, resultados tipados y aclaración (NAV-003/SEC-001).
P5: adaptar Azoe 1.0.1 al catálogo sin ampliar escrituras; preparar contratos Home/Widgets (NAV-002/NAV-003).
P6: regresión, rendimiento, seguridad y corrección de incidencias (PERF-001/SEC-001/ACC-001).
No iniciar 6.1 hasta completar especificaciones P4-P6 y comprobar LAB aislado y regresión integrada.
