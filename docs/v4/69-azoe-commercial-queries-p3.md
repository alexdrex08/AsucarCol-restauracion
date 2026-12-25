# Sprint 6.6 P3 — consultas comerciales de Azoe

Base: 09c0790 (P2.1 aprobado). Rama beta-4/sprint-6.6-azoe-queries.
Lecturas de marcaciones, ventas y presupuestos de la tienda activa. No hay nuevas
escrituras, integraciones externas, cambios de base de datos ni permisos.

## Contrato operativo

- A/B/ambos tipos para cantidades y ventas. Las ventas se calculan con las
  tarifas históricas de cada registro diario, no con las actuales.
- Semanas domingo–sábado; el martes determina el mes comercial. Un mes o año
  comercial puede cruzar los límites calendario. Rangos exactos inclusivos;
  máximo 371 días, 53 grupos. Hoy se incluye en una consulta simple; en una
  comparación equivalente se excluye la jornada en curso de ambos intervalos.
- Metas semanales completas, incluso si todavía no han empezado; un presupuesto
  ausente no equivale a cero. Se informa la cobertura y el subtotal configurado.
  Cumplimiento = venta registrada / presupuesto completo. No se extrapolan
  importes ni se sustituye la meta por una meta diaria o al 110%.
- Día sin registro, día registrado con cero y periodo futuro son distintos.
  Comparaciones informan cobertura y no calculan porcentajes con base cero o
  sin datos. Un único código de tienda resuelto por el servidor en cada lectura.
- Desglose diario, semanal y mensual para ventas/cantidad; semanal y mensual
  para presupuesto. No se combinan comparación y desglose en la misma petición.
- El contexto conserva filtros y métrica de lectura, nunca habilita una escritura
  implícita sobre una restauración anterior. Los flujos previos siguen separados.

## Validación LAB

- «Ejemplos de consultas de marcaciones»
- «Cuántas marcaciones tipo A desde ayer hasta hoy»; luego «Y solo tipo B»,
  «Y ventas», «Y por día», «Y ambos tipos».
- «Ventas por semana de los últimos 30 días».
- «Ventas del 1 al 15 de diciembre de 2026».
- «Compara ventas este mes con el mes pasado»; luego «Y solo tipo A».
- «Presupuesto por semana este mes comercial».
- «Cumplimiento del presupuesto este mes comercial».
- «Presupuesto por mes este año comercial».
- «Ventas desde mañana hasta mañana» (periodo no iniciado).
- «Ventas de todas las tiendas desde ayer hasta hoy» (aclaración, sin lectura).
- «Presupuesto tipo A este mes comercial» (aclaración).
- Volver a las consultas de necesidad diaria, anotaciones, guías y navegación.

Verificar que las fechas comerciales coinciden con Marcaciones, contrastar los
totales con datos LAB, y comprobar que no cambia ningún registro. Ejecutar la
suite JS completa y Maven, incluidas AzoeAdvancedMarkingTest,
AzoeAdvancedMarkingServiceTest y MarcacionAdvancedReadTest.

Arranque:
`mvn spring-boot:run -Dspring-boot.run.arguments="--app.aurora.glass-beta=true"`

Comprobaciones en entorno de entrega: 160 nuevas Java puras, 138 de lenguaje de
restauraciones, 13.042 del contrato, 42 de UI Azoe; sintaxis de 9 archivos Java.
Maven, pruebas de integración, suite JS completa del commit final y aceptación
LAB quedan pendientes del usuario. No publicar a producción.
