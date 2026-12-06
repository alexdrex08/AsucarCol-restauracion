package com.sena.meciccolombia.mediccolombia.service;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.math.BigDecimal;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.*;
import com.sena.meciccolombia.mediccolombia.service.MarcacionReporte.*;

public final class MarcacionExportador {
    private MarcacionExportador(){}
    private static final MarcacionFormato FORMATO=new MarcacionFormato();
    public static byte[] exportar(Documento doc,String formato)throws IOException {
        return switch(formato){case "xlsx"->excel(doc);case "pdf"->pdf(doc);case "csv"->csv(doc);default->throw new IllegalArgumentException("Formato no válido.");};
    }
    private static String visible(Object v,Tipo tipo){
        if(v==null)return "—";
        if(v instanceof Number n)return switch(tipo){
            case COP->FORMATO.cop(n);case ENTERO->FORMATO.entero(n);case PORCENTAJE->FORMATO.porcentaje(n);
            case DECIMAL->FORMATO.decimal(n);default->n.toString();};
        return v.toString();
    }
    private static String csvValor(Object v,Tipo tipo){
        if(v==null)return "";
        if(v instanceof Number n)return n instanceof BigDecimal b?b.toPlainString().replace('.',','):n.toString();
        String s=v.toString();
        // Impide fórmulas al abrir texto en programas de hoja de cálculo.
        if(!s.isEmpty()&&"=+-@\t\r".indexOf(s.charAt(0))>=0)s="'"+s;
        return s;
    }
    private static void linea(StringBuilder b,List<String> c){
        for(int i=0;i<c.size();i++){if(i>0)b.append(';');b.append('"').append(c.get(i).replace("\"","\"\"")).append('"');}b.append("\r\n");
    }
    static byte[] csv(Documento doc){
        var columnas=new LinkedHashSet<String>();for(Tabla t:doc.tablas())for(Columna c:t.columnas())columnas.add(c.nombre());
        var header=new ArrayList<String>();header.add("Sección");header.addAll(columnas);
        StringBuilder b=new StringBuilder("\uFEFF");linea(b,header);
        for(Tabla t:doc.tablas())for(List<Object> fila:t.filas()){
            var vals=new HashMap<String,String>();for(int i=0;i<t.columnas().size();i++)vals.put(t.columnas().get(i).nombre(),csvValor(fila.get(i),MarcacionReporte.tipoCelda(t,fila,i)));
            var row=new ArrayList<String>();row.add(t.nombre());for(String c:columnas)row.add(vals.getOrDefault(c,""));linea(b,row);
        }
        return b.toString().getBytes(StandardCharsets.UTF_8);
    }
    static byte[] excel(Documento doc)throws IOException{
        try(var wb=new XSSFWorkbook();var out=new ByteArrayOutputStream()){
            Font headerFont=wb.createFont();headerFont.setBold(true);headerFont.setColor(IndexedColors.WHITE.getIndex());
            CellStyle header=wb.createCellStyle();header.setFont(headerFont);header.setFillForegroundColor(IndexedColors.DARK_BLUE.getIndex());header.setFillPattern(FillPatternType.SOLID_FOREGROUND);
            var estilos=new EnumMap<Tipo,CellStyle>(Tipo.class);DataFormat df=wb.createDataFormat();
            for(Tipo tipo:Tipo.values()){CellStyle s=wb.createCellStyle();switch(tipo){
                case COP->s.setDataFormat(df.getFormat("\"$\" #,##0.##;[Red]-\"$\" #,##0.##"));
                case ENTERO->s.setDataFormat(df.getFormat("#,##0"));
                case PORCENTAJE->s.setDataFormat(df.getFormat("0.00%"));
                case DECIMAL->s.setDataFormat(df.getFormat("0.00"));default->{}
            }estilos.put(tipo,s);}
            for(Tabla t:doc.tablas()){
                Sheet sh=wb.createSheet(t.nombre());Row h=sh.createRow(0);
                for(int i=0;i<t.columnas().size();i++){Cell c=h.createCell(i);c.setCellValue(t.columnas().get(i).nombre());c.setCellStyle(header);sh.setColumnWidth(i,Math.min(42,Math.max(17,t.columnas().get(i).nombre().length()+4))*256);}
                int ri=1;for(List<Object> fila:t.filas()){Row row=sh.createRow(ri++);
                    for(int i=0;i<fila.size();i++){Cell cell=row.createCell(i);Object v=fila.get(i);Tipo tipo=MarcacionReporte.tipoCelda(t,fila,i);cell.setCellStyle(estilos.get(tipo));
                        if(v instanceof Number n)cell.setCellValue(tipo==Tipo.PORCENTAJE?n.doubleValue()/100d:n.doubleValue());else if(v!=null)cell.setCellValue(v.toString());}
                }
                if(t.nombre().equals("Resumen")){sh.setColumnWidth(0,34*256);sh.setColumnWidth(1,25*256);}
                sh.createFreezePane(0,1);
                if(!t.filas().isEmpty())sh.setAutoFilter(new org.apache.poi.ss.util.CellRangeAddress(0,ri-1,0,t.columnas().size()-1));
            }
            wb.write(out);return out.toByteArray();
        }
    }
    static byte[] pdf(Documento doc)throws IOException{
        try(PDDocument pdf=new PDDocument();var out=new ByteArrayOutputStream()){
            PDFont normal=new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            PDFont bold=new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            for(Tabla t:doc.tablas()){
                int offset=0;do{
                    PDRectangle size=new PDRectangle(PDRectangle.A4.getHeight(),PDRectangle.A4.getWidth());
                    PDPage page=new PDPage(size);pdf.addPage(page);
                    try(PDPageContentStream cs=new PDPageContentStream(pdf,page)){
                        float y=size.getHeight()-36, w=(size.getWidth()-64)/t.columnas().size();
                        escribir(cs,bold,16,32,y,"Asuras Col | Marcaciones");y-=21;
                        escribir(cs,normal,10,32,y,"Tienda "+doc.tienda()+" | "+doc.rango().desde()+" a "+doc.rango().hasta()+" | Generado "+doc.generado());y-=26;
                        escribir(cs,bold,13,32,y,t.nombre());y-=23;
                        cs.setNonStrokingColor(new java.awt.Color(36,60,91));cs.addRect(32,y-7,size.getWidth()-64,22);cs.fill();cs.setNonStrokingColor(java.awt.Color.WHITE);
                        for(int i=0;i<t.columnas().size();i++)ajustar(cs,bold,32+i*w+4,y,t.columnas().get(i).nombre(),w-8);
                        cs.setNonStrokingColor(new java.awt.Color(25,35,48));y-=23;
                        if(t.filas().isEmpty())escribir(cs,normal,10,36,y,"Sin registros.");
                        while(offset<t.filas().size()&&y>54){
                            var fila=t.filas().get(offset);
                            if(offset%2==0){cs.setNonStrokingColor(new java.awt.Color(241,245,249));cs.addRect(32,y-5,size.getWidth()-64,17);cs.fill();cs.setNonStrokingColor(new java.awt.Color(25,35,48));}
                            for(int i=0;i<fila.size();i++)ajustar(cs,normal,32+i*w+4,y,visible(fila.get(i),MarcacionReporte.tipoCelda(t,fila,i)),w-8);
                            offset++;y-=18;
                        }
                        escribir(cs,normal,8,32,24,"COP | Presupuesto parcial: prorrateo semanal; sin registro no equivale a cero. | Página "+pdf.getNumberOfPages());
                    }
                }while(offset<t.filas().size());
            }
            pdf.save(out);return out.toByteArray();
        }
    }
    private static void ajustar(PDPageContentStream cs,PDFont f,float x,float y,String s,float ancho)throws IOException{
        s=s.replace('−','-').replace('—','-').replace('–','-');
        float size=9;
        float texto=f.getStringWidth(s)/1000;
        if(texto>0)size=Math.min(size,ancho/texto);
        escribir(cs,f,size,x,y,s);
    }
    private static void escribir(PDPageContentStream cs,PDFont font,float size,float x,float y,String s)throws IOException{
        cs.beginText();cs.setFont(font,size);cs.newLineAtOffset(x,y);cs.showText(s);cs.endText();
    }
}
