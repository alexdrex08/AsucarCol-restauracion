# Beta 3.3 — Sprint 2: Azoe 0.4 y Aurora Progressive Blur

Base: beta-3.3/sprint-1, sin fusión a main. Versionado visible del sistema continúa 3.1-beta hasta integración.

## Contexto temático
AzoePersonalidad separa Tema (GENERAL, MARCACIONES, RESTAURACIONES, CLIENTES, VENTAS, ASESORES, SISTEMA) de la ruta funcional, filtros y entidades seleccionadas. Ventas se refiere a importes de Marcaciones, no a un módulo nuevo. Intenciones sociales reconocidas por frase completa: saludo, agradecimiento, despedida, cancelación, afirmación, identidad e IA. Dos variantes deterministas por intención, con contexto. Agradecer no borra filtros, opciones ni fechas pendientes; cancelar/despedirse abandona la consulta activa, sin editar datos ni cerrar sesión. Nueva conversación limpia el contexto. Conserva 30 turnos. No se añade IA, API externa o almacenamiento local. El catálogo sigue siendo finito.

## Aurora Progressive Blur
CSS y JS independientes con tres capas de blur (2/5/10px), máscaras graduales y fallback de degradado. Las capas son hermanas del viewport, aria-hidden, pointer-events:none. Cada extremo se activa solo si existen contenidos fuera de ese lado. Scroll nativo con teclado, ratón y touch; sin barras en el chat y sugerencias cuando se activa la mejora, visibles con foco de teclado, contraste alto, colores forzados o transparencia reducida. Si no hay JS se conservan barras nativas.
Uso: contenedor [data-ag-scroll-edge], hijo directo [data-ag-scroll]; data-ag-axis="x" opcional (por defecto y); data-ag-hide-scrollbar opcional. API window.AuroraScrollEdges.mount(frame), scan(root), refresh(frame), destroy(frame). ResizeObserver y MutationObserver recalculan cambios de contenido; requestAnimationFrame agrupa eventos. Aplicado a chat, sugerencias y gráfico diario (en este último conserva barra). Futuro Workspace podrá montar/desmontar el mismo componente.
Limitación: en navegadores sin backdrop-filter/máscaras se usa degradado, no blur real. No se aplica indiscriminadamente a todas las tablas ni al body.

## Comparativa semanal
Fichas por semana, fecha, cumplimiento, importe de presupuesto y venta, barras con escala compartida, diferencia y estado textual. Presupuesto ausente no se convierte en cero. Tabla acumulada sigue expandible, todos los cálculos backend se conservan.

## Verificación
Pruebas de personalidad, cancelación, selección pendiente y compatibilidad con consultas reales en AzoeServiceTest. Probar chat largo, scroll arriba/abajo, resize, cambios de tema, teclado, pantallas pequeñas, preferencias de accesibilidad, presupuesto ausente y cumplimiento mayor de 100%. Maven y navegador pendientes. Sin cambios en esquema, dependencias, permisos o integraciones externas.
## Sprint 4
Se mantiene el requisito de evaluar persistencia de Aurora Workspace entre módulos y recargas, comparando shell persistente con fragmentos Thymeleaf frente a SPA Angular.

## Referencias adicionales y puerta de entrada a Workspace
- https://github.com/topics/liquid-glass — catálogo de referencias, no una biblioteca ni una licencia única.
- https://github.com/uginy/react-native-liquid-glass — MIT, Ugin (Ievgen Khoptiar). Shader AGSL/Metal, no soporta web; inspiración: parámetros de densidad, reflejo, brillo de borde.
- https://github.com/teiseong/Liquid-Glass-Bar — MIT, Tai Thai. Flutter; inspiración: indicador deslizante, interacción y selección animadas.
- https://github.com/7uanf/glass-refraction — MIT, Moeez Shabbir. CSS, React y SVG; revisados CSS y filtros. Inspiración: niveles ópticos, reflejo especular y dispersión cromática.
Implementación original de Aurora Optics (aurora-optics.css/js): niveles de desenfoque, bordes con iluminación direccional y selección móvil de pestañas. No se copia código de terceros ni se instala paquete. No se afirma refracción física ni aberración cromática real: los bordes son aproximación CSS. Los filtros SVG de referencia sobre SourceGraphic distorsionan también el texto si se aplican al contenedor; no se incorporan así. Antes de Workspace, probar Chrome, Firefox, Safari, contraste, tamaños, rendimiento y colisiones con dropdowns. En siguiente iteración evaluar desplazamiento SVG en una capa decorativa aislada y reutilizar óptica/scroll en barra de ventana y dock, únicamente tras validar la base. No se autoriza añadir código de terceros sin revisar licencia y avisos. No se usa animación continua. No se habilita Workspace en este sprint.
