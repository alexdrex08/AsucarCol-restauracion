# RC4 P3 — Privacy & Deployment
## Base
P2 27/27. Instalación local con datos ficticios confirmada. No usar datos reales sin condiciones de salida.
## Legislación y decisiones
Marco inicial: Ley 1581 de 2012 (arts. 4, 8–12, 14–18), Decreto 1074 de 2015 capítulo 25. Fuente oficial: https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=49981 . SIC: https://sedeelectronica.sic.gov.co/publicaciones/boletin-juridico/boletin/superindustria-ordena-google-llc-cumplir-con-la-ley-1581-de-2012 . Evaluar autorización y excepciones cuando cookies permitan tratar datos personales. No asumir exención general por ser técnicas. No inventar identidad jurídica, NIT, contacto, domicilio ni plazos. Responsable debe confirmar política definitiva, derechos, autorización registrable, retención, encargados y transferencias. Aviso al empleado no equivale a consentimiento del cliente. Suscripción suspendida hasta finalidad, aviso y evidencia de autorización. Reembolsos: aviso informativo, no política de comercio electrónico definitiva.
## Dependencias y terceros
Bootstrap 5.3.3, Font Awesome Free 6.5.2 y Chart.js 4.4.3 identificados. Revisar licencias, fuentes, iconos, imágenes, recursos secundarios y otras referencias. No se afirma que sean últimas versiones o libres de CVE. Referrer-Policy no-referrer reduce fuga de URL, no evita IP. SRI en recursos conocidos de login/recuperación; Chart.js pendiente de hash verificado o alojamiento local.
En asurasCol:
```sh
mvn dependency:tree
mvn org.owasp:dependency-check-maven:13.0.0:check
```
Versión documentada: https://jeremylong.github.io/DependencyCheck/dependency-check-maven/index.html . Confirmar disponibilidad/compatibilidad, actualizar NVD y revisar informe. Puede requerir conexión y clave NVD privada; no copiar claves ni informes con rutas sensibles. Si falla actualización o escaneo, no considerar aprobado. Analizar dependencias directas/transitivas y frontend por separado, remediar hallazgos y justificar excepciones. No incorporado al build normal ni versiones cambiadas sin evidencia.
## Navegador y despliegue
Con datos ficticios, inspeccionar DevTools Network/Application: cookies, almacenamiento, dominios, recursos secundarios, cabeceras, formularios. Verificar rastreadores; bloquear no esenciales hasta evaluar consentimiento. Probar teclado, zoom 200%, contraste, móvil, lector de pantalla y textos alternativos. No se declara WCAG completa. Probar rutas legales sin login y con sesión, enlaces y CSRF.
Perfil release sigue optativo: HTTPS real, cookies Secure/HttpOnly/SameSite, ruta externa de uploads, validación de esquema, secretos nuevos, proxy de confianza, backup y rollback. No activar en HTTP LAN. Verificar valores efectivos y rutas; no publicar todavía. Revisar diagnósticos, logs y acceso por registro antes de producción.
## Evidencia
Ejecutar node tests/run-all.cjs y mvn clean verify. SCA real, inspección del navegador, responsable legal y pruebas HTTPS pendientes. No hay modificación de esquema ni despliegue.
