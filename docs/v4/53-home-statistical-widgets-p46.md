# Sprint 6.3 P4.6 — Aurora Statistical Widgets

P4.5 (4b0694b) aprobado por el usuario tras aclarar el funcionamiento de Favoritos.

## Catálogo estadístico

- Restauraciones por estado: cantidad de registros activos agrupados por el nombre de estado actual. Restauraciones por tipo: cantidad activa agrupada por la descripción del tipo. Cada serie contiene hasta cinco categorías. Si hay más, conserva las cuatro principales y agrupa las restantes en Otros; el total incluye todos los registros. El orden es estable, descendente por cantidad con desempate por nombre. Las categorías sin clasificación se agrupan explícitamente.
- Actividad de los últimos siete días: restauraciones activas creadas entre hoy menos seis días y hoy, inclusive (Bogotá). Se rellenan días sin registros con cero. No es el total de semana comercial; si se pide también el widget de semana comercial, se reutiliza el tramo desde el domingo para evitar una segunda consulta y garantizar coherencia.
- Cada gráfico admite 2×1 (total y gráfico compacto), 2×2 (etiquetas y cifras) y 3×2 (además porcentaje por categoría o promedio diario). Proyección móvil usa dimensiones visibles, sin alterar la persistencia. Las vistas previas son esqueletos neutrales, sin valores comerciales ficticios.
- Gráficas CSS nativas, sin nuevas dependencias, sin carga de Chart.js ni solicitudes a terceros. Etiquetas accesibles con cantidades completas; estados cero, error y datos pendientes explícitos. Se permite abrir el listado autorizado de restauraciones, guardar y marcar favoritos.
- DTO de series opcional y revisado, sólo etiqueta de categoría/fecha y cantidad agregada; sin clientes, SPV, contactos, identificadores de registros ni nuevos filtros. Consultas escalares agrupadas con límites de fecha; nunca se cargan entidades completas. La lectura sigue bajo el endpoint existente con guardas de sesión, CSRF, límite de frecuencia y no-store. Sin cambio de tablas ni migración.
- El Dashboard anterior y sus rutas existentes permanecen sin modificaciones. No se introduce un ranking de clientes ni se expone información individual.

## Validación

Pruebas del catálogo, lector, DTOs inválidos, proyección compacta, favoritos, persistencia, render y recarga. Pruebas Java añadidas para agregados, agrupación Otros, fechas, formatos y ceros. Maven, consultas contra BD real y validación visual física corresponden al entorno LAB del usuario.
