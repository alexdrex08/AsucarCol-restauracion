# Beta 3 / Sprint 2 — analítica
- Se conserva el registro de presupuestos semanales como única entrada para calcular metas. No hay cambios de esquema.
- Formato COP es-CO con separadores y negativos; el campo de presupuesto acepta pesos enteros sin separadores o con puntos de miles y símbolo opcional.
- Icono fa-tag y ajustes de contraste acotados al módulo, sin refactor visual global.
- Comparativa semanal, variación, equivalentes A, cumplimiento unidades, acumulado hasta cada semana, distribución A/B y participación de asesores.
- El Excel Noviembre 2026 usa BG:BK para presupuesto/venta/diferencia/cumplimiento/variación, BL para equivalencia A, BM:BP para 110%, AC:AL para cumplimiento de unidades y AU:BB para marcaciones/facturas. El acumulado nuevo usa las ventas hasta la semana correspondiente, no ventas posteriores.
- Meta 110% = presupuesto mensual por 1,10, redondeado al peso superior. Porcentaje con denominador cero y presupuesto no asignado se muestran como no disponibles.
- Proyección nueva: venta registrada + promedio de días registrados por días calendario futuros. Hoy cuenta como transcurrido; un registro de cero es distinto de una ausencia. No extrapola si no hay registros y no considera turnos laborales. Los datos omitidos se advierten.
- Participación del equipo es un indicador adicional, distinto de MAR/FAC. No se asume un número fijo de asesores ni se distribuye automáticamente una meta individual sin conocer turnos.
- Pruebas: mvn "-Dtest=MarcacionCalculosTest,MarcacionAnaliticaTest" test desde asurasCol. Pendiente ejecutar Maven y comprobar render en navegador con BD de pruebas. No se cambia la versión de producción.
