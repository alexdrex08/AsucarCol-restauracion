# Beta 3 — Sprint 5
## Aurora Glass
- Identidad pastel extraída del logo Asuras (azul profundo, aqua, coral, rosa y ámbar). Referencia: conversación Portafolio Monocromo, Aurora Glass: el color nace en el fondo, superficies transparentes y blur; no tarjetas individualmente multicolor.
- Hoja compartida liquid-glass.css, variantes claro/oscuro, fallback sólido, foco visible y reducción de movimiento/transparencia. Barra superior y sidebar con navegación existente, toggle sol/luna que conserva el mecanismo de preferencia.
- Marcaciones: semana elegible, cumplimiento mensual y semanal, faltantes, equivalencias A/B, ritmo y registro diario arriba. Presupuestos, analítica, historial, asesores, exportación expandibles. Se mantienen los formularios, validaciones y cálculos anteriores. Previsualización de venta antes de guardar.
- Pantallas de autenticación sin tarjeta, fondo común, no se cambia el flujo de auth. Modales con scroll.
## Azoe 0.2
- Panel flotante en cabecera compartida de las pantallas autenticadas, historial de hasta 30 turnos en HttpSession (no BD ni localStorage). Se conserva al navegar, se elimina con limpiar/cerrar sesión. Misma conversación si se abren dos pestañas en la sesión.
- Selección por SPV completo, coincidencias de nombre, opciones numeradas y ordinales, restauraciones de clientes, llegada a tienda, último cambio real (excluye comentarios), fecha de entrega/devolución/creación, estado, historial y guías. Contacto limitado a disponibilidad; enlace a ficha con permisos existentes.
- Consultas de marcaciones ampliadas: fechas ISO/dd/mm/fecha natural, hoy/ayer/anteayer/mañana, selector de fecha para ambigüedad, meta del día con equivalencias y ritmo semanal; conversiones A/B a COP. Consultas previas de 0.1 preservadas.
- Sin IA, sin API externa, solo lectura. POST con CSRF, respuestas no cacheadas; texto dinámico mediante textContent. Se utiliza el mismo alcance de acceso autenticado que las pantallas de clientes/restauraciones (no existe aislamiento multitienda de esos módulos en la base anterior).
- Búsqueda por SPV exacta con DAO existente. Nombre normalizado y coincidencias parciales por tokens; hasta 10 opciones, no se elige automáticamente cuando hay varias. No se exponen identificaciones completas, teléfonos ni correos en el chat.
- No se cambia esquema, ni se introduce dependencia. No se importan datos de cliente reales al repositorio.
## Validación pendiente
- Maven y renderizado real con base de pruebas; revisar pantallas antiguas con estilos propios. Seguridad heredada: CSRF deshabilitado en cadena general, rutas de acceso/contacto y políticas legales requieren revisión separada antes de producción.
- Consultas naturales limitadas a reglas conocidas, no todas las frases posibles; probar homónimos, opciones, cambios de tema, movilidad y teclado. No se declara conformidad WCAG sin auditoría.

- La rama identifica la compilación como 3.0-beta en app.version y novedades. No actualiza la configuración persistida version_sistema ni fusiona main.
- Pruebas nuevas AzoeServiceTest: fechas, selección ordinal, SPV, llegada, exclusión de comentarios en último cambio, consulta de cliente, meta diaria y conversiones. Ejecutar mvn "-Dtest=MarcacionCalculosTest,MarcacionAnaliticaTest,MarcacionReporteTest,MarcacionAsistenteTest,AzoeServiceTest" test.
- La referencia de fecha concreta usa meta del día prorrateada y, por separado, ritmo semanal; no presupone turnos. Búsquedas de nombre todavía utilizan los servicios de listado existentes; se recomienda paginar/indexar si crece el volumen.
- La versión global de Azoe sustituye el panel antiguo de Marcaciones en la UI; la ruta v0.1 y su motor se conservan por compatibilidad.

- El toggle sol/luna y cerrar sesión permanecen visibles en el navbar aun cuando el menú de navegación móvil esté plegado. Los seguimientos de marcaciones conservan el tipo A/B si no se indica otro.
