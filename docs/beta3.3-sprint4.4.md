# Sprint 4.4 — Azoe v0.8 · Contextual Intelligence
Base Sprint 4.3 d37fe33 (38/38 validaciones manuales informadas, con observaciones). Rama aislada, sin fusionar.
- Normaliza la discordancia «toda las ventanas» sin convertir una ventana singular en acción global.
- Ancla SPV confirmado mediante consulta remota o respuesta de restauración del servidor. Acepta posesivos, referencias y nombres de apartados sin repetir el SPV; otro código confirmado cambia el ancla. Códigos inexistentes/ambiguos no sustituyen el ancla. Los límites del Workspace siguen aplicando. No se reutiliza para escrituras.
- En comandos compuestos, una referencia sin código usa el último SPV confirmado que la precede; si no hay ancla solicita código. No se infieren referencias hacia adelante.
- Errores de red/sesión en tarjetas dentro del log; estado transitorio fuera del compositor. No se reintentan automáticamente escrituras de resultado incierto.
- Sin cambios de backend, dependencias, datos ni permisos. Persistencia durante navegación compatible; recuperación integral tras recarga y formularios complejos siguen pendientes.
- Pruebas del código publicado ejecutadas en un entorno JavaScript V8 con adaptadores de assert/fs/vm: Azoe remoto 53/53, Workspace 84/84, Azoe UI 9/9 (DOM y red simulados). Node CLI, Maven y navegador real pendientes de verificación local. No declarar aprobado hasta validar.
