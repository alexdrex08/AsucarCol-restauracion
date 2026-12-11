# RC4 P2 — Integridad de datos y credenciales
## Alcance
No distribuir ni publicar datos históricos hasta clasificarlos. Los hallazgos no desaparecen con un gitignore ni al borrar un archivo del último commit. P1 aprobado 35/35. P2 no autoriza producción.
## Validación local
Usar la rama beta-3.3/sprint-5.3-rc4 y una base aislada. Desde raíz:
```sh
node tests/release-data-audit.test.cjs
node tests/run-all.cjs
node tests/release-data-audit.cjs
node tests/release-data-audit.cjs --strict
```
El auditor inspecciona el índice (no cambios sin preparar), y las referencias disponibles localmente; ejecutar git fetch --all antes si procede. Resultado 0 en modo normal significa que pudo completar el inventario, no ausencia de riesgos. --strict: 0 sin hallazgos del alcance, 1 hallazgos, 2 fallo de inventario. Con los datos históricos existentes se espera 1. No copiar credenciales, rutas privadas ni filas; solo conteos y bloqueantes. No es un escáner general de secretos ni análisis SQL completo. Ejecutar Maven clean verify en asurasCol.
## Rotación de credenciales: responsable de MySQL
1. Identificar si las credenciales históricas aún son válidas y qué entornos, servicios o usuarios las reutilizan. Considerarlas expuestas; no enviar valores por chat, Git ni capturas. Si el repositorio fue accesible a terceros, evaluar exposición y accesos con el responsable.
2. En la instancia autorizada, preparar una cuenta de aplicación nueva con privilegios mínimos sobre el esquema correspondiente, contraseña única y fuerte, almacenada fuera de Git. Separar cuenta de administración/migraciones de la cuenta de ejecución. No aplicar GRANT genérico global; determinar operaciones necesarias según entorno y esquema. No modificar cuentas compartidas sin coordinar.
3. Configurar ASURAS_DB_URL, ASURAS_DB_USER, ASURAS_DB_PASSWORD o el archivo local ignorado para desarrollo. En staging/producción usar el mecanismo privado de configuración del despliegue. Probar arranque y operaciones en instancia aislada; validar esquema con perfil release en HTTPS real. Coordinar corte del servicio y revocar las credenciales anteriores en todos los entornos afectados, no solo cambiar el archivo. Registrar evidencia sin valores: fecha, entorno, prueba de conexión nueva, fallo de credencial antigua y responsable. La rotación no elimina históricos de Git.
4. Si se sospecha acceso no autorizado a datos personales, contener el acceso, conservar evidencias de forma privada y consultar responsable y obligaciones aplicables. No declarar incidente confirmado solo por encontrar valores.
## SQL y fotos históricas
- Clasificar cada archivo por contenido, finalidad, propietario, autorización, datos reales o sintéticos y necesidad de conservación. Revisar historial y copias, incluyendo hashes de contraseñas, fotos y metadatos; no publicar los datos.
- Preparar una copia de respaldo cifrada de BD y uploads fuera del repositorio, con acceso limitado y restauración ensayada. No sobrescribir la BD activa.
- Para distribución preparar un esquema sin registros reales y datos de prueba fabricados, conservar catálogos no sensibles necesarios tras revisión. No ejecutar dumps históricos contra producción. Revisar definiciones, disparadores, vistas, usuarios y cualquier dato embebido incluso en dumps de solo esquema.
- Solicitar decisión explícita para retirar archivos del árbol y, separadamente, sanear historial si corresponde. Coordinar ramas, clones, backups y accesos; reescribir Git no garantiza retirar copias externas. Eliminar archivos del árbol no elimina copias del historial. El auditor seguirá señalando revisiones antiguas hasta resolverlas; no usar un resultado normal 0 como autorización de despliegue.
## Evidencias de cierre
Confirmar rotación y revocación, inventario y clasificación, destino de históricos, decisión de saneamiento y revisión de exposición. Si quedan abiertas, marcar P2 funcionalmente validado pero con distribución bloqueada. Backup/restauración real, dependencias, privacidad y verificación de despliegue se validan en fases posteriores. No registrar secretos, datos reales ni publicar dumps.
