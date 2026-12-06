# Beta 3 / Sprint 1 — base funcional

- Nueva ruta /marcaciones, acceso desde menú lateral y cabecera.
- Registro diario A y B; tarifas iniciales 15000 y 27000 COP congeladas en cada registro.
- Presupuesto por domingo de inicio; semana completa de domingo a sábado. Inferencia a validar: el mes comercial es el mes del martes de esa semana. Coincide con los bloques observados de septiembre a diciembre de 2026.
- El presupuesto mensual es la suma de las semanas asignadas; el cumplimiento mensual se oculta hasta configurar todas las semanas. Presupuesto cero no produce un porcentaje.
- Registro diario y por asesor reemplaza el total de la clave, no agrega incrementos. Código de asesor interno; sin datos reales de la hoja.
- Presupuesto editable por ADMIN; demás usuarios autenticados registran y consultan. CSRF habilitado específicamente para nuevas rutas. El resto del sistema conserva su configuración anterior (CSRF deshabilitado: deuda de seguridad a corregir antes de producción).
- Se usa TIENDA_CODIGO de configuración. Sin clasificación de artículos ni tipo C. Sin importación histórica.
- Script SQL aditivo opcional cuando se mantiene ddl-auto=update; usar copia de seguridad y base de prueba.
- Prueba unitaria MarcacionCalculosTest. Ejecutar desde asurasCol: mvn -Dtest=MarcacionCalculosTest test; luego mvn clean test con base de pruebas configurada.
- Pendiente de validar ejecución completa, edición desde historial, cambios concurrentes, permisos operativos, tarifas configurables por vigencia, fórmulas adicionales de asesor, importación, exportaciones, asistente y rediseño global. No se modifica la versión oficial todavía.
