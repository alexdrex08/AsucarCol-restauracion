# Sprint 4.6.1 — Contextual Refinement · Azoe v0.10.1
Base 963ca4f, validación original 58/58 confirmada por usuario. Corrección adicional pendiente de validación manual.
- Cambio contextual singular con observación inline, comentario, o sin observación explícita; acepta abreviaturas singulares cámbialo/pásalo/muévelo. Separa intención y dato original antes de normalizar; el comentario se transmite estructurado al flujo individual, no se interpreta como un lote aunque contenga números o palabras de alcance.
- Conserva confirmación de un solo uso, permisos, reglas de estados, límite de observación y bloqueo por contexto ambiguo/inexistente. No cambia el flujo explícito existente ni los lotes. Alias no intercepta las nuevas variantes.
- Sin cambios de Live Sync, material visual, sesión, dependencias ni datos. Aurora Clarity (4.7) y Session Recovery (4.8) son iteraciones separadas.
- Pruebas añadidas de parser Java y servicio; pendientes Maven. UI y trato ejecutados en V8 con DOM/HTTP simulados (14 y 30 comprobaciones respectivamente).
