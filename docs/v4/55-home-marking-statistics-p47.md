# Sprint 6.3 P4.7 — Aurora Commercial Statistics

P4.6.1 (d02960f) aprobado 12/12. A partir de una aprobación completa se avanza directamente a la siguiente entrega.

## Estadísticas de Marcaciones
- **Ventas de la semana**: suma de ventas reales, con tarifas históricas de cada registro, de domingo a hoy (zona Bogotá). Evolución diaria; un día no registrado se distingue del cero registrado.
- **Faltante de meta**: presupuesto semanal menos ventas registradas, con mínimo cero; una meta ausente o cero no se interpreta como alcanzada.
- **Comparativa semanal**: ventas de la semana actual y de la anterior, hasta el mismo día de la semana. Se informa la cobertura de ambos periodos; sin registros previos no hay comparación. Variación porcentual solo con cobertura completa y base anterior positiva.
- Galería Estadísticas, formatos 2×1 y 2×2; ventas y comparativa también 3×2. Vista previa sin información comercial, Favoritos y persistencia por cuenta con el contrato existente. La presentación se adapta al tablero táctil sin escribir la distribución. No cambia el esquema de base de datos ni la lógica de edición de Marcaciones.

El servicio reutiliza la tienda configurada y consulta únicamente fuentes requeridas. El DTO solo contiene totales, días y periodos; sin parámetros arbitrarios, identidad de cliente ni registros personales. Se rechazan respuestas incompatibles y se mantienen las guardas existentes. Las pruebas automatizadas de JS usan DOM/HTTP simulados; Maven, LAB y dispositivos requieren validación real.

## Continuidad
- Siguiente: accesos personalizados con Aurora Search como selector, sustitución mediante Cambiar acceso, nombre y destino autorizados; posterior conexión con Azoe 2.
- Azoe 2: búsqueda de clientes por nombre parcial y tolerancia de tildes; conservar intención de consultar restauraciones, aclarar solo ambigüedad real y mostrar tarjetas de coincidencias con selección explícita, sin inventar registros.
- Operativa: anotaciones independientes en el historial de restauraciones, sin modificar su estado efectivo; integrar creación con Azoe bajo las mismas confirmaciones y permisos.
