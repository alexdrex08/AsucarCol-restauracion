package com.sena.meciccolombia.mediccolombia.layout;

import javax.imageio.*;
import javax.imageio.stream.MemoryCacheImageInputStream;
import javax.imageio.stream.MemoryCacheImageOutputStream;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.Locale;
import static com.sena.meciccolombia.mediccolombia.layout.AuroraLayoutContract.Invalid;

/** Bounded decode, new RGB raster and JPEG encode. Never retains original metadata. */
public final class AuroraPhotoCodec {
    public static final int MAX_INPUT=3*1024*1024, MAX_BATCH=12*1024*1024, MAX_OUTPUT=1024*1024;
    private static final int MAX_SIDE=4096, MAX_PIXELS=12_000_000, OUTPUT_SIDE=1024;
    private AuroraPhotoCodec(){}
    public static byte[] normalize(byte[] input) {
        if(input==null||input.length<8||input.length>MAX_INPUT)throw new Invalid();
        boolean jpeg=(input[0]&255)==255&&(input[1]&255)==216&&(input[2]&255)==255;
        boolean png=(input[0]&255)==137&&input[1]==80&&input[2]==78&&input[3]==71&&input[4]==13&&input[5]==10&&input[6]==26&&input[7]==10;
        if(!jpeg&&!png)throw new Invalid();
        try(var stream=new MemoryCacheImageInputStream(new ByteArrayInputStream(input))){
            var readers=ImageIO.getImageReaders(stream);
            if(!readers.hasNext())throw new Invalid();
            var reader=readers.next();
            try {
                String format=reader.getFormatName().toLowerCase(Locale.ROOT);
                if(!(jpeg&&format.equals("jpeg")||png&&format.equals("png")))throw new Invalid();
                reader.setInput(stream,true,true);
                int w=reader.getWidth(0),h=reader.getHeight(0);
                if(w<1||h<1||w>MAX_SIDE||h>MAX_SIDE||(long)w*h>MAX_PIXELS)throw new Invalid();
                var source=reader.read(0);
                if(source==null||source.getWidth()!=w||source.getHeight()!=h)throw new Invalid();
                double scale=Math.min(1.0,(double)OUTPUT_SIDE/Math.max(w,h));
                var out=new BufferedImage(Math.max(1,(int)Math.round(w*scale)),Math.max(1,(int)Math.round(h*scale)),BufferedImage.TYPE_INT_RGB);
                Graphics2D g=out.createGraphics();
                try {g.setColor(Color.WHITE);g.fillRect(0,0,out.getWidth(),out.getHeight());g.setRenderingHint(RenderingHints.KEY_INTERPOLATION,RenderingHints.VALUE_INTERPOLATION_BILINEAR);g.drawImage(source,0,0,out.getWidth(),out.getHeight(),null);}
                finally {g.dispose();source.flush();}
                var writers=ImageIO.getImageWritersByFormatName("jpeg");
                if(!writers.hasNext())throw new Invalid();
                var writer=writers.next();
                var bytes=new ByteArrayOutputStream();
                try(var sink=new MemoryCacheImageOutputStream(bytes)){
                    writer.setOutput(sink);var params=writer.getDefaultWriteParam();params.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);params.setCompressionQuality(.82f);
                    writer.write(null,new IIOImage(out,null,null),params);sink.flush();
                }finally{writer.dispose();out.flush();}
                if(bytes.size()==0||bytes.size()>MAX_OUTPUT)throw new Invalid();
                return bytes.toByteArray();
            }finally{reader.dispose();}
        }catch(IOException|IllegalArgumentException e){throw new Invalid();}
    }
}
