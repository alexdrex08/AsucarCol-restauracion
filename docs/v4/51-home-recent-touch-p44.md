# Sprint 6.3 P4.4 — Aurora Recent Restorations & Touch Editing

P4.3 (7b334bb) aprobado por el usuario 14/14.

- Restauraciones recientes: hasta cinco restauraciones activas, ordenadas por fecha de creación descendente. Sólo ID técnico para la ruta interna autorizada, sufijo SPV enmascarado, estado y fecha. No se incluyen documentos, nombres ni datos de contacto. Tamaños 2×1, 2×2 y 3×2, con hasta 1, 3 y 5 filas respectivamente. El acceso al detalle conserva las guardas existentes.
- Entregas de hoy: conteo activo según fecha real de entrega y día de Bogotá. Tamaños 1×1 y 2×1. Los widgets sin registros devuelven cero.
- El editor compacto permite arrastrar y redimensionar directamente, congelando la proyección temporal durante el gesto y utilizando las transacciones canónicas. Al soltar se restaura la proyección y la redistribución; cancelar revierte. Swipe en los gaps, controles de página y ajustes de tamaño existentes para movimientos entre páginas y formatos que superan la vista compacta.
- Sin migración de esquema, sin persistencia de datos comerciales en el layout. Conserva el catálogo y los permisos existentes.

Validación: suites JavaScript locales; Maven, MySQL/LAB y gestos en iPhone/iPad pendientes de comprobación en el entorno del usuario.
