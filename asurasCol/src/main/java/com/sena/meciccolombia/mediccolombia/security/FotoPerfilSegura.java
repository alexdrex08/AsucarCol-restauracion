package com.sena.meciccolombia.mediccolombia.security;

import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.io.IOException;
import java.util.Locale;
import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;

public final class FotoPerfilSegura {
    private FotoPerfilSegura(){}
    public record Imagen(BufferedImage imagen,String formato,String extension){}
    public static Imagen leer(InputStream entrada,String mime)throws IOException{
        try(InputStream in=entrada;ImageInputStream stream=ImageIO.createImageInputStream(in)){
            if(stream==null)throw new IllegalArgumentException("Imagen inválida");
            var readers=ImageIO.getImageReaders(stream);
            if(!readers.hasNext())throw new IllegalArgumentException("Imagen inválida");
            ImageReader reader=readers.next();
            try{
                String formato=reader.getFormatName().toLowerCase(Locale.ROOT);
                boolean png="png".equals(formato)&&"image/png".equals(mime);
                boolean jpg=("jpeg".equals(formato)||"jpg".equals(formato))&&"image/jpeg".equals(mime);
                if(!png&&!jpg)throw new IllegalArgumentException("Formato inválido");
                reader.setInput(stream,true,true);
                int w=reader.getWidth(0),h=reader.getHeight(0);
                if(w<1||h<1||w>4096||h>4096||(long)w*h>8_000_000L)
                    throw new IllegalArgumentException("Dimensiones no permitidas");
                BufferedImage image=reader.read(0);
                if(image==null)throw new IllegalArgumentException("Imagen inválida");
                return new Imagen(image,png?"png":"jpeg",png?".png":".jpg");
            }catch(javax.imageio.IIOException ex){throw new IllegalArgumentException("Imagen inválida",ex);}
            finally{reader.dispose();}
        }
    }
}
