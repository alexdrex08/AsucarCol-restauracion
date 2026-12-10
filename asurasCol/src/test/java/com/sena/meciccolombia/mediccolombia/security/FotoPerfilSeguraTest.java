package com.sena.meciccolombia.mediccolombia.security;

import org.junit.jupiter.api.Test;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import javax.imageio.ImageIO;
import static org.junit.jupiter.api.Assertions.*;

class FotoPerfilSeguraTest {
    private byte[] imagen(String formato,int w,int h)throws Exception{
        var out=new ByteArrayOutputStream();
        assertTrue(ImageIO.write(new BufferedImage(w,h,BufferedImage.TYPE_INT_RGB),formato,out));
        return out.toByteArray();
    }
    @Test void formatosYDimensiones()throws Exception{
        var png=imagen("png",32,32);
        assertEquals(".png",FotoPerfilSegura.leer(new ByteArrayInputStream(png),"image/png").extension());
        assertEquals(".jpg",FotoPerfilSegura.leer(new ByteArrayInputStream(imagen("jpeg",32,32)),"image/jpeg").extension());
        assertThrows(IllegalArgumentException.class,()->FotoPerfilSegura.leer(new ByteArrayInputStream(png),"image/jpeg"));
        assertThrows(IllegalArgumentException.class,()->FotoPerfilSegura.leer(new ByteArrayInputStream("<svg/>".getBytes()),"image/png"));
        assertThrows(IllegalArgumentException.class,()->FotoPerfilSegura.leer(new ByteArrayInputStream(imagen("png",4097,1)),"image/png"));
    }
}
