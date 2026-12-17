# Sprint 6.2 P1 — Aurora Layout Model & Constraints
Base aprobada 9becc18, rama beta-4/sprint-6.2-layout. LAY-001–004, WGT-001/002 y HWS-001–004 se mantienen como alcance, 12/16/17 prevalecen. P1 establece el modelo geométrico puro y validación de candidatos; implementación no conectada a pantallas operativas. Las dimensiones de ejemplo son fixtures, no decisiones de producto.

## Contrato v1 de datos
`window.AuroraLayoutModel` — archivo static/js/aurora-layout-model.js. Sin dependencias, DOM, almacenamiento, red, código de renderer o datos comerciales. Carga aislada en pruebas; no incluido aún en head. Toda operación devuelve snapshot nuevo congelado o error tipado congelado, no modifica entradas ni persiste resultados.
- SurfaceDescriptor: `{id,schemaVersion:1,placementPolicy,sections}`; política `bounded` para espacio finito (Home escritorio) o `scroll` para vistas operativas con extensión vertical. No se asignan todavía políticas o límites a vistas existentes.
- SectionDescriptor: `{id,summaryRenderer,fullRenderer,minW,minH,maxW,maxH,minInstances,maxInstances,allowedShapes?}`. Claves de renderizador, no funciones ni HTML/URLs. Restricción por rango de ancho/alto o lista de rectángulos explícitos si el contenido lo exige. Cada descriptor declara cardinalidad: min 1 para sección obligatoria de vista, por ejemplo; min 0 para widget opcional; max positivo o null (sin máximo por tipo salvo espacio/modelo de catálogo). No fijar doce widgets o S/M/L ni convertir cada control de formulario en widget.
- GridDescriptor: `{columns,rows}`. Columnas enteras positivas; para bounded, filas enteras no negativas (0 significa sin espacio vertical y permite layout vacío); scroll usa rows:null, no altura artificial. Grid se ofrece al motor después de medir espacio útil; P1 no calcula unidad en píxeles, resolución ni breakpoints.
- LayoutCandidate: `{schemaVersion:1,surfaceId,baseRevision,viewportClass,placements:[{instanceId,sectionType,x,y,w,h}]}`. Posición x/y en unidades abstractas enteras desde 0, w/h positivos, suma segura. ID único de instancia; ID de tipo conocido en el descriptor de esa superficie. Revisión no negativa, preservada pero no comparada con servidor. ViewportClass es token estipulado por futura adaptación, no clasificación fija. Tokens de IDs/renderer/viewport de 1–80 caracteres alfanuméricos minúsculos con guion (decisión técnica v1, no límite de diseño).
- No admitir propietario, resultados, datos comerciales, parámetros arbitrarios ni campos extra en el candidato. La autorización real, límites de payload, renderers existentes y concurrencia se revalidarán en servicio 6.3; un tipo declarado no concede permiso. Contrato para objetos de datos JSON; no admite objetos ejecutables ni funciones en descriptors.

## API
| Función | Resultado |
|---|---|
| defineSurface(descriptor) | Valida estructura, versiones, IDs, rangos, formas y cardinalidades; snapshot o error |
| validateGrid(surface,grid) | Valida política de espacio |
| validatePlacement(surface,grid,p) | Valida una instancia, tipo conocido, tamaño por sección y espacio; no valida otras instancias |
| validateCandidate(surface,grid,candidate) | Valida versión/superficie, unicidad, geometría, cardinalidad y colisiones del conjunto |
| overlaps(rectA,rectB) | true/false; null si geometría inválida; contacto de bordes no es solapamiento |

Los resultados de validación tienen forma `{ok:true,value}` o `{ok:false,error:{code,index?,otherIndex?}}`; índices de declaración/placement según operación, no datos privados. En validateCandidate el orden es: validar esquema y grid, instancias y límites, tipos/duplicados/máximos, mínimos exigidos y pares de colisión. Rechazar sin devolver candidato parcialmente válido. Los rectángulos semiabiertos ocupan [x,x+w) y [y,y+h); colocar dos bordes contiguos es válido. Overflow y dimensiones decimales/negativas inválidas. El detector de pares P1 es cuadrático; antes de integrar entradas no confiables, medir tamaño/carga y establecer límite de payload validado, o mejorar detección sin cambiar semántica.

