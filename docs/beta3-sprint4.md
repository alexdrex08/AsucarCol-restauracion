# Sprint 4 — asistente sin IA
- Clasificador determinista de intenciones, normalización de tildes, expresiones regulares y diccionario acotado de errores frecuentes. No entiende lenguaje arbitrario. No permite modificar datos.
- Consultas: faltante, cumplimiento, ventas, presupuesto, ritmo, proyección, mejor día, tipos, asesores y equivalencias COP a servicios A/B.
- Periodo por defecto: mes comercial seleccionado; hoy/ayer y esta semana/semana pasada se interpretan en America/Bogota. Semana numerada dentro del mes seleccionado, y nombres de meses con año opcional. Fechas ISO. Otros rangos se remiten a exportaciones.
- Contexto breve de seguimiento (intención, fecha, alcance y objetivo). No se guarda conversación en BD ni se envía a terceros. Se pierde al recargar.
- Las alternativas A/B se redondean al servicio entero superior y no son sumables. Días disponibles según regla del Sprint 2. Se distingue ausencia de datos y valor cero.
- POST autenticado con CSRF y respuesta sin caché. Texto del usuario y respuestas se insertan con textContent, sin HTML interpretado.
- Pendiente de ejecutar pruebas Maven y comprobar comportamiento del chat en navegador.
# Sprint 5 — prioridades aprobadas por el usuario
- Registro diario arriba y accesible sin desplazamiento largo.
- Cumplimiento de semana y global, faltante COP y equivalencias visibles de inmediato.
- Presupuesto semanal accesible cerca del header, editable solo si corresponde, con panel expandible.
- Asistente accesible cerca del header. Estadísticas secundarias, asesores, historial y exportaciones bajo demanda; conservar todos los datos.
- Cálculos de solo lectura, campos editables solo para entradas necesarias. No mostrar todos los indicadores simultáneamente.
- Liquid Glass, colores pastel derivados del logo, claridad en temas oscuro/claro, iconos selectivos, animaciones suaves, teclado y contraste.

- Pruebas: mvn "-Dtest=MarcacionCalculosTest,MarcacionAnaliticaTest,MarcacionReporteTest,MarcacionAsistenteTest" test. La conversión conserva el importe en seguimientos cortos. La meta diaria usa el mismo prorrateo a centavos del reporte; los objetivos 110% se redondean al peso superior.

- Se añade un ejemplo de combinación A/B (no optimización) y referencia al primer bloque semanal con días disponibles y presupuesto conocido para la meta mensual del 100%. El usuario debe interpretar el bloque semanal independientemente del faltante mensual.
