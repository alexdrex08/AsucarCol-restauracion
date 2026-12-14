# Aurora Glass 3.0 beta 1 — visual design track
Fecha 2026-12-13. Nombre provisional de beta visual independiente del número de app 3.3.1. P3 aprobado por usuario en df72c28 (organización y continuación). P4 en validación. Implementación piloto opt-in, no cambio de versión estable.
## Fuentes fijadas
- Emil Kowalski, https://github.com/emilkowalski/skills/tree/8660acef2380863cd8a6f40febd208e4f396d0d2 — README, emil-design-eng, animate, animation-performance, interrupt-ui, remove-animations, fix-layout-shift (SKILL.md). MIT, copyright 2026 Emil Kowalski.
- Peilin Wu, https://github.com/dickwu/apple-design-skill/tree/244c4464ceac61de5aedbf5e406fe4734bade999 — SKILL.md, references/web-build.md, tokens.md, references/hig/liquid-glass.md, widgets.md, LICENSE, NOTICE.md. MIT para material propio; NOTICE excluye texto Apple. Consultamos partes relevantes; no se redistribuyen textos HIG, fuentes SF, SF Symbols, imágenes, marcas Apple ni scripts externos. Código original Asuras; no instalar CLI ni ejecutar código de terceros. No declarar aval Apple. Referencias de diseño, no dependencias.
## Decisiones de diseño
AGB-001 Separar contenido y capa funcional: tarjetas y widgets de contenido legibles, sin refracción dinámica; cristal regular para navbar, sidebar, Dock, controles flotantes. Conservar identidad cromática Aurora de fondo y controles. Ver liquid-glass.md (The two layers, Where the material belongs). Beta piloto solo Home actual: no sustituye globalmente materiales ni ventanas.
AGB-002 Movimiento por propósito/frecuencia: quitar elevación de tarjetas Home y brillo que sigue puntero en toda esa región; no animar apertura de futura búsqueda por teclado; feedback breve de presión, transición reversible y propiedades explícitas; conservar Genie, Bubble, modales y recuperación existentes hasta auditoría. Ver emil-design-eng, animate, animation-performance, interrupt-ui, remove-animations. No eliminar timers o animaciones funcionales sin probar interacción y foco.
AGB-003 Contraste: paleta Asuras propia, superficies opacas, contraste objetivo 4.5:1 para texto (regla más estricta de la skill), foco visible, área mínima 44px en accesos piloto; tema claro/oscuro existente, reducir movimiento y transparencia, forced colors, sin depender solo de color. Ver web-build.md y tokens.md. Conservar tema elegido por usuario aunque la skill prefiera seguir sistema (decisión Asuras, no afirmación de adhesión total a HIG). No cambiar botones semánticos/estados globales hasta medir todas las combinaciones y Cristal Sense.
AGB-004 Rendimiento: no añadir librería, fonts, red, animaciones de blur ni RAF nuevos. Evitar layout shift; medir en navegador y PC/iPhone con mismo escenario. Los efectos existentes no auditados no se declaran optimizados.
## Entrega piloto
Flag servidor app.aurora.glass-beta (por defecto false), solo usuario autenticado. El head condicional carga CSS y meta; sense-hover omite Home cuando meta presente. No crea preferencia persistente ni BD, no reemplaza la interfaz aprobada. No alterar z-index/overflow, safe area, Dock, permisos o rutas. Cristal Sense sigue calibrando capa funcional; el piloto Home de contenido es intencionadamente opaco. Preview local docs/v4/aurora-glass-beta-preview.html usa misma hoja CSS y datos ficticios con estructura aproximada, no app real.
Activar solo en LAB tras 07-lab-gate.md: app.aurora.glass-beta=true en config efectiva de LAB (nunca WORK). Desactivar quitando flag o false y reiniciar. No probar Maven/servidor antes del gate. El preview abre localmente sin BD ni servidor.
## Antes / Después / Razón
| Antes | Después | Razón |
|---|---|---|
| Home cards con blur/refraction y brillo móvil | Material opaco, sin hover lens | Jerarquía, legibilidad y menor trabajo visual |
| Home tile translateY(-3px) al hover/focus | Tarjeta estática, feedback en enlace | Evitar movimiento frecuente decorativo |
| Acceso de altura 38px | mínimo 44px piloto | Interacción táctil |
| Contraste dependiente del cristal | pares sólidos comprobables | legibilidad medible |
| Cada futuro componente toma decisiones locales | contratos visuales compartidos en 6.1–6.9 | coherencia |
## Roadmap
6.1 navegación: búsqueda instantánea por teclado, sidebar/toolbar funcional, focus y responsive. 6.2 widgets: material de contenido, estados y densidad; 6.3 Home: rejilla y modo edición; 6.4 correcciones: auditoría de animación interrumpible, contraste real, safe areas, CLS y overlays; 6.5–6.8 Azoe: lectura estable, acciones claras, sin bloquear confirmaciones por animación; 6.9 medición integral. No prometer cambios implementados en módulos no intervenidos.

## Rectificación P4.1
7/17: separación de materiales y apariencia no aprobadas; animación/reflejos, Cristal Sense y ambas skills aceptados. CSS piloto anterior ya no se carga en app; permanece para preview histórico. Nuevo piloto en centro flotante. Ver 11-canonical-v4.md.

## Validación P4.1
31/31 según informe usuario en ff80cbd; permite continuar, no aprueba acabado visual final. AGB-REF-001: referencia del diagrama de tarjetas flotantes y cobertura real de widgets, transición suave, sin caja opaca dominante. Integrar en 6.2–6.3, refinar 6.4 y medir 6.9; ver 13-p41-approval.md.
