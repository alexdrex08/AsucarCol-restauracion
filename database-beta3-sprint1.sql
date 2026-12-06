-- Ejecutar sobre la base existente de Asuras con copia de seguridad.
-- Tablas nuevas; no elimina ni modifica registros de restauraciones.
CREATE TABLE IF NOT EXISTS marcacion_diaria (
 id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
 tienda VARCHAR(4) NOT NULL, fecha DATE NOT NULL,
 cantidad_a INT NOT NULL, cantidad_b INT NOT NULL,
 tarifa_a BIGINT NOT NULL, tarifa_b BIGINT NOT NULL,
 registrado_por BIGINT NOT NULL, version BIGINT,
 UNIQUE KEY uk_marcacion_dia (tienda,fecha)
);
CREATE TABLE IF NOT EXISTS presupuesto_marcacion (
 id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
 tienda VARCHAR(4) NOT NULL, inicio_semana DATE NOT NULL,
 valor BIGINT NOT NULL, actualizado_por BIGINT NOT NULL, version BIGINT,
 UNIQUE KEY uk_marcacion_presupuesto (tienda,inicio_semana)
);
CREATE TABLE IF NOT EXISTS marcacion_asesor (
 id BIGINT NOT NULL AUTO_INCREMENT PRIMARY KEY,
 tienda VARCHAR(4) NOT NULL, fecha DATE NOT NULL, codigo_asesor VARCHAR(30) NOT NULL,
 marcaciones INT NOT NULL, facturas INT NOT NULL, registrado_por BIGINT NOT NULL, version BIGINT,
 UNIQUE KEY uk_marcacion_asesor (tienda,fecha,codigo_asesor)
);
