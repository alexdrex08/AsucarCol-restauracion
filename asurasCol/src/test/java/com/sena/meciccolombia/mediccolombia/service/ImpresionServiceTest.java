package com.sena.meciccolombia.mediccolombia.service;
import java.io.*;
import java.time.*;
import java.util.*;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
class ImpresionServiceTest {
    @Test void columnasExactasSpvTextoYFechaReal()throws Exception{
        var b=ImpresionService.libro("restauraciones",List.of("spv","cliente","creacion"),List.of(List.of("5394000002947","=2+2",LocalDateTime.of(2026,12,7,10,0))));
        try(var w=new XSSFWorkbook(new ByteArrayInputStream(b))){
            var s=w.getSheetAt(0);assertEquals(3,s.getRow(0).getLastCellNum());
            assertEquals("SPV",s.getRow(0).getCell(0).getStringCellValue());
            assertEquals("5394000002947",s.getRow(1).getCell(0).getStringCellValue());
            assertEquals(CellType.STRING,s.getRow(1).getCell(1).getCellType());
            assertEquals("=2+2",s.getRow(1).getCell(1).getStringCellValue());
            assertTrue(DateUtil.isCellDateFormatted(s.getRow(1).getCell(2)));
            assertNotNull(s.getRepeatingRows());assertNotNull(w.getPrintArea(0));assertEquals(1,s.getPrintSetup().getFitWidth());
        }
    }
    @Test void rechazaCamposNoAutorizados(){
        assertThrows(IllegalArgumentException.class,()->ImpresionService.validarColumnas("restauraciones",List.of("password")));
        assertThrows(IllegalArgumentException.class,()->ImpresionService.validarColumnas("clientes",List.of()));
    }
    @Test void numericoMarcaciones()throws Exception{
        var b=ImpresionService.libro("marcaciones",List.of("fecha","venta"),List.of(List.of(LocalDate.of(2026,12,7),15000L)));
        try(var w=new XSSFWorkbook(new ByteArrayInputStream(b))){assertEquals(15000,w.getSheetAt(0).getRow(1).getCell(1).getNumericCellValue());}
    }
}
