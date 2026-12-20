package com.sena.meciccolombia.mediccolombia.layout;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.transaction.support.TransactionTemplate;
import java.util.concurrent.*;
import static org.junit.jupiter.api.Assertions.*;
import static com.sena.meciccolombia.mediccolombia.layout.AuroraLayoutContract.*;
import static com.sena.meciccolombia.mediccolombia.layout.AuroraLayoutPersistenceTest.*;

/** Opt-in real MySQL test; only an empty dedicated schema, never the app DB. */
@EnabledIfEnvironmentVariable(named="ASURAS_LAYOUT_TEST_DB_URL",matches=".+")
class AuroraLayoutMysqlTest {
    @Test void actualMysqlFirstWriteRaceResetAndPersistence() throws Exception {
        String url=System.getenv("ASURAS_LAYOUT_TEST_DB_URL");
        // Refuse any other schema and any nonempty schema before touching it.
        assertTrue(url.matches("jdbc:mysql://(?:localhost|127\\.0\\.0\\.1)(?::[0-9]{1,5})?/asuras_layout_test(?:\\?[^#]*)?"),"Use an empty local asuras_layout_test schema");
        var ds=new DriverManagerDataSource(url,System.getenv("ASURAS_DB_USER"),System.getenv("ASURAS_DB_PASSWORD"));
        var jdbc=new JdbcTemplate(ds);
        assertEquals("asuras_layout_test",jdbc.queryForObject("SELECT DATABASE()",String.class));
        assertEquals(0L,jdbc.queryForObject("SELECT COUNT(*) FROM information_schema.tables WHERE table_schema=DATABASE()",Long.class));
        boolean createdUser=false,createdLayout=false,createdPhoto=false;
        ExecutorService pool=Executors.newFixedThreadPool(2);
        try {
            jdbc.execute("CREATE TABLE usuario (id_usuario BIGINT NOT NULL PRIMARY KEY) ENGINE=InnoDB");createdUser=true;
            new ResourceDatabasePopulator(new ClassPathResource("db/aurora-layout-p1.sql")).execute(ds);createdLayout=true;
            new ResourceDatabasePopulator(new ClassPathResource("db/aurora-layout-photo-p31.sql")).execute(ds);createdPhoto=true;
            jdbc.update("INSERT INTO usuario(id_usuario) VALUES (1),(2)");
            var service=new AuroraLayoutService(new AuroraLayoutStore(jdbc));
            var tx=new TransactionTemplate(new DataSourceTransactionManager(ds));
            assertEquals(0,service.read(1).revision());
            var start=new CountDownLatch(1);
            Callable<String> writer=()->{start.await();try{tx.execute(s->service.save(1,HOME,save(0)));return "saved";}catch(Conflict e){return "conflict";}};
            var a=pool.submit(writer);var b=pool.submit(writer);start.countDown();
            assertEquals(java.util.Set.of("saved","conflict"),java.util.Set.of(a.get(15,TimeUnit.SECONDS),b.get(15,TimeUnit.SECONDS)));
            assertEquals(1,service.read(1).revision());assertEquals(0,service.read(2).revision());
            tx.execute(s->service.save(2,HOME,save(0)));
            // A new store/service instance retrieves the committed data, not JVM state.
            var reopened=new AuroraLayoutService(new AuroraLayoutStore(new JdbcTemplate(ds)));
            assertEquals(1,reopened.read(1).layouts().size());assertEquals(1,reopened.read(2).layouts().size());
            var reset=tx.execute(s->service.resetAll(1,resetBody(1,true)));
            assertEquals(2,reset.revision());assertTrue(reset.layouts().isEmpty());
            assertThrows(Conflict.class,()->tx.execute(s->service.save(1,HOME,save(1))));
            assertEquals(1,reopened.read(2).revision());assertEquals(1,reopened.read(2).layouts().size());
            tx.execute(s->{service.save(1,HOME,save(2));s.setRollbackOnly();return null;});
            assertEquals(2,reopened.read(1).revision());assertTrue(reopened.read(1).layouts().isEmpty());
            byte[] image=AuroraLayoutPhotoTest.png(20,20);
            tx.execute(s->service.saveWithPhotos(1,AuroraLayoutPhotoTest.photoRequest(2),java.util.Map.of(WIDGET,image)));
            assertTrue(reopened.readPhoto(1,WIDGET).isPresent());assertTrue(reopened.readPhoto(2,WIDGET).isEmpty());
            tx.execute(s->{service.resetAll(1,resetBody(3,true));s.setRollbackOnly();return null;});
            assertTrue(reopened.readPhoto(1,WIDGET).isPresent());assertEquals(3,reopened.read(1).revision());
            tx.execute(s->service.resetAll(1,resetBody(3,true)));
            assertTrue(reopened.readPhoto(1,WIDGET).isEmpty());assertEquals(0L,jdbc.queryForObject("SELECT COUNT(*) FROM aurora_layout_photo",Long.class));
            // P5: one committed aggregate with an image, a shortcut, favorites and both real surfaces.
            String shortcutId="w-bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
            String mixed=request(4,"["+placement(WIDGET,PHOTO,0,0,2,2)+","+placement(shortcutId,CUSTOM,2,0,1,1)+"]");
            byte[] mixedBody=bytes(mixed.substring(0,mixed.length()-1)+",\"favorites\":[\"marcaciones-hoy\",\"restauraciones-pendientes\"],\"shortcuts\":[{\"instanceId\":\""+shortcutId+"\",\"target\":\"record:restauracion-detalle:42:2790\"}]}");
            var mixedSaved=tx.execute(s->service.saveWithPhotos(1,mixedBody,java.util.Map.of(WIDGET,image)));
            assertEquals(5,mixedSaved.revision());assertEquals(3,mixedSaved.layouts().size());
            byte[] originalPhoto=reopened.readPhoto(1,WIDGET).orElseThrow();
            assertEquals("record:restauracion-detalle:42:2790",reopened.read(1).layouts().get(SHORTCUTS).placements().get(0).sectionType());
            String inicio=request(5,"["+placement("restauraciones","restauraciones",0,0,1,1)+","+placement("marcaciones","marcaciones",1,0,1,1)+","+placement("clientes","clientes",2,0,1,1)+","+placement("usuarios","usuarios",0,1,1,1)+","+placement("parametros","parametros",1,1,1,1)+"]").replace("\"home-workspace\"","\"inicio-modulos\"");
            tx.execute(s->service.save(1,"inicio-modulos",bytes(inicio)));
            String marking=request(6,"["+placement("semana","semana",0,0,1,1)+","+placement("mes","mes",1,0,1,1)+","+placement("ritmo","ritmo",2,0,1,1)+"]").replace("\"home-workspace\"","\"marcaciones-resumen\"");
            tx.execute(s->service.save(1,"marcaciones-resumen",bytes(marking)));
            var aggregate=reopened.read(1);
            assertEquals(7,aggregate.revision());assertEquals(5,aggregate.layouts().size());
            assertEquals(mixedSaved.layouts().get(HOME).placements(),aggregate.layouts().get(HOME).placements());
            assertEquals(mixedSaved.layouts().get(FAVORITES).placements(),aggregate.layouts().get(FAVORITES).placements());
            assertEquals(mixedSaved.layouts().get(SHORTCUTS).placements(),aggregate.layouts().get(SHORTCUTS).placements());
            assertArrayEquals(originalPhoto,reopened.readPhoto(1,WIDGET).orElseThrow());
            assertTrue(reopened.readPhoto(2,WIDGET).isEmpty());
            assertThrows(Conflict.class,()->tx.execute(s->service.saveWithPhotos(1,mixedBody,java.util.Map.of(WIDGET,image))));
            byte[] replacement=AuroraLayoutPhotoTest.png(21,20);
            byte[] changed=bytes(new String(mixedBody,java.nio.charset.StandardCharsets.UTF_8).replace("\"baseRevision\":4","\"baseRevision\":7").replace("record:restauracion-detalle:42:2790","nav:marcaciones"));
            tx.execute(s->{service.saveWithPhotos(1,changed,java.util.Map.of(WIDGET,replacement));s.setRollbackOnly();return null;});
            assertEquals(aggregate,reopened.read(1));assertArrayEquals(originalPhoto,reopened.readPhoto(1,WIDGET).orElseThrow());
            assertEquals(8,tx.execute(s->service.resetAll(1,resetBody(7,true))).revision());
            assertTrue(reopened.read(1).layouts().isEmpty());assertTrue(reopened.readPhoto(1,WIDGET).isEmpty());
            assertEquals(1,reopened.read(2).revision());assertEquals(0L,jdbc.queryForObject("SELECT COUNT(*) FROM aurora_layout_photo",Long.class));
        }finally{
            pool.shutdownNow();
            if(pool.awaitTermination(20,TimeUnit.SECONDS)){
                if(createdPhoto)jdbc.execute("DROP TABLE aurora_layout_photo");
                if(createdLayout)jdbc.execute("DROP TABLE aurora_layout_preference");
                if(createdUser)jdbc.execute("DROP TABLE usuario");
            }
        }
    }
}
