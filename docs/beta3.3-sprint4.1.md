# Sprint 4.1 — Aurora Core (entrega piloto)
Rama beta-3.3/sprint-4.1, basada en f9b4a83 (último parche de 3.3). No fusionada. No requiere nuevas dependencias ni cambios SQL.

## Decisión
Fetch nativo + Thymeleaf, no Angular ni HTMX todavía. Se conserva Spring Security y las rutas MVC. Navegación parcial únicamente entre vistas marcadas explícitamente: Inicio (/principal), Dashboard (/dashboard), Reportes principal y general, Sobre nosotros (/nosotros). Las demás rutas, formularios, descargas, consultas con query/hash, enlaces externos y rutas no migradas conservan navegación normal. No se ejecutan scripts de documentos recibidos ni se almacenan documentos en localStorage/sessionStorage. Se solicita HTML completo al servidor mediante GET sin caché; solo se importa main validado. No es todavía SPA completa.
- Navbar, sidebar, footer, Azoe y capas globales conservan sus nodos. Azoe mantiene estado local entre las rutas piloto y actualiza el periodo de contexto; no se modifica su API ni el motor conversacional.
- Historial pushState/popstate, scroll, foco sin cerrar el chat, indicador de carga, animación breve con reduced motion. Interrupción de solicitudes, rechazo de respuestas obsoletas, fallback tradicional ante cambio de identidad/menú, error HTTP, redirección, contenido no compatible. Ante fallo de red se conserva la vista y se ofrece recarga normal.
- Dashboard: ciclo mount/dispose, peticiones abortables, Chart.destroy(), inicialización de pestañas bajo demanda; estilos confinados a la vista, no ejecución repetida de scripts globales. Las leyendas se construyen con texto, no HTML de datos.
- Eventos aurora:view-mount y aurora:view-unmount. Se liberan efectos registrados y componentes Bootstrap en vistas salientes. No se habilita todavía intercambio parcial para vistas con formularios ni ventanas Workspace. Si hay ventanas activas, la navegación sigue el camino tradicional y el aviso existente. No hay persistencia intermodular real de ventanas hasta 4.2.
- No se altera navegación de login, logout, cambio de contraseña, formularios, configuración o escritura de Azoe. La autorización continúa siendo responsabilidad del servidor.

## Pruebas
43 comprobaciones de Aurora Core correctas (DOM, red e historial simulados).
Comprobaciones con DOM/red/historial simulados y sintaxis JS. Maven/Thymeleaf, Safari, Chart.js real y memoria del navegador pendientes.
Desde raíz: node tests/aurora-core.test.cjs. Desde asurasCol: mvn test y mvn spring-boot:run.
En consola: AuroraCore.diagnostics() en las vistas piloto. Si enabled=false, la ruta está fuera del piloto.
- Navegar Inicio -> Dashboard -> Reportes -> Inicio con Azoe abierto: mismo nodo, historial y panel.
- Atrás/Adelante, navegación rápida, abrir Dashboard y sus tres pestañas varias veces, sin gráficos duplicados.
- Simular desconexión de red, recuperación y enlace de recarga normal; sesión expirada y permisos.
- Abrir Marcaciones/Restauraciones/Clientes: recarga tradicional y flujo existente. No probar todavía persistencia de ventanas entre módulos como funcionalidad aprobada.
- Comprobar teclado, focus, pantalla pequeña, ambos temas, Safari/Chromium, consumo de memoria y ausencia de errores de consola.
Pendiente: adaptar los módulos de negocio restantes con sus ciclos de vida, antes de declarar la arquitectura lista para Workspace v3. 4.2, 4.3, 4.4 y 4.5 no iniciados.

## Parche operativo 4.1-P1 (7 de diciembre de 2026)
- Estado Validación: catálogo inicializado de forma idempotente al arrancar; no modifica registros existentes ni agrega columnas. Estado no final, físicamente en tienda y no disponible para entrega. Sale hacia Tienda, Garantía o Devuelto Taller. Conserva la fecha de llegada dentro de Tienda/Validación; el scheduler existente sigue contando abandono solo en Tienda. Borrador no se incluye en el inventario físico por defecto (es otro flujo).
- Imprimibles XLSX configurables para Restauraciones, Clientes activos y registros diarios de Marcaciones (tienda configurada; rango máximo 371 días). Selección por estado, inventario Tienda+Validación, SPV y creación; máximos 5000 filas y 100 SPV. Columnas permitidas explícitamente, SPV como texto, fechas/números tipados, celdas de texto sin fórmulas, A4, encabezados repetidos. Sin identificaciones ni teléfonos/correos completos por defecto/catálogo. Reportes anteriores no cambian.
- Azoe: borradores conversacionales de exportación y lote; selección explícita, aclaración de fechas, SPV ambiguo, observación común/individual, excepciones, guías faltantes; enlace a XLSX generado al descargar, no adjunto automático. Parser local de reglas, no IA, no comprende todo orden de frase; ante ambigüedad solicita datos o no ejecuta. Para filtros no soportados, usar SPV exactos. Las exportaciones se calculan al descargar.
- Lote máximo 50, confirmación de un solo uso, caduca a los 5 min; transacción independiente, bloqueo en orden por ID, revalidación de estado, historial y guías; ninguna escritura parcial ante error. Cambios no finales; cierre/abandono/reapertura y fotos en formulario. Garantía requiere guía como en el servicio actual; si falta pregunta número de guía, transportadora fija actual Coordinadora. No adjunta fotos.
- Sin nuevas dependencias; Apache POI existente. Pruebas JUnit añadidas AzoeLotesTest e ImpresionServiceTest, aún no ejecutadas aquí (sin Maven/repositorio local). Verificar arranque y catálogo en copia de BD, reglas de negocio, exportación y concurrencia real antes de producción. La seguridad heredada de rutas antiguas y el cifrado en reposo no están auditados.
- Modal de novedades actualizado. Refinamiento visual de portfolio sigue parcial; se planifica extender tokens, jerarquía, resúmenes y presentación al adaptar vistas de negocio en 4.2 y cerrar auditoría visual transversal en 4.5. No cambio de paleta ni rediseño completo en este parche.

