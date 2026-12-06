# Beta 3.3 — Sprint 2.9 · Aurora Cristal Sense

Base beta-3.3/sprint-2.5. Azoe v0.4 se mantiene; Aurora Workspace continúa desactivado.

## Preferencia
Configuración (navbar) → Mi Configuración → Aurora Cristal Sense. También enlace desde parámetros del sistema. Nivel entero 0–100, por defecto 50, previsualización global, tres presets y guardado explícito. Clave aurora_cristal_sense de configuracion_usuario; sin migración ni almacenamiento del navegador. El servidor obtiene usuario de Spring Security, valida rango y protege GET/POST con la cadena CSRF de Marcaciones. La vista envía el valor guardado en el head; si falta JS se conserva interfaz anterior y formulario nativo.

## Material
Mayor nivel: menos opacidad de tinte, menos blur, mayor desplazamiento y reflejo. Se protegen colores de lectura y acciones mediante cálculo de contraste WCAG sobre extremos negro/blanco y mínimo nominal 4.7:1 en mezcla simple. No se captura el fondo ni se infiere su color píxel a píxel: se adapta a paleta de tema y se limita transparencia con una cota conservadora. Se mantienen superficies sólidas en preferencias de accesibilidad y navegador sin soporte. No se modifica opacidad del elemento completo, ni colores de estados o validaciones. Las tarjetas interiores no crean nuevos filtros de fondo costosos. El desenfoque progresivo y el posicionamiento de Azoe se conservan.
Lenses se conecta a Cristal Sense; reflejos reactivos en tarjetas y botones y refracción SVG experimental en Chromium. Solo un filtro de hover activo adicional (a los dos controles pequeños preexistentes), textura hasta 240×160, tarjeta hasta 1000×700, evita tarjetas anidadas, sin captura de píxeles ni red. No se inclina el contenido ni se interceptan eventos. Se respeta movimiento reducido. La geometría y magnitud no garantizan renderizado real; Safari/Firefox usan CSS.

## Fuentes revisadas
- 2026-11-21-liquid-glass-range-slider-with-css-view-timeline.zip: range nativo, progreso, escala elástica, view-timeline y fallback JS; referencias GSAP/Draggable/Tweakpane y fuentes externas no importadas.
- 2025-06-12-liquid-glass.zip: mapa de desplazamiento PNG, feGaussianBlur, feDisplacementMap y animación del scale en hover; no se reutilizan PNG ni fotos externas.
- 2025-06-12-css-liquid-glass.zip: feTurbulence, iluminación especular, pseudo-elementos y arrastre; se separa óptica de contenido; no se copia el script de arrastre ni la foto.
- https://codefronts.com/design-styles/tailwind-liquid-glass-effects/tailwind-liquid-glass-card-with-hover-refraction/ — demo publicada como MIT, reflejo radial por puntero y borde iluminado. Se adapta el principio mediante CSS propio, sin Tailwind, inclinación 3D ni fuentes/fotos externas.
Los ZIP no contienen archivo de licencia; se usan como referencia técnica, no se copia código, texturas ni imágenes. Referencias previas MIT en documentación del sprint 2.5.
## Pruebas
Validación ejecutada de JS y material: 7272 contrastes nominales, mínimo 4.70:1 en combinaciones evaluadas. Monotonía de opacidad, blur y refracción en ambos temas. Pendiente Maven y comprobación real de cascada/contraste en navegador, especialmente etiquetas heredadas, modales, controles, Firefox/Safari y pantallas móviles. Verificar guardado por usuario, CSRF, recarga, cancelar, tema, scroll, ausencia de solapamiento de Azoe, contraste y rendimiento. No se garantiza WCAG completa ni refracción idéntica a iOS. No se cambia backend de negocio, dependencias ni integraciones externas.

- Refinamiento: texto y texto secundario se aclaran/oscurecen conforme aumenta translucidez. Pruebas de controlador CristalSenseControllerTest añadidas, pendientes de ejecutar. El rango nativo conserva teclado y no replica dependencias de las demos. Las cifras de contraste son cálculo nominal, no medición del navegador.
