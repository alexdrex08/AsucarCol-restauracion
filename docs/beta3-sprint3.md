# Beta 3 / Sprint 3
- Confirmación al sobrescribir registro diario/asesor y al guardar presupuesto. Se consulta ID y versión; el servidor rechaza cambios concurrentes o reemplazos no confirmados. Los valores variables se insertan como texto, no HTML.
- Exportaciones autenticadas por día, semana domingo-sábado, mes/año comercial (martes de referencia) o intervalo inclusivo de hasta 371 días.
- XLSX con seis hojas, números reales y formatos COP/porcentaje; PDF paginado; CSV UTF-8 BOM delimitado por punto y coma, sección por fila y columnas comunes. Todos utilizan el mismo reporte.
- No se incluyen datos de clientes ni contraseñas; solo código de tienda, cantidades, presupuestos y códigos internos de asesor. No se publica ningún dato del Excel real.
- En intervalos parciales el presupuesto se prorratea a dos decimales, distribuyendo centavos por diferencia acumulada para conservar exactamente el total de cada semana. La meta diaria redondeada de la vista previa puede diferir hasta un centavo. Se distingue presupuesto ausente de cero y registro ausente de venta cero. Los totales presupuestales incompletos no generan cumplimiento.
- Las metas 100% y 110% del reporte se refieren al rango exportado; no se presentan como mensuales si el rango es otro. No se exporta todavía una proyección histórica ni todos los indicadores específicos de la pantalla de analítica.
- Dependencias fijadas: Apache POI 5.5.1 y PDFBox 3.0.7. No hay cambios de base de datos.
- Pruebas: mvn "-Dtest=MarcacionCalculosTest,MarcacionAnaliticaTest,MarcacionReporteTest" test. Verificar descargas, modales y temas en navegador. No se ha ejecutado Maven en el entorno del asistente.
