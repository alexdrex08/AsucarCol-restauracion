# Referencias de desarrollo y selección de dependencias

Referencias solicitadas por el propietario el 23 de diciembre de 2026. Revisar cuando haya un requisito concreto, no son dependencias del runtime ni autorización para llamar servicios de terceros.

| Repositorio | Uso |
|---|---|
| [free-for-dev](https://github.com/ripienaar/free-for-dev) | Descubrir alternativas de infraestructura/CI, calidad, pruebas, monitorización, seguridad, almacenamiento y despliegue con niveles gratuitos. |
| [public-apis](https://github.com/public-apis/public-apis) | Descubrir APIs públicas candidatas cuando una funcionalidad requiera datos externos. El catálogo diferencia autenticación y otras características; no es garantía de condiciones vigentes. |
| [developer-roadmap](https://github.com/nilbuild/developer-roadmap) | Consultar rutas de Java, Spring Boot, backend, SQL, diseño de API, accesibilidad frontend, QA, DevOps y seguridad; orientar aprendizaje, revisión de arquitectura y cobertura de pruebas. |

Antes de adoptar una herramienta: justificar el requisito, evitar dependencias innecesarias, contrastar documentación oficial y condiciones vigentes (licencias, coste, límites, disponibilidad, TLS, mantenimiento), evaluar privacidad, transferencia y minimización de datos, secretos, accesibilidad, fallos, recuperación y posibilidad de salida. Probar primero con datos sintéticos en LAB. Para Asuras no enviar SPV, documentos, nombres, fotos, contactos ni registros de clientes a terceros sin una evaluación específica y autorización. No habilitar analítica/seguimiento, pagos ni cambios de infraestructura por el mero hecho de aparecer en un catálogo.

En esta entrega P3.3, las pruebas/contratos locales y la infraestructura existente son suficientes; no se instala ni copia código de estos repositorios, no se añaden servicios ni se envían datos externos. Se documentan como fuentes para futuras decisiones.
