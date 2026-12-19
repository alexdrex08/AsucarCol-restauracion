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
    public Optional<byte[]> photo(long owner,String id) {
        return jdbc.query("SELECT jpeg FROM aurora_layout_photo WHERE usuario_id=? AND instance_id=?",(rs,i)->rs.getBytes(1),owner,id).stream().findFirst();
    }
    public void putPhoto(long owner,String id,byte[] jpeg) {
        jdbc.update("INSERT INTO aurora_layout_photo (usuario_id,instance_id,jpeg) VALUES (?,?,?) ON DUPLICATE KEY UPDATE jpeg=VALUES(jpeg)",owner,id,jpeg);
    }
    public void deletePhoto(long owner,String id) {
        jdbc.update("DELETE FROM aurora_layout_photo WHERE usuario_id=? AND instance_id=?",owner,id);
    }
}
