# Asuras Beta 3.3 — Sprint 1: Aurora Glass 2.0

Base: beta-3.1. Azoe continúa en v0.3. Aurora Workspace aún no se habilita.
## Componentes
- aurora-components.css: tokens semánticos de acción y texto, tipografía de sistema (sin fuentes externas), controles nativos, estados de foco, tablas con menos divisores y superficies anidadas simplificadas.
- aurora-components.js: anillos de cumplimiento con texto exacto, botones +/- de campos numéricos existentes, animaciones progresivas de paneles nativos. Respeta movimiento reducido. No guarda datos ni hace peticiones.
- Contraste: el color del contenido del botón se hereda de la variante, evitando el conflicto de span/fw-bold en modo oscuro. Incluye variantes primarias, éxito, peligro, aviso, info, secundaria y varias outline.
- Marcaciones: indicadores con anillo y valores, venta estimada, registro rápido con controles de cantidad, fichas semanales en vez de una tabla editable, explicación técnica de analítica expandible. Conserva nombres de campos, acciones, confirmaciones, roles, cálculos, presupuestos y secciones.
- Restauraciones: resumen en una superficie, etiquetas de filtros, botón Nueva restauración visible en móvil, agrupación visual de campos y etiquetas asociadas en formulario. Conserva IDs consumidos por JS. No cambia flujo de guardado.
## Próximos sprints
2: Azoe 0.4 y contexto social temático; 3: Aurora Workspace experimental; 4: integración, validación y evaluación de persistencia entre módulos.
La persistencia requerirá conservar un shell global y gestionar el ciclo de vida de los fragmentos, historial, seguridad, formularios y recarga. Evaluar navegación parcial con Thymeleaf frente a SPA (incluido Angular); no decidir migración antes de medir el alcance.
## Validación
Pruebas manuales: temas claro/oscuro, hover/activo/deshabilitado, foco y teclado; móviles/tabletas; comprobar que crear restauración, filtros y guardado conservan sus eventos; registrar cantidades A/B con +/- y teclado; confirmar presupuesto semanal; verificar cumplimiento nulo, cero y >100%; alternar pestañas y paneles rápidamente; probar movimiento reducido.
No se cambian esquema, backend, dependencias, políticas legales ni integraciones externas existentes. No se declara conformidad WCAG sin auditoría. Sprint pendiente de ejecutar y revisar en navegador. No se fusiona main.

- Evolución diaria: gráfico SVG a partir de la tabla original, separa valores ausentes de ceros y no conecta huecos. Detalle numérico disponible en panel; sin JS la tabla permanece abierta. Los anillos conservan el porcentaje textual cuando no hay JS.
- Revisión estática: nombres de campos y acciones de formularios de Marcaciones coinciden con Beta 3.1; los IDs existentes en lista/creación de restauraciones no se pierden ni duplican. Contraste nominal primario: 5,79:1 en claro y 8,31:1 en oscuro. Verificación visual y pruebas integradas pendientes.
