# Checklist acumulativo — Sprint 3 + revisión 3.2

6 de diciembre de 2026 · Rama `beta-3.3/sprint-3.2-workspace` · Pendiente de aprobación.

Marcar únicamente después de comprobar. Usar datos de prueba; los cambios de base de datos reales no forman parte del test. Siguiente revisión de diagnóstico, fluidez y estabilidad; persistencia entre módulos queda en Sprint 4.

## 1. Arranque y regresiones críticas

- [ ] Compilar/ejecutar Maven; iniciar y cerrar sesión sin errores.
- [ ] Navegar Marcaciones, Restauraciones, Clientes, Perfil y Configuración; dropdown navbar por encima del contenido.
- [ ] Registro A/B, presupuesto semanal, cálculos, formato COP, exportaciones y comparativas correctos.
- [ ] Crear restauración de prueba, gestionar estado, regresar al listado, confirmar acciones y verificar permisos.

## 2. Cristal Sense y personalización

- [ ] Acceder a Personaliza Aurora Glass desde perfil y sidebar; widgets responsivos y guía desplegable.
- [ ] Probar slider 0/50/100 y presets: objetivo de opacidad 91/67,5/44%, blur tarjetas 30/16/1 px; límites de contraste pueden elevar opacidad.
- [ ] Verificar textos, botones, navbar, dropdowns, modales, Azoe, ventanas y Dock en claro y oscuro.
- [ ] Cambiar tema y material como vista previa; restablecer borrador y comprobar aviso al salir sin guardar.
- [ ] Guardar las tres preferencias, recargar, cerrar sesión y volver a entrar; probar dos cuentas con valores diferentes.
- [ ] Atajo sol/luna fuera del hub guarda; dentro solo previsualiza. Idioma/filas no sobrescriben tema.
- [ ] Activar/desactivar Workspace y comprobar aplicación tras guardar/recargar.

## 3. Workspace v2 y Dock

- [ ] Abrir los siete apartados de Marcaciones y los compatibles de fichas de restauración y cliente.
- [ ] Arrastrar, redimensionar, centrar, maximizar/restaurar; cuatro controles en escritorio, dos en móvil.
- [ ] Probar Alt+flechas y Alt+Shift+flechas desde cabecera/tirador.
- [ ] Minimizar/restaurar conserva valores, eventos, posición y tamaño; cerrar devuelve nodo original sin duplicados.
- [ ] Dock aparece solo con minimizadas; último icono desaparece, magnificación por cursor y scroll con cinco.
- [ ] Cuarta abierta y sexta minimizada rechazadas con aviso; comandos masivos parciales informan motivo.
- [ ] Móvil: una visible, intercambio con Dock, rotación con Dock lleno conserva formularios.
- [ ] Aviso al salir con formulario modificado; recarga y cambio de módulo reinician ventanas (pendiente Sprint 4).

## 4. Genie y Bubble Pop

- [ ] Apertura desde apartado, minimizar hacia Dock y restaurar inversa; sin parpadeos ni saltos graves.
- [ ] Cerrar X: silueta, difuminación, escala y partículas; contenido vuelve al lugar. Cierre masivo/minimizada inmediato.
- [ ] Acciones rápidas y resize durante efectos: sin ventanas fantasma, foco bloqueado o partículas persistentes.
- [ ] Minimizar todas anima máximo tres; resto se minimiza si hay espacio. Movimiento reducido simplifica efectos.

## 5. Azoe v0.5 revisión 2

- [ ] «Cuántas ventanas puedo tener abiertas al mismo tiempo»: responde 3/1 + 5 según pantalla, nunca ventas.
- [ ] «Qué ventanas tengo», «y cuántas me quedan», «cuántas tengo abiertas» y «cuántas ventas» ambigua (aclaración).
- [ ] «Abre ventas» abre cumplimiento; «muestra ventas de este mes» y «cuánto vendí hoy» consultan negocio.
- [ ] Abrir, minimizar, restaurar, cerrar, centrar, ampliar, listar; comandos masivos respetan límites.
- [ ] «Manda registro al dock», «saca presupuesto del dock», «haz más grande estadísticas»; typo y confirmación por sí/ordinal.
- [ ] Marcaciones: cuánta plata, tarifas A/B, promedio, objetivo diario, fecha, 110%, solo B y ambos tipos.
- [ ] Restauraciones: SPV completo/últimos 4, ambigüedad, autor, estado, historial, llegada, entrega, días desde llegada y responsable último cambio (incluido sistema automático).
- [ ] Recuento por periodo/estado, solo las mías, de todos, lista simplificada; verificar contra registros de prueba.
- [ ] Cliente: nombre ambiguo, restauraciones, existencia de teléfono/correo sin exposición completa.
- [ ] Capacidades, explicación 110%, contexto, gracias/adiós temáticos; no IA ni modificación de registros.
- [ ] Chat por encima del navbar, scroll/Progressive Blur; contexto local se pierde al recargar (esperado).

## 6. Immersive Sidebar

- [ ] Abrir sin desplazar contenido; anchura adaptada a escritorio/tablet/móvil.
- [ ] Blur fuerte cerca y progresivo a la derecha, película gris, temas claro/oscuro, Cristal Sense 0/100.
- [ ] Clic exterior no activa control detrás; X y Escape cierran; foco vuelve y Tab/Shift+Tab no escapan.
- [ ] Bloquea clic/teclado/scroll del fondo; lista sí desplaza; enlaces y grupos expandibles funcionan.
- [ ] Con 3 abiertas, Dock, chat y formulario sin guardar, abrir/cerrar conserva estados y posiciones.
- [ ] Modales Bootstrap, apertura/cierre rápido, rotación y navegación atrás; no capas atascadas.
- [ ] Reducción de transparencia/movimiento o navegador sin máscaras: menú legible y bloqueo funcional.

## 7. Rendimiento y aprobación

- [ ] Escritorio y celular real, claro/oscuro, 3 abiertas + 5 minimizadas en escritorio.
- [ ] Consultar rendimiento en Azoe y AuroraWorkspace.diagnostics(); observar latencia, intervalos >34 ms y uso CPU/GPU, no FPS certificado.
- [ ] Revisar consola, red, contraste, teclado y scroll; registrar pasos/esperado/real/navegador/captura sin datos personales.
- [ ] Clasificar bloqueante/importante/menor; no aprobar hasta resolver bloqueantes; congelar nuevas funciones.

## Registro de hallazgos

| ID | Prioridad | Navegador / dispositivo / tema | Pasos | Esperado | Observado |
|---|---|---|---|---|---|
| 01 | | | | | |
