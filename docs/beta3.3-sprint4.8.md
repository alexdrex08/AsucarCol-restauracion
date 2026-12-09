# Sprint 4.8 — Aurora Session Recovery · Azoe v0.11
Base aprobada ec0fd52 (60/60). Rama independiente, sin fusionar.
- Reautenticación requerida desde rutas protegidas: /auth/login?reauth. No presupone que todas las redirecciones sean expiración. CSRF de rutas protegidas se conserva; denegación con usuario autenticado sigue siendo 403. No cambia la política CSRF heredada de las rutas antiguas.
- Checkpoint mínimo en sessionStorage de la pestaña, solo al requerir reautenticación: cuenta/rol, namespace anterior (no ID de sesión HTTP), hora y descriptores allowlist de ventanas. TTL 12h; sin SPV activo, HTML, historial, borradores, tokens ni confirmaciones. El login puede preservar checkpoint tras fallo de contraseña. Otra cuenta/rol o cierre voluntario descarta; BroadcastChannel ayuda a descartar entre pestañas activas. No sincroniza ventanas entre pestañas.
- Oferta visible en vista compatible y en Azoe. Recuperar/descartar explícito. GET autenticados y no-store, rutas, cuenta/rol, sesión, menú y límites revalidados. 403 de una sección durante recuperación explícita se omite, sin importar contenido no autorizado. No hay escrituras ni repetición automática de operaciones.
- Checkpoints de sesión actual se actualizan en cambios de Workspace y pagehide; páginas tradicionales conservan snapshot hasta redirección de login. Nueva conversación conserva ventanas, reinicia SPV. No se altera Aurora Clarity.
- Maven, navegador y expiración real pendientes; validar antes de aprobar.

- Pruebas ejecutadas en V8 con adaptadores Node y DOM/HTTP/almacenamiento simulados: Continuity 20, Session Recovery 31, Core 21, total 72. Incluyen TTL, cierre voluntario, cambio de cuenta/rol, confirmación antes de GET y recuperación parcial. Maven no instalado y clon local impedido por DNS. Validación real de Spring Security y navegador pendiente.

- Azoe UI: 14 regresiones existentes y 27 comprobaciones de trato/recuperación (7 nuevas), con DOM y HTTP simulados; total de esta entrega 113 comprobaciones. El control de recuperación no se envía como consulta de negocio ni interrumpe operaciones pendientes.
