# 6.0 P1/P2 — aislamiento e inventario
## P1: entornos
WORK = 3.3.0 en servidor laboral, acceso autorizado, datos operativos; no ejecutar experimentos, migraciones ni túnel anónimo. LAB = copia de trabajo independiente, DB de prueba nueva con registros sintéticos, credenciales distintas de WORK, uploads independientes, puerto local distinto (propuesta 9091), sin reutilizar copia SQL laboral. Un puerto distinto por sí solo no aísla datos. No compartir credenciales ni abrir MySQL a Internet. Si se demuestra a terceros, usar LAB, control de acceso, aprobación del titular del equipo y revisión HTTPS/cookies. La rama no impone aislamiento técnico; pendiente configurar y verificar efectivamente antes de iniciar aplicación o pruebas con DB.
## P2: inventario estático de base
Se inspeccionó árbol del commit 5fb3bce: 31 suites JS .test.cjs; controladores, recursos, documentación. No se ejecutaron suites ni Maven en esta entrega.
| Componente | Base reutilizable | Riesgo / trabajo |
|---|---|---|
| Aurora Core | aurora-core.js: rutas, navegación parcial, remote windows, liveSync y recovery | No duplicar historial ni dispatcher; mantener navegación completa fallback |
| Workspace | aurora-workspace.js: open/minimize/close/move/resize, límites y persistencia | Home no reemplaza ventanas; preservar Dock y límites aprobados |
| Sidebar | fragments/sidebar.html: destinos y visibilidad ADMIN | Diferenciar destino visible y permiso real del servidor |
| Preferencias | CristalSenseController, ConfiguracionUsuarioService | Aislamiento por cuenta; contrato de almacenamiento Home todavía pendiente |
| Azoe | AzoeService: Conversacion, Respuesta, Dato, Opcion, Enlace, CambioDatos; AzoeWorkspaceController /azoe/workspace/spv | Extender con tipos estructurados versionados, mantener confirmaciones y resolver ambigüedad |
| Módulos activos | restauraciones, clientes, marcaciones, reportes/exportaciones, usuarios/configuración, dashboard | Consultas sobre servicios existentes con autorización, no SQL libre |
| Módulos heredados | inventario, pedidos, proveedores, ventas, catálogos | Existencia de código no significa uso ni autorización; proveedores N/A en instalación laboral. Confirmar alcance antes de integrar |
| Seguridad | SecurityConfig, MarcacionSecurityConfig, SesionVigenteFilter | UI no es frontera de seguridad; revalidar permisos por operación y recurso |
| Legal y despliegue | páginas preliminares y auditorías RC4 | SCA, licencias, backups restaurados, rotación, HTTPS, responsable legal pendientes |
## Referencia de rendimiento
Brave, mediciones del usuario en RC4 P4: login 1/1/1 s, listado 1/1/2, ventana 3/2/1, Azoe 1/1/1, exportación 2/1/1. Orientativas, sin hardware ni dataset documentado. Medir 4 con mismo escenario y registrar mediana, máximo, errores, volumen, equipo y red. Nuevos presupuestos de rendimiento se proponen después de medir, no inventarlos.
## Incidencias
BUG-001: continuidad vertical del degradado login iPhone, deuda aceptada RC3. BUG-002: detalle estético mencionado en aceptación 3.3 sin descripción; no inventar diagnóstico; recopilar cuando sea relevante. BUILD-001: CSS Tailwind generado cambió localmente antes de P4; stash limitado permitió retomar. No alterar stash ni package-lock local. RISK-001: secretos históricos/datos SQL; registros del repo declarados ficticios por usuario, no confirma revocación de claves. RISK-002: datos de trabajo no son ficticios por defecto. RISK-003: SCA/licencias/HTTPS/respaldo restaurado no acreditados.
## Límites
No ejecutar aún aplicación 4 con DB de trabajo. No cambiar archivos de runtime, versión, dependencias, esquema, datos o configuración de 3.3. No reproducir contraseñas, logs privados ni datos personales. P1/P2 documentados; aislamiento real y validación del usuario pendientes.
