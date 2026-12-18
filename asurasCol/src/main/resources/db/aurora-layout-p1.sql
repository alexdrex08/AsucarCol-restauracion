-- Additive migration for the validate profile; execute ONLY against reviewed
-- LAB/staging schema (Hibernate update already handles LAB development).
-- Apply after backup and checking usuario.id_usuario is BIGINT.
CREATE TABLE IF NOT EXISTS aurora_layout_preference (
    usuario_id BIGINT NOT NULL,
    revision BIGINT NOT NULL,
    payload LONGTEXT NOT NULL,
    PRIMARY KEY (usuario_id),
    CONSTRAINT fk_aurora_layout_usuario FOREIGN KEY (usuario_id) REFERENCES usuario(id_usuario)
) ENGINE=InnoDB;
