# AsurasCol 3.3.1 — aprobación e integración en generación 4

Fecha: 2026-12-13 (Colombia).
Fuente: informe explícito de validación del usuario, 35/35, sin observaciones.
Commit probado: 0c9a25248f77216be6ace4506f238be227d1e63c. Azoe 1.0.1.
WAR generado por el usuario: mediccolombia-3.3.1.war; Maven BUILD SUCCESS, suites JS y nuevas pruebas de borradores correctas, arranque local correcto según informe.
| Bloque | Resultado informado |
|---|---:|
| Compilación | 5/5 |
| HF331-01 Desplegables | 4/4 |
| HF331-02 Formularios | 8/8 |
| HF331-03 Azoe compuesto | 5/5 |
| HF331-04 Identificadores | 5/5 |
| HF331-05 Contexto | 3/3 |
| Regresión | 5/5 |
| Total | 35/35 |

La rama stable/3.3 se actualiza al commit exacto probado, conservando el histórico 3.3.0.
La integración incorpora el árbol del hotfix sin cambios funcionales adicionales y conserva los cuatro documentos originales de Foundation Audit. Padres: 838bc33c1d3801da8980f297adf2eb40c29fdb6c y 0c9a25248f77216be6ace4506f238be227d1e63c. Se añade este documento como evidencia. Los documentos originales describen su momento histórico; esta nota actualiza su línea base a 3.3.1.
No se ha ejecutado Maven o navegador en el entorno de integración; volver a comprobar regresión en LAB antes de programar nuevas funciones. El código de generación 4 mantiene temporalmente la versión 3.3.1; no hay un WAR 4.0 ni release pública. No modificar main, ni desplegar al equipo laboral de forma remota.
Retomar 6.0 P3 Navigation Specification, con protección de borradores, apilamiento y contexto de Azoe como contratos de regresión. P1/P2 aún requieren validación documental de usuario y aislamiento LAB efectivo.
El informe no certifica seguridad de producción ni cumplimiento legal; siguen abiertos los controles de publicación RC4. Antes de sustituir el WAR laboral: respaldo verificado, ventana autorizada, detener Tomcat, preservar configuración externa y uploads, conservar rollback, verificar arranque y versión. No restaurar datos indiscriminadamente.
