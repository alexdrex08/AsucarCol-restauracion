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
