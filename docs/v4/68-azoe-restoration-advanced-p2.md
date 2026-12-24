# Sprint 6.6 P2 — Azoe: consultas avanzadas de restauraciones

Base aprobada d5ebbb2 (P1, 8/8). Rama beta-4/sprint-6.6-azoe-queries; stable/3.3 no forma parte de esta entrega.

## Comportamiento
- Gramática determinista local; sin LLM, servicios externos, nuevos permisos, dependencias, migraciones o endpoints.
- Fecha de creación (no eventos de cambio de estado), calendario de restauraciones, rango inclusivo máximo 371 días. Semana domingo–sábado según el contrato P1. Fechas futuras no cuentan como cero; las lecturas incluyen el día en curso únicamente como parcial.
- Filtros por cuenta autenticada («mis» / «he subido»), estado actual y cliente identificado de manera inequívoca. El nombre del cliente va al final del enunciado. Se mantiene el universo de lectura autenticada ya existente, no se introduce nuevo acceso a recursos.
- Comparación de mismo tipo: periodos cerrados completos; si alguno sigue abierto, igual número de días terminados, excluyendo hoy. El modo puede explicitarse. Base cero: porcentaje no calculable.
- Desglose por día, semana, mes o estado actual. Los grupos temporales vacíos cuentan cero; máximo 53 grupos temporales por respuesta y 100 estados. No se truncan totales.
- Ejemplos: «Cuántas restauraciones he subido entre 01/12/2026 y 15/12/2026», «Lista de restauraciones en Garantía del 1 al 15 de diciembre de 2026», «Restauraciones por estado este mes», «Compara restauraciones este mes con el mes pasado». Ajustar fechas en LAB.
- «Y por estado» reutiliza los filtros de la consulta anterior. Una consulta nueva no presupone la selección anterior.

## Selecciones exactas
La lista muestra hasta ocho registros. Se captura la página real y, solo cuando el total es <=200 y coincide la lectura completa con la página visible, una referencia al conjunto completo. Se conservan únicamente ID/SPV, revisión, total, fecha y alcance en la conversación. El usuario debe elegir «Seleccionar página actual» o «Seleccionar conjunto completo». Cinco minutos de vigencia desde la captura, sin prórroga por refinamiento. Sin conjunto completo si excede límite o es inconsistente. Una nueva lectura/paginación sustituye la captura; cambio de cuenta, limpiar chat o caducidad la invalidan.

«Excluye SPV [completo]», «Solo SPV [completo]» reducen únicamente la selección vigente, un SPV ajeno/incompleto/duplicado no amplía la selección. «Ver selección», «Página siguiente de selección», «Cuántas quedaron» y «Cuántas de la selección están en Tienda» operan sobre exactos ID/SPV; esta última verifica identidad y vuelve a leer el estado actual, sin incorporar nuevas coincidencias. Un SPV individual pulsado constituye consulta explícita. Cualquier operación sobre el conjunto es de solo lectura en P2: no se generan modificaciones ni confirmaciones masivas sobre referencias implícitas. Operaciones anteriores con SPV explícitos conservan sus guardas.

## Evidencia / gate
67 comprobaciones puras Java (gramática, restricciones y seguridad), 37 UI simuladas (regresión y nuevos casos), regresión 58 suites JS en copia aislada. Sintaxis Java de cambios comprobada; Maven, JUnit de servicio, JPQL/MySQL y LAB no ejecutados en el entorno de entrega. Ejecutar AzoeAdvancedRestorationTest, AzoeAdvancedRestorationServiceTest y pruebas completas. Usar LAB, no producción. Aceptación del usuario pendiente.

Arranque de V4, desde asurasCol:
```bash
mvn spring-boot:run -Dspring-boot.run.arguments="--app.aurora.glass-beta=true"
```

P3: consultas de marcaciones y presupuesto comercial. P4 clientes/reportes/exportaciones; P5 calidad de respuestas. Escritura sobre conjunto explícito queda en 6.7, subordinada a planificación, revalidación y confirmación.

## P2.1 — frases naturales y guía de validación
Resultado P2 a14c4d9: el usuario informó 17/17, incluidas Maven y LAB; además detectó que «restauraciones entre el 1 de enero de 2026 hasta hoy» era rechazada. Se corrige antes de iniciar P3. La fecha relativa se resuelve una única vez con la fecha del servidor; se aceptan artículos, «entre… y/hasta…», «desde… hasta/a…», «de/del… a/al/hasta…», con fechas completas o días relativos. Los rangos cortos del mismo mes explícito también admiten artículos. Una fecha absoluta requiere año, ambos límites deben estar indicados, ordenados y caber en 371 días inclusivos. Hoy es parcial. No se infieren límites omitidos. Se reconocen expresiones de recuento como «hay», «se han registrado» y «he hecho» (esta última propia). La frase de nueva lista explícita no se confunde con una referencia contextual y bloquea el SPV anterior incluso si falla la red.

Sentencias para probar en LAB (sustituir nombres por clientes existentes y fechas cuando corresponda):

| Sentencia | Resultado esperado |
| --- | --- |
| Restauraciones entre el 1 de enero de 2026 hasta hoy | Total por fecha de creación, periodo parcial |
| Cuántas restauraciones hay desde ayer hasta hoy | Total de dos días |
| Cuántas restauraciones he subido desde el 1 de diciembre de 2026 hasta hoy | Total propio |
| Cuántas restauraciones he hecho en Garantía desde ayer hasta hoy | Total propio, estado actual Garantía |
| Muéstrame la lista de restauraciones entre ayer y hoy | Lista explícita, nueva captura |
| Lista de restauraciones en Tienda de los últimos 7 días | Listado de estado actual Tienda |
| Lista de restauraciones en Tienda de los últimos 7 días del cliente Héctor | Filtro cliente solo si es inequívoco |
| Restauraciones por mes desde el 1 de enero de 2026 hasta hoy | Desglose mensual |
| Restauraciones por semana de los últimos 30 días | Desglose semanal |
| Restauraciones por día de los últimos 7 días | Desglose diario |
| Restauraciones por estado este mes | Desglose por estado actual |
| Compara mis restauraciones de noviembre de 2026 con octubre de 2026 | Comparación completa propia |
| Compara restauraciones este mes con el mes pasado | Días terminados equivalentes |
| Entre hoy y ayer (con prefijo Restauraciones) | Aclaración; no consulta |

Secuencia contextual: contar un rango, preguntar «Y por estado», volver a «Ver lista» y «Seleccionar página actual» (o conjunto completo disponible). Después emplear «Cuántas quedaron», «Cuántas de la selección están en Tienda», «Excluye SPV [completo]», «Solo SPV [completo]» (referencias reales de la selección) y «Ver selección». Intentar cambiar esas restauraciones debe seguir bloqueado.

Evidencia P2.1: 138 comprobaciones puras Java, 39 UI simuladas y 58/58 suites JS. Sintaxis cambios Java comprobada. AzoeAdvancedRestorationTest, prueba de servicio adicional y LAB pendientes de validación del usuario. Rama experimental solamente.
