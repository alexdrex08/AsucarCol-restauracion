package com.sena.meciccolombia.mediccolombia.layout;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import java.util.Optional;

/** MySQL aggregate, no user-controlled SQL. Called inside service transactions. */
@Repository
public class AuroraLayoutStore {
    public record Row(long revision,String payload) {}
    private final JdbcTemplate jdbc;
    public AuroraLayoutStore(JdbcTemplate jdbc){this.jdbc=jdbc;}
    public Optional<Row> find(long owner,boolean lock) {
        String sql="SELECT revision,payload FROM aurora_layout_preference WHERE usuario_id=?"+(lock?" FOR UPDATE":"");
        return jdbc.query(sql,(rs,i)->new Row(rs.getLong("revision"),rs.getString("payload")),owner).stream().findFirst();
    }
    public void ensure(long owner,String empty) {
        // A concurrent first writer waits on the same primary key. No overwrite.
        jdbc.update("INSERT INTO aurora_layout_preference (usuario_id,revision,payload) VALUES (?,0,?) ON DUPLICATE KEY UPDATE usuario_id=usuario_id",owner,empty);
    }
    public boolean replace(long owner,long expected,String payload) {
        return jdbc.update("UPDATE aurora_layout_preference SET revision=revision+1,payload=? WHERE usuario_id=? AND revision=?",payload,owner,expected)==1;
    }
}
