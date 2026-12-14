# Sprint 6.0 P4 — Home & Widgets Specification
Estado: 7/17, en revisión. Ver 11-canonical-v4.md. P1/P2 8/8 aprobados; P3 organización aprobada por usuario y autorización de continuar. Base 3.3.1, hotfix integrado. Esta especificación no implementa motor de widgets ni cambia /principal aún.
## HWS-001 / HWS-002
Home = centro de control flotante, independiente de Inicio y Aurora Workspace. Reemplaza Dashboard; /principal sigue inicio/login. Botón superior derecho cerca de Azoe, fondo inerte y blur progresivo, cierre botón/X/exterior. Comienza vacío; catálogo autorizado por cuenta. Nunca fijar registros reales en ejemplos.
## WGT-001 — contrato de catálogo
WidgetType: id estable, schemaVersion, titulo, descripción, tamaños admitidos, parámetros tipados, capacidad de lectura, estado de acceso, destino/acción NavigationRegistry. WidgetInstance: id opaco, typeId, size, order, parámetros permitidos; no datos de cliente, credenciales, HTML/JS, URL arbitraria o token. El servidor valida tipos, permisos, límites y revisiones; renderer recibe DTO mínimo, sin ejecutar contenido.
Estados: loading (espacio reservado), ready, empty (cero válido distinto de no datos), stale (última actualización explícita), error recuperable, unavailable (revocación elimina datos y no confirma existencia). Un error aislado no bloquea Home. Carga por lote o petición limitada; deduplicar, cancelar obsoletas, refrescar por cambios autorizados Live Sync y acción manual, no polling agresivo. Ninguna lectura provoca escritura comercial.
## Catálogo inicial propuesto (alcance sujeto a fuente/permisos verificados)
| Widget | S | M | L | Destino/acción |
|---|---|---|---|---|
| Restauraciones por estado | contador de un estado | distribución breve | resumen por estado con desglose | Restauraciones, filtro permitido |
| Marcaciones / meta semanal | porcentaje + meta | actual vs meta | comparación con semana anterior | Marcaciones |
| Actividad reciente | no | 3 eventos mínimos | hasta 5 eventos mínimos | ficha autorizada; sin texto sensible |
| Accesos rápidos | 1 destino | hasta 4 | no | NavigationRegistry |
| Azoe | no | entrada y sugerencias | no inicialmente | abrir panel Azoe; no duplicar chat |
| Pendientes operativos | contador | lista breve autorizada | no inicialmente | filtro autorizado |
No replicar icono de módulo sin valor. No inventar fuente de pendientes ni actividad; si no hay servicio autorizado, widget no disponible hasta implementar y probar. Datos de vista solo al abrir en sesión.
## Distribución responsive propuesta
S=1 unidad; M=2 columnas; L=2 columnas x 2 filas (contenido adicional, no escalar simplemente). Rejilla fluida 4 columnas de escritorio, 2 en tablet, 1 en móvil estrecho; puntos de corte por espacio disponible y texto, no marcas de dispositivo. En 1 columna todos ocupan ancho completo y altura natural; no truncar ni scroll interno innecesario. Priorizar lectura y orden DOM; no CSS que contradiga orden de teclado. Márgenes 16px y radios concéntricos como sugerencias web, no especificaciones universales Apple. Los widgets son material de contenido, no Liquid Glass. Botones mínimos 44px en móvil, status con texto/icono.
## Edición y preferencias
Modo edición separado: añadir desde catálogo, eliminar instancia (no registro de negocio), redimensionar a tamaños soportados, reordenar con arrastre opcional y controles Subir/Bajar accesibles. Guardar aplica lote atómico; Cancelar recupera último layout; Restablecer a vacío desde Configuración requiere confirmación y no borra negocio. Propuesta límite 12 instancias, ajustable tras medición. Guardar con revisión optimista, conflicto ofrece recargar o rehacer; no sobrescribir otra sesión en silencio. Salir con edición sucia utiliza guard aprobado HF331. Preferencias por cuenta en servidor, versionadas y migrables; validar al leer y escribir; layout inválido cae a estado vacío seguro sin afectar otra cuenta; quitar widget no revoca datos globales. No persistir respuestas de datos, SPV, documento o filtros identificables en preferencias inicialmente; no almacenar datos reales en localStorage.
## Azoe
6.7: propone widget por typeId y parámetros permitidos; muestra nombre/tamaño/alcance, usuario confirma cambio de Home; misma validación de preferencias y permisos. Si widget ya existe, ofrecer abrirlo o sustituir configuración, no duplicar silenciosamente. No generar código, URLs ni widgets arbitrarios. Mantener flujo vigente de confirmaciones y sesión. 
## Fases 6.2 / 6.3
6.2: contratos/catálogo -> renderizadores/estados -> consulta autorizada y Live Sync -> preferencias versionadas/validación -> pruebas. 6.3: layout responsive -> edición accesible -> integración Navigation/Dock -> estado inicial vacío -> regresiones. 6.4: refinamiento visual con beta Glass y mediciones. Antes de código funcional: P5/P6 y LAB efectivo.

## Rectificación por mensaje original completo
Prevalece 12-original-scope-and-layout.md: motor de edición común para todas las vistas y Home, dimensiones por sección, reflow y rechazo/recomposición de tamaños inválidos, Home sin scroll en escritorio, blur según cobertura real de widgets y reset de todas las organizaciones propias desde Configuración. S/M/L, cuatro columnas, límite 12 y material de contenido opaco son propuestas no aprobadas, no requisitos. S/M actual solo piloto. No implementar reset por vista inicialmente.
