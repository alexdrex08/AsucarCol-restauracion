# Sprint 4.7 — Aurora Clarity · Beta 3.3 · Azoe v0.10.1
Base 667da4e (Sprint 4.6.1, validación del usuario 18/18; Sprint 4.6 58/58). Rama aislada sin fusionar.
- Se incorpora Contextual Refinement por ascendencia directa y se actualiza el modal Novedades: Azoe v0.10.1, alias, SPV contextual, observación inline, Aurora Continuity y Live Sync.
- Claro: pastel neutro #f1f0ed a #e5e8e9; Dock #eaece9 a #dfe5e7; opacidad solicitada 0.91−0.47*t con límite conservador de contraste 4.7:1. Blur tarjetas 30→12 px, chrome 34→16 px, controles 16→6 px y Dock 36→20 px. Reflejos reducidos y sombras separadas por profundidad. No se cambia el fondo multicolor ni la posición de elementos; no se añade otro filtro a botones del Dock.
- CSS aislado al tema claro (tema-init elimina data-theme para claro), con fallback sólido y preferencias de contraste/transparencia. El material oscuro coincide numéricamente con la base en 101 posiciones. No se cambia Immersive Sidebar ni lógica de Workspace, continuidad o sesión. No se añaden servicios externos ni dependencias.
- tests/aurora-clarity.test.cjs valida fórmulas, contraste de colores compuestos, blur, cambio de tema, carga CSS y novedades. Pruebas ejecutadas en JavaScript simulado; contraste calculado no equivale a auditoría WCAG del sitio ni verificación visual. Maven y navegador real pendientes.
- Aurora Session Recovery sigue planificado para 4.8. No se declara aprobado antes de validación manual.

## Validación unificada 4.6.1 + 4.7
El parche 4.6.1 ya fue aprobado; por solicitud del usuario, la entrega 4.7 incluye sus comprobaciones como regresiones en un solo informe. Validar arranque, v0.10.1, observaciones contextuales y literales, variantes singulares, ausencia explícita de observación, bloqueo de SPV no confirmado, vista previa, cancelación, confirmación, lotes y Live Sync. Validar también tarjetas, Dock, ventanas, contraste y foco, extremos e intermedios del slider, cambio de tema, preferencias de accesibilidad, móvil y contenido del modal Novedades.

Resultados ejecutados: 6373 comprobaciones numéricas y de contratos en V8 con DOM mínimo simulado, más 101 comparaciones exactas de material oscuro frente a la base. No se ejecutó Maven ni se inspeccionó la interfaz en un navegador real. No declarar aprobada la apariencia por estos resultados.
