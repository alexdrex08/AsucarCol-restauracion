package com.sena.meciccolombia.mediccolombia;

import java.time.*;
import java.math.BigDecimal;
import java.util.*;
import java.io.*;
import org.junit.jupiter.api.Test;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.pdfbox.Loader;
import com.sena.meciccolombia.mediccolombia.service.*;
import com.sena.meciccolombia.mediccolombia.service.MarcacionService.*;
import static org.junit.jupiter.api.Assertions.*;

class MarcacionReporteTest {
    @Test void calendarioYProrrateo(){
        var r=MarcacionReporte.rango("semana",LocalDate.of(2026,12,1),null,null,null,null);
        assertEquals(LocalDate.of(2026,11,29),r.desde());assertEquals(LocalDate.of(2026,12,5),r.hasta());
        var anual=MarcacionReporte.rango("anio",null,null,2026,null,null);
        assertEquals(MarcacionReporte.mes(YearMonth.of(2026,1)).desde(),anual.desde());
        BigDecimal suma=BigDecimal.ZERO;
        for(int i=0;i<7;i++)suma=suma.add(MarcacionReporte.cuota(100L,i,i));
        assertEquals(new BigDecimal("100.00"),suma);
        assertNull(MarcacionReporte.cuota(null,0,0));
    }
    @Test void confirmacionVersion(){
        assertDoesNotThrow(()->MarcacionService.verificarConfirmacion(null,null,null,null));
        assertDoesNotThrow(()->MarcacionService.verificarConfirmacion(5L,0L,5L,0L));
        assertThrows(IllegalArgumentException.class,()->MarcacionService.verificarConfirmacion(5L,1L,5L,0L));
        assertThrows(IllegalArgumentException.class,()->MarcacionService.verificarConfirmacion(5L,0L,null,null));
    }
    @Test void exportacionesLegibles()throws Exception{
        LocalDate d=LocalDate.of(2026,11,29);
        var dias=new ArrayList<Dia>();for(int i=0;i<7;i++)dias.add(new Dia(d.plusDays(i),i==0?1:null,i==0?1:null,i==0?42000L:null,null,null));
        var s=new Semana(d,d.plusDays(6),70000L,42000,2,null,null,null,null,dias);
        var resumen=new Resumen(List.of(s),70000,42000,2,true,null,null,null,List.of());
        var reporte=MarcacionReporte.construir("5394",new MarcacionReporte.Rango(d,d.plusDays(6)),d.plusDays(1),List.of(resumen),List.of(new AsesorDia(d,"A01",2,1)));
        try(var wb=new XSSFWorkbook(new ByteArrayInputStream(MarcacionExportador.exportar(reporte,"xlsx")))){
            assertEquals(6,wb.getNumberOfSheets());assertEquals(4.2,wb.getSheet("Detalle diario").getRow(1).getCell(7).getNumericCellValue(),0.000001);assertEquals(42000,wb.getSheet("Detalle diario").getRow(1).getCell(4).getNumericCellValue());assertEquals(org.apache.poi.ss.usermodel.CellType.BLANK,wb.getSheet("Detalle diario").getRow(2).getCell(4).getCellType());
        }
        try(var pdf=Loader.loadPDF(MarcacionExportador.exportar(reporte,"pdf"))){assertTrue(pdf.getNumberOfPages()>=6);assertTrue(new org.apache.pdfbox.text.PDFTextStripper().getText(pdf).contains("Asuras Col"));}
        String csv=new String(MarcacionExportador.exportar(reporte,"csv"),java.nio.charset.StandardCharsets.UTF_8);
        assertTrue(csv.contains("Sin registro"));assertTrue(csv.contains("42000"));assertTrue(csv.startsWith("\uFEFF"));
    }
}
