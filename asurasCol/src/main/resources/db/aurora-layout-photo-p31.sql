-- Additive migration for validate profile. Only apply against reviewed LAB/staging
-- after backup and aurora-layout-p1.sql. Hibernate update handles isolated LAB.
CREATE TABLE IF NOT EXISTS aurora_layout_photo (
    usuario_id BIGINT NOT NULL,
    instance_id VARCHAR(38) NOT NULL,
    jpeg MEDIUMBLOB NOT NULL,
    PRIMARY KEY (usuario_id,instance_id),
    CONSTRAINT fk_aurora_photo_layout FOREIGN KEY (usuario_id) REFERENCES aurora_layout_preference(usuario_id)
) ENGINE=InnoDB;
