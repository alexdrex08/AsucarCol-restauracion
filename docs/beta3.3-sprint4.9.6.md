# Sprint 4.9.6 — Aurora Quality & Documentation
Base aprobada 9f7e292 (4.9.5, 48/48). Se incorporan dos observaciones visuales del usuario al sprint, sin crear una iteración aparte.

## Mobile Dock
- Hasta 635 px CSS: máximo tres pestañas completas cuando hay espacio suficiente; capacidad lógica sigue siendo cinco minimizadas y una abierta en móvil. Con una o dos pestañas el Dock ocupa solo lo necesario. A partir de la tercera su ancho no aumenta. Cuarta y quinta accesibles por desplazamiento horizontal con snap, sin reducir el número permitido de ventanas.
- Reserva el ancho real del lanzador Azoe, su margen derecho y un espacio adicional, medido por Aurora Floating. Respeta área segura izquierda. Botones de al menos 44 px de alto y ranura mínima 44 px; en vistas excepcionalmente estrechas (menos espacio que tres ranuras) se prioriza que no se superpongan y se permite ver menos de tres.
- No se cambia el Dock de escritorio ni el motor de animaciones. Se oculta solo el indicador de scrollbar móvil; el gesto y enfoque de teclado siguen disponibles. Pruebas de contrato CSS y geometría calculada, Safari iOS real pendiente.

## Recovery Notifications
- El resultado de la recuperación consentida se publica mediante Aurora Notifications: éxito si completa, advertencia si parcial/cancelada, información si se descarta el espacio. No se inserta ag-recovery-feedback ni se conserva una segunda tarjeta de resultado en Azoe. El evento aurora:recovery-resolved retira la tarjeta de consentimiento de Azoe aunque la decisión venga de la página.
- La oferta de recuperar permanece hasta que se toma una decisión explícita. La recuperación automática dentro de la misma sesión mantiene su aviso accesible no visual; no genera popups por cada recarga. No cambia la política de sesión, datos permitidos, ni revalidación de permisos.

## Quality
- tests/run-all.cjs descubre y ejecuta todas las suites *.test.cjs, aisladas en procesos Node, reporta suites fallidas y devuelve código no cero si falla alguna. No necesita npm ni dependencias adicionales. Maven sigue separado y requiere base de datos de prueba.
- README, guía de operación/validación, arquitectura y matriz de condiciones de release: [Guía técnica](aurora-foundation-guia.md), [Release gates](aurora-release-gates.md).
- No se declara release estable ni se fusionan ramas. Azoe v0.11 se conserva; no se cambia la versión Maven, el esquema ni las dependencias. El sprint siguiente es 5.0 RC si se supera la validación y se acuerdan los bloqueantes.

## Resultados de verificación
883/883 comprobaciones en seis suites ejecutadas en V8 con adaptadores Node y DOM/red/reloj simulados: Mobile Dock 474, Recovery 26, Azoe Trato UI 29, Workspace Limits 224, Workspace 84, Notifications 46. Incluye rechazo de repetición y retiro de consentimiento en Azoe al decidir desde la página. No son pruebas de renderizado real. El runner descubre 23 suites en esta rama; la ejecución completa del runner con Node local, Maven y Safari real quedan pendientes. Sin merge ni despliegue.
