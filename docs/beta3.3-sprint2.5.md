# Beta 3.3 — Sprint 2.5: Aurora Optics

Base beta-3.3/sprint-2 (aprobada). Azoe v0.4 no cambia su backend; Workspace continúa desactivado.

## Azoe: corrección de capas y geometría
La captura reporta encabezado detrás del navbar. El fragmento estaba dentro del header aislado, con z-index 1036 frente a 1041 del nav, además de una altura no descontada de la navegación.
AuroraFloating traslada el nodo existente a body (sin duplicarlo); launcher 1046 y panel 1047, antes de backdrop Bootstrap 1050/modal 1055. Calcula espacio disponible a partir del rectángulo del nav y visualViewport, resize, scroll y colapso. En altura reducida el chat puede cubrir el navbar y oculta el launcher, manteniendo cerrar en el encabezado. En alturas extremas permite desplazamiento del panel. No persiste ventanas entre páginas.
## Optics
AuroraLenses: reflejo direccional en launcher y toggle sol/luna, textura de desplazamiento generada localmente mediante campo matemático de distancia al borde redondeado. SVG feImage/feDisplacementMap utilizado en backdrop-filter, no filter sobre contenido. Solo superficies pequeñas en Chromium con aceptación de sintaxis; CSS de iluminación/blur es fallback en otros motores. No se captura la pantalla, ni se realiza petición externa. Mapa regenerado únicamente si cambia tamaño, no al mover puntero. Repositorio shuding/liquid-glass (MIT, Shu Ding, 2025) revisado como referencia del método de texturas de desplazamiento; glass-refraction, Liquid-Glass-Bar y react-native-liquid-glass (MIT) como referencias previas. Implementación propia, sin copiar código ni añadir paquetes. No se garantiza equivalencia óptica iOS ni que la aceptación sintáctica signifique renderizado correcto.
Indicador de pestañas con curva elástica moderada. Preferencias de movimiento, transparencia y contraste respetadas. API mount/scan/destroy para futuras superficies, aún no aplicada a ventanas.
## Validación
Probar Azoe a alturas 600/768/900 px, móvil horizontal/vertical, teclado virtual, navbar expandido, scroll, tema claro/oscuro, modales y dropdowns. Revisar reflejo sin distorsión del texto, rendimiento y fallback Safari/Firefox. No cambia esquema, dependencias, integraciones o permisos. No fusionar main.

- Validación ejecutada: análisis sintáctico de JS; 96 combinaciones de geometría (altura, desplazamiento del viewport, navbar y safe-area); 33.104 muestras de campo óptico con canales dentro de rango y centro neutro. No equivale a pruebas de renderizado en navegador. La textura se genera localmente, sin datos de usuario; si una política CSP bloquea data: o el motor no implementa correctamente el filtro, la refracción puede no mostrarse.