## División de 6.2
| Fase | Objetivo |
|---|---|
| P1 (esta entrega) | Modelo, restricciones, integridad, validación y errores. |
| P2 | Colocación y reflow deterministas; modificar una sección y recolocar otras, último candidato válido al soltar, no pérdida, rollback y pruebas de casos complejos. |
| P3 | Modo edición, tarjetas de resumen y adaptador de interacción (drag, resize, touch, teclado, cancelar). Preview aislado antes de tocar vista comercial. |
| P4 | Catálogo real de widgets, estados de disponibilidad, permisos, fuentes y renderizadores. |
| P5 | Pruebas deterministas, transiciones, fallos, regresión y aceptación. |

6.3 realiza integración real por etapas, persistencia/revisiones/reset global propio, Home flotante y cobertura según geometría. No reservar datos de clientes en el candidato ni almacenar adaptación móvil en lugar del layout original. La referencia de animaciones de 31, requisitos de Home y deuda de 6.4 siguen vigentes.

## Ejemplos de fixtures (NO catálogo definitivo)
- Candidato Home vacío: válido, incluyendo una superficie con 0 filas si no hay espacio.
- Contador: rango 1–3 x 1–2; gráfico: lista de formas 2x1, 4x2, 8x3. Formas horizontales válidas, tamaño fuera de rango o no admitido rechazado.
- Vista con formulario y tabla obligatorios: scroll vertical legítimo; no puede eliminar una sección ni duplicarla. Límite de ancho de ejemplo 32 unidades demuestra que no existe límite global 16.
- 15 contadores de 1x1 en una grilla 5x3 son válidos si cada descriptor y espacio lo admiten. No es el máximo de Home ni promesa de rendimiento con cantidad arbitraria.

## Evidencia
249 comprobaciones de Aurora Layout Model P1 ejecutadas en Node v24.24.0, incluyendo oráculo independiente de ocupación discreta, colisiones, límites, cardinalidad, invariantes e inmutabilidad. 44/44 suites JS ejecutadas en copia aislada de la base y dependencias recuperadas; no es clon completo, Maven ni navegador/DB no ejecutados aquí. No se alteró head, módulos comerciales, APIs, flags, políticas, DB ni ramas estable/anterior. P1 pendiente de aprobación del usuario.

## Validación P1
- [ ] Nueva rama y commit correctos, 6.1 aprobado documentado.
- [ ] Suite Layout Model: 249/249.
- [ ] Regresión JavaScript: 44/44.
- [ ] Maven y LAB arrancan con BD/archivos aislados.
- [ ] Identificadores y versión válidos; descriptor inválido rechazado.
- [ ] Rangos propios y formas rectangulares válidos; tamaños indebidos rechazados.
- [ ] Home bounded, cero espacio y vacío tratados sin exceso.
- [ ] Vista scroll conserva contenido bajo el viewport; ancho respetado.
- [ ] Secciones obligatorias conservadas; duplicados, tipo desconocido y cardinalidades rechazados.
- [ ] Colisiones rechazadas y contacto de bordes aceptado.
- [ ] Candidatos inválidos no cambian el layout original ni guardan resultados.
- [ ] Candidato sin datos comerciales/propietario/código arbitrario; revisión preservada.
- [ ] Se distingue P1 del futuro reflow, edición, catálogo y persistencia.
- [ ] Las vistas funcionales, Home piloto, Aurora Search/Azoe/Workspace no cambiaron.


## Aprobación posterior
Usuario reporta 14/14 en cb183a4, 249 comprobaciones y 44/44 suites, Maven/LAB y continuidad correctos. P1 aprobado, registrado en 36; comenzar P2 en la misma rama. Preferencia de entrega: informe interactivo y comandos para Git Bash listos para copiar.
