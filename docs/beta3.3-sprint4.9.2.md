# Sprint 4.9.2 — Aurora Shield Complete (en validación)
Base 1f4ef82, Sprint 4.9.1 aprobado 45/45. Azoe v0.11.
- Elimina la excepción temporal de CSRF en la cadena general: ahora todas las escrituras requieren token. Migra las llamadas heredadas identificadas (POS, clientes, proveedores, alertas de restauración, estado de usuario), mantiene GET de lectura y usa formularios nativos con token para endpoints con redirect/flash.
- Matriz inicial de permisos: ADMIN para escritura de usuarios/estados de usuario, administración de productos, diagnóstico de inventario y eliminación de clientes/proveedores. Consultas y operaciones comerciales existentes no se restringen indiscriminadamente.
- Se restringe el registro a ADMIN; la recuperación pública mediante secreto fijo se retirará en esta misma entrega. No se considera una auditoría exhaustiva.
