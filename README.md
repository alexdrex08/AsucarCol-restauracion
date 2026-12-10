# Asuras Col — Restauraciones
Aplicación interna de gestión de restauraciones, clientes, marcaciones y módulos comerciales. Beta 3.3 · Aurora Foundation · Azoe v0.11.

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
