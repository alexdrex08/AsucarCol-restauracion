# Asuras Col — Restauraciones
Aplicación interna de gestión de restauraciones, clientes, marcaciones y módulos comerciales. AsurasCol 3.3.0 · Azoe v1.0 · Consolidación de versión para pruebas locales, pendiente de aprobación final. Base RC4 validada funcionalmente (41/41 P4). No autorizada para producción pública.

## Requisitos
Java 17 o superior compatible con el proyecto, Maven, MySQL accesible, Node.js para pruebas JS (se recomienda una versión LTS). Spring Boot 4.0.5; aplicación WAR. Usa una base de datos de desarrollo/prueba aislada, nunca datos de producción para pruebas.

## Ejecutar
Desde la raíz del repositorio:
```bash
cd asurasCol
test -f asuras-local.properties || cp asuras-local.example.properties asuras-local.properties
```
Edita el archivo ignorado con tu propia URL, usuario y contraseña de la base de datos de prueba. Alternativamente configura ASURAS_DB_URL, ASURAS_DB_USER y ASURAS_DB_PASSWORD. No publiques credenciales. Verifica la ruta de uploads local y permisos de lectura/escritura. Las credenciales históricas deben rotarse antes de desplegar. El proyecto utiliza ddl-auto=update; no apuntes a producción para arrancar pruebas.

```bash
mvn test
mvn spring-boot:run
```
Accede a http://localhost:9090 desde el equipo local (puerto según configuración).

## Validación
Desde la raíz: `node tests/run-all.cjs`. Después, desde asurasCol, `mvn test`. Consulta [guía técnica](docs/aurora-foundation-guia.md), [condiciones de release](docs/aurora-release-gates.md) y [sprint 4.9.6](docs/beta3.3-sprint4.9.6.md). No hay garantía de seguridad o compatibilidad integral hasta cerrar los bloqueantes de release.

## Preparación de release
El perfil optativo `release` exige una carpeta de uploads externa (`ASURAS_UPLOAD_DIR`), valida el esquema sin modificarlo y configura cookie Secure para HTTPS. No activarlo al probar por HTTP en la red local. Revisar [runbook RC1](docs/rc1-runbook.md) y [condiciones de release](docs/aurora-release-gates.md). `node tests/release-preflight.cjs` inventaría riesgos del árbol actual sin imprimir registros ni secretos; no es un escáner de vulnerabilidades ni autorización de despliegue.

RC2: ver [guía de cuentas y privacidad](docs/rc2-cuentas-privacidad.md). No publicar como estable sin revisar los bloqueantes.

RC4 P2: [procedimiento de datos y credenciales](docs/rc4-p2-data-runbook.md). Ejecuta `node tests/release-data-audit.cjs` para obtener un inventario sin valores sensibles. El modo `--strict` bloquea hallazgos; no significa autorización de publicación aun si devuelve 0.

RC4 P3: [privacidad y preparación de despliegue](docs/rc4-p3-privacy-deployment.md). Páginas preliminares para pruebas; no habilitar datos reales sin completar las condiciones de salida.


[Notas de consolidación 3.3](docs/3.3-release-consolidation.md). No equivalen a autorización de producción.

## Paquete 3.3.0
Desde la raíz, `node tests/release-verify.cjs --confirm-test-db` comprueba la compilación y el paquete `asurasCol/target/mediccolombia-3.3.0.war`. Verificar que MySQL y uploads son de pruebas antes de ejecutar. No activar el perfil release en HTTP local. La versión del paquete npm de compilación visual es independiente.
