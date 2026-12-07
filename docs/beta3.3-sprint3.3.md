# Sprint 3.3 — Aurora Glass Refinement y Azoe v0.6
Base: Sprint 3.2 validado por el usuario: 42/45 (93,3%). Rama independiente, sin fusionar.

## Implementación
- Dock sin cruces individuales; geometría animada, scroll progresivo, Bubble Pop en chat y Dock; borde y composición del sidebar refinados. Movimiento reducido y teclado contemplados.
- Confirmación interna de abandono de cambios; beforeunload nativo permanece en cierre/recarga del navegador. Estilos comunes de modal.
- Inicio reorganizado por acciones, módulos y datos; dashboard y comparativa refinados. Se conserva paleta y tokens. View Transitions entre documentos donde exista soporte; no es SPA.
- Azoe: listas de restauraciones por estado, SPV corto/completo, documentos, selección de cliente y restauración, clientes activos/incompletos (falta correo o teléfono), configuración personal y global por rol, cantidad de usuarios, observaciones iniciales y última restauración.
- Escrituras experimentales: resumen obligatorio, token de confirmación de un solo uso, expiración, revalidación, servicio existente y usuario autenticado. Registro diario de hoy, tipo A/B, sumar o reemplazar si ya existe. Estado destino Tienda/Entregado no final; demás estados y multimedia se gestionan en formulario. Sin envío a IA externa. No se ha comprobado cifrado en reposo.
- Tailwind 4.1.18 preparado con prefijo tw y sin Preflight; npm install y compilación pendientes por DNS del entorno. CSS de respaldo funcional, salida generada aún placeholder. No se añadió animate.css ni se copiaron recursos externos.

## Verificación antes de producción
- npm install, npm run build:aurora, mvn test, mvn spring-boot:run desde asurasCol.
- Validar consultas con datos ficticios; probar permisos y denegación de datos de configuración, documentos ambiguos, listas y paginación.
- Validar cada escritura en base de pruebas: cancelar, token repetido/caducado, sesión distinta, cambios concurrentes, observación, historial, transiciones que exigen formulario, día con registro previo y sin registro.
- Revisar modales de abandono por enlaces, cierre/recarga nativos, contrastes, blur horizontal, centrar/maximizar, cierre de Azoe, Dock y ventanas, navegación y accesibilidad en escritorio/móvil.
- Revisar estadísticas de rendimiento y probar Chrome/Edge/Safari. No se han ejecutado Maven ni pruebas DOM reales del sprint; no usar escrituras nuevas en producción hasta superar integración. Persistencia intermodular sigue reservada a arquitectura.
