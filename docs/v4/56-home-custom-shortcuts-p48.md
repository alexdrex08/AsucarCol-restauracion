# Sprint 6.3 P4.8 — Aurora Custom Shortcuts

P4.7 (e6f045f) aprobado 13/13. Se inicia P4.8 sin confirmación adicional.

## Accesos personalizados
- Home → Editar → + → Personalización → Acceso personalizado → tamaño 1×1 o 2×1. Aurora Search se abre encima del Home sin desechar el borrador. Sus destinos y registros autorizados ofrecen **Añadir** en lugar de navegar. Cerrar la búsqueda no crea ninguna tarjeta.
- Seleccionar un acceso personalizado durante la edición cambia el botón contextual a **Cambiar acceso**. Se conserva la instancia, posición y tamaño; el nuevo nombre se deriva del destino seleccionado. Cancelar recupera el destino anterior. Guardar confirma todos los cambios de Home en la revisión existente.
- Destinos con menú autorizado (sin Dashboard legado, Home recursivo ni URL libre), SPV y fichas de clientes. Para restauraciones se guarda el ID interno y solo la terminación SPV de cuatro dígitos; para clientes se guarda el ID interno y se muestra «Cliente · ID», no nombre, documento ni contacto. Los apartados usan el nombre conocido del registro de navegación. Los enlaces se generan al usarlos desde el registro y solo se muestran si el módulo sigue disponible en el menú. El controlador de destino conserva la autorización y la responsabilidad de verificar si un registro aún existe; el guardado de preferencias no concede acceso ni consulta de información comercial.
- El vínculo se guarda como metadato tipado en la superficie interna `home-shortcuts`: exactamente uno por instancia personalizada. El contrato de servidor valida la lista cerrada, IDs positivos, máscara, duplicados y correspondencia con el tablero. La revisión y la cuenta son las mismas que para Home, Fotos y Favoritos. La eliminación y el restablecimiento retiran los vínculos. No hay migración de base de datos ni almacenamiento del buscador completo, URLs arbitrarias, nombres ni contactos.
- El metadato no es un catálogo de presets reutilizables todavía; esa integración con Favoritos/Azoe 2 será posterior. La creación y selección de accesos no ejecuta ninguna operación comercial. El selector comparte ciclo de sesión, consultas, abortos, foco y animaciones del buscador habitual. Las rutas del módulo siguen usando sus controles de acceso existentes.

## Validación
Probar creación por apartado, SPV y cliente, reemplazo sin cambio de geometría, cancelación del buscador y de edición, recarga, eliminar, reset, separación por cuenta, cambio de permisos, mobile y temas. Las suites JavaScript simulan DOM/HTTP; ejecutar Maven y LAB en el entorno local con datos aislados.

Próximo: cierre de calidad y regresión de Sprint 6.3; catálogo de presets personales de Azoe 2 y anotaciones de restauraciones siguen pendientes, además de búsqueda conversacional por nombre parcial.
