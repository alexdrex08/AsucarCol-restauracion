# Sprint 6.5 P1 — Azoe Capability Registry & Planning Contract

Base: 6.4 P4 3a90785 aprobado 14/14 por el usuario (2026-12-21), incluyendo 56 suites JS, Maven y LAB. Sprint 6.4 cerrado. Comenzar en rama beta-4/sprint-6.5-azoe-intelligence. AZO-001 en preparación; AZO-002 a partir de P2. Referencias aprobadas 14–15 y handoff 61.

## Inventario del intérprete vigente en 3a90785

| Área | Fuente actual / adaptador futuro | Límites constatados |
|---|---|---|
| Restauraciones | AzoeService, IRestauracionService, AzoeHotfix, AzoeRecuento | SPV completo/sufijo, detalle, historial de cambios, observación inicial, recuento/lista. El recuento avanzado se migra en 6.6. |
| Clientes | AzoeService, ClienteService, AzoeConsultasSistema | Documento exacto activo, nombre y coincidencias en el intérprete legado, ficha y restauraciones vinculadas. Los nombres parciales todavía fallan en algunas frases; no afirmar resuelto. |
| Marcaciones | MarcacionAsistente, MarcacionService, MarcacionCalculos | Consultas y objetivos comerciales, conversiones, registro de hoy. No equiparar mes calendario y comercial. |
| Sistema | AzoeConsultasSistema, AzoeController, AzoeTrato | Preferencias propias y globales admin, alias y diferir trato. El recuento de usuarios existente no forma parte del subconjunto inicial; revisar permiso antes de migrarlo. |
| Navegación / Home | azoe-navigation.js, AuroraNavigationRegistry, AuroraCore | Destinos fijos disponibles según menú, Home como superficie; confirmaciones/borradores y resultado real. No aceptar rutas libres. |
| Workspace | azoe-workspace.js, azoe-remote.js, AzoeWorkspaceController | Ventanas locales, consultas/acciones existentes, búsqueda SPV acotada. No deducir estado de ventana en servidor. |
| Escrituras | AzoeOperaciones, AzoeEscrituras, AzoeLotes | Estado individual según reglas vigentes, registro hoy, lotes ya implementados (no migrados todavía). Flujo de 300 s, token consumido antes de escribir; revalidación y auditoría existentes, pruebas de permisos por recurso pendientes. |
| Seguridad / contexto | AzoeController, MarcacionSecurityConfig, SesionVigenteFilter, AzoeContexto | HttpSession y principal, autenticación/CSRF, contexto legado SPV, selección y flujo de operación. El contexto de cliente no es autorización. |

## Contrato P1
AzoeCapabilityCatalog (Java puro, sin Spring, sin endpoint nuevo) define 16 descriptores iniciales de capacidades con ID estable, versión de contrato, módulo, intención, ámbito, adaptador identificado, parámetros requeridos/opcionales y modalidad de confirmación. Es un subconjunto para migración, no un catálogo exhaustivo de Azoe 1 ni una enumeración pública. Ausentes: borrado, cambios de roles, nuevas operaciones de cliente, anotación, widget/atajo creado por chat, consultas avanzadas, lotes y exportaciones tipadas. Sus flujos vigentes no se retiran. No se añade LLM ni servicio externo.

El catálogo y los candidatos son inmutables; enum de parámetros evita campos arbitrarios, distingue ID interno, documento, SPV y nombre, conserva ceros iniciales y texto literal de observación. Alias reutiliza validador actual. La primera versión del contrato exige fecha o periodo (no ambos), sin inferir calendario comercial. Campos y tipos inválidos generan CLARIFICATION, ID desconocido o política ausente/fallida BLOCKED. Los diagnósticos de Plan no incluyen valores. Una política explícita de descubrimiento/planificación se suministra únicamente desde una futura capa confiable; no representa permiso otorgado por el cliente ni verifica por sí misma sesión o recurso. READY significa candidato para adaptador, no ejecución. Los cambios comerciales o preferencias siempre devuelven CONFIRMATION_REQUIRED y delegarán al flujo existente; navegación/superficies conservan sus guardas locales. No se ejecuta servicio ni se altera la conversación, HTTP, versión 3.3.1, BD o preferencias en P1. Los resultados conversacionales tipados se incorporarán progresivamente, no se cambia Respuesta legado.

## Pruebas
251 comprobaciones del contrato con Java puro (compilación sintáctica Java 17 con compilador 21 del entorno, ejecución directa, sin Spring); AzoeCapabilityCatalogTest llama el mismo conjunto bajo JUnit. 56 suites JS existentes se ejecutan sin cambios. Maven y LAB no disponibles aquí; usuario valida la suite JUnit y regresión real. A01 avanza en contrato, no cierra autorización integral.

## Próximos pasos
P2: clasificación de intenciones e identificadores, nombres parciales y diferenciación de consultas/escrituras sin normalizar observaciones. P3: contexto y ambigüedad, tarjetas de cliente con documentos enmascarados, pregunta breve si no se reconoce el nombre, selección explícita, invalidación de referentes y conservación de petición compuesta. P4: compatibilidad y regresión. 6.6 consultas avanzadas, 6.7 acciones e integración (anotación como evento sin modificar estado efectivo y accesos personalizados propuestos/confirmados), 6.8 fiabilidad; no anticipar escrituras. Pendientes globales de rendimiento, accesibilidad y seguridad de producción en 6.9–7.0.
