# Sprint 6.2 P2 — Aurora Placement & Reflow Engine
Base cb183a4 aprobada 14/14. Rama beta-4/sprint-6.2-layout. LAY-002/003, contrato 35; alcance original 12/16/17. Se añade static/js/aurora-layout-placement.js y suite sin conectar al head o vistas; el modelo 35 no se altera.

## Contrato del motor
`window.AuroraLayoutPlacement`, versión 1, depende de `AuroraLayoutModel` v1; no carga DOM, red, persistencia, recursos de cliente, renderers ni servicios de negocio. Déficit de permisos o tipos se define a partir del descriptor permitido; autorización real permanece en 6.3/servidor.
- `propose(surface, grid, current, operation)` valida snapshot de partida y operación. Éxito = `{ok:true,value:{candidate,strategy,changedInstances}}`; error = `{ok:false,error:{code,...},fallback}`. Fallback es candidato original validado y congelado, o null si base/esquema inválido. No cambia revisión, viewport, superficie, identidades, tamaños de vecinos ni orden de array; no guarda nada.
- `move`: instanceId, x, y. No cambia tamaño ni tipo.
- `resize`: instanceId, w, h y opcionalmente par x,y para agarraderas con otro anclaje; por defecto esquina superior izquierda original. No aplica clamp silencioso ni escala por debajo del mínimo.
- `add`: placement completo del modelo P1; verifica tipo/cardinalidad, ID y límites. `remove`: instanceId; conserva posiciones restantes y rechaza retirar secciones obligatorias.
- Operaciones son objetos de datos estrictos, sin propietario, campos arbitrarios ni código. Solo validación sintáctica de baseRevision, sin concurrencia real.

## Colocación determinista
1. Validar base, rectángulo objetivo y candidato directo con P1. Sin colisión: estrategia direct. Fallar de inmediato si shape, tamaño, ID, cardinalidad o límites imposibles.
2. Colisión: objetivo anclado exactamente donde lo solicitó el usuario. Mantener sin movimiento las secciones que no lo intersectan; recolocar las desplazadas en orden de lectura original, preferir posición disponible más cercana por distancia Manhattan; empate por fila, columna e identificador. Estrategia local-reflow, no auto-reducir ni eliminar vecinos.
3. Si local no alcanza: full-reflow, objetivo anclado y búsqueda iterativa de alternativas para el resto, área mayor primero y desempate orden de lectura. Orígenes se obtienen del punto preferido, bordes del grid y rectángulos ya colocados, con enumeración exacta de todas las posiciones si la cuadrícula bounded de cada rectángulo tiene hasta 256 orígenes. Heap de orígenes ordenados por cercanía permite evaluación perezosa y evita crear el producto cartesiano masivo. No cambia tamaños de otros elementos ni altera el orden canónico del array. Verificar candidato definitivo completo otra vez con P1, incluso después de reflow.
4. Si no hay solución: no-space cuando área total supera el espacio finito, no-placement-found cuando búsqueda no encuentra alternativa y search-budget-exhausted cuando excede el presupuesto. No afirmar prueba matemática de inexistencia en el caso general; estrategia y presupuestos son decisiones técnicas del P2 que se medirán antes de acoplar a gestos. Presupuesto de trabajo local 10000 unidades y global 50000, contabiliza generación de posiciones y comprobaciones de ocupación. No es límite de cantidad de widgets ni umbral de rendimiento de producción. En cuadrículas scroll no hay límite artificial de filas, pero se respetan ancho y enteros seguros; no se recorre una región de posiciones inmensa linealmente.

## Transacción por gesto
`beginTransaction(surface,grid,current)` valida base y crea controlador independiente congelado. `preview(operation)` simula siempre desde inicio del gesto (sin deriva ni acumulación de movimientos vecinos); solo sustituye lastValid ante éxito y, ante fallo, devuelve el último candidato válido como fallback.
- `state()` devuelve phase, initial, lastValid.
- `drop()` devuelve último candidato válido, incluso si el último intento era inválido. Si todos fueron inválidos, conserva inicial.
- `cancel()` restaura inicio del gesto íntegro.
- Después de soltar/cancelar no se aceptan más operaciones en ese controlador. No guarda preferencias. P3 coordina múltiples gestos, cancelar modo edición completo y accesibilidad; 6.3 maneja confirmación y persistencia por cuenta.

## Evidencia (sin UI operativa)
712 comprobaciones P2 ejecutadas en Node v24.24.0: solución directa/local/global, move/resize/add/remove, política scroll y bounded, entradas inválidas, reflow sin pérdida, transacción, determinismo, 120 casos de grilla compacta comparados con oráculo independiente de ocupación/packing, densidad/espacio sintético y agotamiento controlado. 400 rectángulos densos y 100 dispersos son fixtures matemáticos, no garantía de capacidad real. 45/45 suites JS pasaron en copia aislada de pruebas y fuentes de la base. Maven, navegador y DB no ejecutados aquí; no se ha medido fluidez por frame ni validado touch/teclado. No se modificó head, UI, API, datos, estilos o 3.3.1.

## Validación P2
- [ ] Commit y rama correctos; aprobación P1 registrada.
- [ ] Suite P2 712/712.
- [ ] Regresión JS 45/45; Maven y LAB con BD/archivos separados.
- [ ] Colocación directa conserva las secciones no afectadas.
- [ ] Mover a una celda ocupada recoloca vecinos; objetivo fijo.
- [ ] Resize respeta formas y límites; conserva tamaños ajenos.
- [ ] Si reflow local no basta, se busca distribución global válida.
- [ ] Home bounded no supera sus límites; scroll operativo mantiene extensión vertical.
- [ ] Añadir/quitar respetan tipos, IDs y secciones obligatorias.
- [ ] Sin solapamiento, pérdida de secciones ni mutación de base.
- [ ] Resultado determinista al repetir operación y casos contra oráculo.
- [ ] Falta de espacio o búsqueda limitada conservan fallback válido.
- [ ] Preview inválido no sustituye último válido; drop lo conserva.
- [ ] Cancelar gesto restaura posición original y evita reutilizar transacción cerrada.
- [ ] El motor no escribe en servidor ni almacena datos; UI sigue intacta.
- [ ] Se mantiene alcance de Home, edición accesible y persistencia futura.

Siguiente P3: interacción sobre preview original e independiente, editar mediante lápiz, tarjeta resumen, gestos/resize/puntero/táctil/teclado, cancelación global de edición; antes de integrar vistas comerciales. Deuda NAV-P4-04 y referencia Home 31 se conservan.


## Aprobación posterior
Usuario reporta 3/16 inicialmente (commit, 712 comprobaciones, 45 suites/Maven/LAB). Se revalidaron de manera autónoma 249 + 712 comprobaciones y 45/45 suites; módulos locales idénticos al commit. Usuario aprueba explícitamente P2 y pide no desarrollar laboratorios independientes; revisar experiencias reales cuando se integren. No se alteró P2 ni se publicó preview. Visual pendiente.
