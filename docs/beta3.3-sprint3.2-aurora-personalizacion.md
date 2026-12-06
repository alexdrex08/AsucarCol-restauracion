# Parche: Personaliza Aurora Glass
Rama beta-3.3/sprint-3.2-workspace, sin aprobar ni fusionar Sprint 3.2.
## Alcance
Centro de personalización accesible desde Configuración y Parámetros del sistema. Se conserva GET /configuracion/cristal-sense y los POST antiguos para compatibilidad. Cuadrícula adaptable por espacio disponible: widget grande Cristal Sense (dos filas), apariencia y Workspace compactos, guía a todo el ancho; una columna en móvil. Guía introductoria desplegable; tutorial final de lanzamiento pendiente. No se crean ajustes ficticios de Optics, Lenses, Genie o Bubble Pop.
## Persistencia
POST /configuracion/cristal-sense/personalizar valida nivel 0–100 y tema claro/oscuro, usa usuario autenticado y guarda las tres claves existentes en una transacción: aurora_cristal_sense, aurora_workspace, tema. Vista previa no persistente, restablecer borrador, aviso de navegación sin guardar. Workspace cambia tras guardar y recargar. Tema servidor preferente; el atajo navbar usa GET /configuracion/cristal-sense/tema (token CSRF sin caché), POST con token y respuesta 204; revierte si falla. Dentro del centro, el atajo cambia solo el borrador. Configuración de perfil ya no reescribe el tema cuando no se envía. Las rutas nuevas quedan en la cadena CSRF de MarcacionSecurityConfig. No cambia el resto de la seguridad histórica.
## Diseño y accesibilidad
Controles nativos, radio, switch, slider, etiquetas y focus visible, tema claro/oscuro, reducción de movimiento/transparencia, colores forzados. Sin nuevas dependencias, cookies ni almacenamiento adicional. Se conservan las claves y los límites Workspace 3/1 + 5.
## Pruebas
81 comprobaciones correctas (parser, gestor simulado y geometría; no DOM real).
418 comprobaciones de Genie y lenguaje local correctas.
224 comprobaciones de capacidad, partículas y enrutamiento correctas.
20 comprobaciones de personalización, tema y borrador correctas.
JUnit de controlador agregado; Maven, CSRF en integración, resolución Thymeleaf y prueba visual real pendientes. El diagnóstico previo de Workspace no equivale a medir rendimiento real. El diseño de guía final y validación completa de accesibilidad/seguridad quedan pendientes antes de la puesta en producción.