- Seguimiento final P1: acceso desde Marcaciones, límites en borrador, conservación de selección al aclarar alcance, token estable mientras se muestra el resumen. Pruebas Java pendientes.


## Parche correctivo P1.1 (2026-12-09)
- Resultado local reportado: 47 pruebas, 0 fallos de aserción y 1 error de Mockito (`UnfinishedStubbing` en `AzoeLotesTest.ambiguedadNoEscribe`). Se resuelve la consulta al mock antes de iniciar `when(...).thenReturn(...)`. Se conservan las aserciones de ambigüedad y de ausencia de escrituras; no se modifica producción ni se omiten pruebas. Pendiente repetir Maven.

## Referencias metodológicas para los próximos sprints
- [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance): consultar guías específicas de APIs nativas, compatibilidad Baseline, rendimiento, accesibilidad y alternativas antes de añadir dependencias. Aplicar a 4.2 (ciclo de vida, navegación, transiciones y ventanas), 4.3 (interacción y foco), 4.4 (recuperación y almacenamiento seguro, sin persistir datos sensibles) y 4.5 (INP, revisión de recursos, Safari/iPad/Windows). Para Asuras 4.0: container queries, subgrid y diseño adaptable.
- [Hallmark](https://github.com/Nutlope/hallmark): adaptar su metodología de auditoría y rediseño, no imponer sus temas. Conservar paleta, materiales y jerarquía Aurora Glass/portfolio aprobada; verificar contraste, foco, movimiento reducido, móvil y conservación de enlaces, campos, acciones y permisos. Comparar capturas antes/después en datos ficticios y revisar a distintos anchos. Cualquier excepción visual se documenta. No sustituir pruebas funcionales ni validar únicamente con Chromium.
- Ambos son referencias/skills de desarrollo, no dependencias de ejecución de Asuras. No se instalan ni ejecutan CLI externas en este parche. Revisar licencia, versión y compatibilidad de cualquier código que se incorpore; no compartir información real de clientes con servicios externos. No se inicia 4.2 ni se aprueba 4.1.


## Parche P1.2 — validación y refinamientos (2026-12-09)
Informe del usuario: 66/67 (98,5%); Maven y pruebas de negocio aprobadas por el usuario, historial Atrás/Adelante aún no comprobado. Corregido el fondo blanco fijo del selector del Dashboard, usando tokens del tema y contraste de iconos. Renombrado acceso a «Exportar a Excel», eliminado placeholder de SPV, añadido Atrás al módulo elegido. Azoe: tarjetas de modos de observación y SPV pendientes, texto libre, observaciones comunes/ninguna para restantes, múltiples específicas, resumen de observaciones y paso Listo antes de la confirmación. Las sentencias completas mantienen el flujo de confirmación existente. Se agregan cinco pruebas JUnit (pendientes ejecutar), sin modificaciones a las transacciones ni dependencias. Verificar en navegador y ambos temas. Sprint 4.2 no iniciado.

## Cierre funcional del Sprint 4.1 (2026-12-09)
- Informe inicial del usuario: 66/67 comprobaciones aprobadas; la única pendiente era Atrás/Adelante del navegador.
- Informe final P1.2: 15/15 comprobaciones aprobadas, sin observaciones adicionales. Maven test sin errores según informe del usuario (no se adjunta el total de Surefire); temas claro/oscuro, exportaciones, observaciones por tarjetas y texto, cancelación, confirmación y navegación Atrás/Adelante conservando Azoe validados por el usuario.
- Se cierra la validación del alcance piloto de 4.1 y sus parches P1, P1.1 y P1.2. Base funcional validada: `47b90f6440cc3e6487fa1436a7e64af317d3707d`. El cierre no equivale a aprobación de producción ni auditoría independiente de seguridad.
- Siguiente sprint: 4.2 Workspace v3, adaptación gradual de módulos restantes a Aurora Core, ventanas y Dock persistentes entre vistas, conservación de formularios y extensión del diseño basado en el portfolio. Aplicar Modern Web Guidance y Hallmark como referencias, preservar Aurora Glass. Recuperación tras recargar queda en 4.4; contexto conversacional transversal completo en 4.3; auditoría integral y cierre visual en 4.5.
- No se fusiona con main, no se abre rama 4.2 ni se modifica código de ejecución en este cierre documental.
