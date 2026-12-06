package com.sena.meciccolombia.mediccolombia.service;

import java.text.Normalizer;
import java.time.*;
import java.util.*;
import java.util.regex.*;

public final class MarcacionIntenciones {
    private MarcacionIntenciones(){}
    public enum Intencion { FALTANTE, CUMPLIMIENTO, VENTA, PRESUPUESTO, RITMO, PROYECCION, MEJOR_DIA, TIPOS, ASESORES, CONVERSION, AYUDA, DESCONOCIDA }
    public enum Alcance { MES, SEMANA, DIA }
    public record Contexto(Intencion intencion,Alcance alcance,LocalDate referencia,int objetivo,Long monto,String tipo){
        public Contexto(Intencion intencion,Alcance alcance,LocalDate referencia,int objetivo,Long monto){this(intencion,alcance,referencia,objetivo,monto,null);}
    }
    public record Consulta(Intencion intencion,Alcance alcance,LocalDate referencia,int objetivo,Long monto,String tipo, String aviso) {
        public Contexto contexto(){return new Contexto(intencion,alcance,referencia,objetivo,monto,tipo);}
    }
    private static final Map<String,String> ERRORES=Map.ofEntries(
        Map.entry("respuesto","presupuesto"),Map.entry("presupesto","presupuesto"),
        Map.entry("presupueso","presupuesto"),Map.entry("presupusto","presupuesto"),
        Map.entry("cumplimienot","cumplimiento"),Map.entry("cumplimieto","cumplimiento"),
        Map.entry("marcacioness","marcaciones"),Map.entry("marcacioens","marcaciones"),
        Map.entry("marcacioes","marcaciones"),Map.entry("cuanot","cuanto"),Map.entry("cuantass","cuantas"),Map.entry("marcasion","marcacion"),Map.entry("marcasiones","marcaciones"),Map.entry("cumpliminto","cumplimiento"),Map.entry("presupueto","presupuesto"),Map.entry("cuanats","cuantas"),Map.entry("cuatnas","cuantas"));
    public static String normalizar(String texto){
        String n=Normalizer.normalize(texto.toLowerCase(Locale.ROOT),Normalizer.Form.NFD)
            .replaceAll("\\p{M}+","").replaceAll("[^a-z0-9$%., -]"," ").replaceAll("\\s+"," ").trim();
        return Arrays.stream(n.split(" ")).map(x->ERRORES.getOrDefault(x,x)).reduce((a,b)->a+" "+b).orElse("");
    }
    private static boolean tiene(String n,String regex){return Pattern.compile("\\b(?:"+regex+")\\b").matcher(n).find();}
    private static final List<String> MESES=List.of("enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre");
    public static Consulta interpretar(String texto,YearMonth seleccionado,LocalDate hoy,Contexto previo){
        if(texto==null||texto.isBlank()||texto.length()>240)throw new IllegalArgumentException("Escribe una pregunta de hasta 240 caracteres.");
        String n=normalizar(texto);
        Intencion i=Intencion.DESCONOCIDA;
        String tipo=tiene(n,"tipo a|solo a|todas a")?"A":tiene(n,"tipo b|solo b|todas b")?"B":null;
        boolean falta=tiene(n,"falt\\w*|restan|necesit\\w*|pendiente\\w*|debo|deberia|tengo que|requiero");
        boolean ritmo=tiene(n,"diari\\w*|por dia|cada dia|ritmo");
        boolean conversion=tiene(n,"convert\\w*|equival\\w*|representan|cuantos pesos|cuantas marcaciones");
        boolean meta=tiene(n,"presupuesto|meta|objetivo|cumplir|110|100");
        if(tiene(n,"ayuda|que puedes|que puedo preguntar|opciones|hola"))i=Intencion.AYUDA;
        else if(tiene(n,"asesor\\w*|factura\\w*|participacion del equipo"))i=Intencion.ASESORES;
        else if(tiene(n,"mejor dia|dia mejor|dia con mas|mayor venta|dia mas vendi"))i=Intencion.MEJOR_DIA;
        else if(tiene(n,"proye\\w*|cerrar\\w*|cierre|terminar\\w*|si sigo|promedio|media diaria"))i=Intencion.PROYECCION;
        else if(ritmo&&(falta||meta))i=Intencion.RITMO;
        else if(falta)i=Intencion.FALTANTE;
        else if(conversion&&tiene(n,"pesos|cop|dinero|convert\\w*|equival\\w*|representan")&&!tiene(n,"hice|llevo|realice|vendi|vendidas"))i=Intencion.CONVERSION;
        else if(tiene(n,"cumplimiento|porcentaje|voy bien|voy atrasado|como voy|vamos bien|vamos atrasados|avance|cumpli\\w*"))i=Intencion.CUMPLIMIENTO;
        else if(tiene(n,"tipo a|tipo b|tipos|distribucion")&&!meta)i=Intencion.TIPOS;
        else if(tiene(n,"venta\\w*|vend\\w*|hice|llevo|realice|marcac\\w*|produje|produccion|ingreso\\w*"))i=Intencion.VENTA;
        else if(meta)i=Intencion.PRESUPUESTO;
        boolean seguimiento=n.matches("^(y|entonces|ahora|tambien|solo|en cambio)\\b.*")||n.matches("(tipo [ab]|110 ?%?|100 ?%?|esta semana|este mes|hoy|ayer|por dia|diarias)");
        if(i==Intencion.DESCONOCIDA&&previo!=null&&seguimiento&&tiene(n,"semana|mes|hoy|ayer|por dia|diarias|tipo a|tipo b|solo a|solo b|110|100|ambos tipos"))i=previo.intencion();
        if(i==Intencion.FALTANTE&&ritmo)i=Intencion.RITMO;
        if(previo!=null&&seguimiento&&tiene(n,"ambos tipos")&&Set.of(Intencion.FALTANTE,Intencion.RITMO,Intencion.CONVERSION).contains(previo.intencion()))i=previo.intencion();
        if(previo!=null&&seguimiento&&tipo!=null&&i==Intencion.TIPOS&&Set.of(Intencion.FALTANTE,Intencion.RITMO,Intencion.CONVERSION).contains(previo.intencion()))i=previo.intencion();
        if(previo!=null&&seguimiento&&n.matches(".*\\b(110|100)\\b.*")&&i==Intencion.PRESUPUESTO&&Set.of(Intencion.FALTANTE,Intencion.RITMO,Intencion.CUMPLIMIENTO).contains(previo.intencion()))i=previo.intencion();
        if(tipo==null&&seguimiento&&previo!=null&&("A".equals(previo.tipo())||"B".equals(previo.tipo()))&&!tiene(n,"ambos|ambas|todos|todas|tipos"))tipo=previo.tipo();
        int objetivo=tiene(n,"110")?110:tiene(n,"100")?100:seguimiento&&previo!=null?previo.objetivo():100;
        LocalDate ref=MarcacionCalculos.semanas(seleccionado).get(0);
        Alcance alcance=Alcance.MES;
        if(seguimiento&&previo!=null){alcance=previo.alcance();ref=previo.referencia();}
        String aviso=null;
        if(tiene(n,"ano|anual|trimestre|quincena|proximo mes|mes siguiente|proxima semana|semana siguiente|manana|anteayer|rango|desde|hasta") && i!=Intencion.AYUDA)
            aviso="Esta consulta admite día, semana comercial o mes comercial. Selecciona el mes en la pantalla o usa Exportaciones para otros rangos.";
        if(tiene(n,"hoy|ayer|esta semana|semana actual|semana pasada|semana anterior|este mes|mes actual|mes pasado|mes anterior"))ref=hoy;
        if(tiene(n,"mes pasado|mes anterior"))ref=MarcacionCalculos.semanas(MarcacionCalculos.periodo(hoy).minusMonths(1)).get(0);
        if(tiene(n,"semana pasada|semana anterior"))ref=hoy.minusWeeks(1);
        if(tiene(n,"ayer"))ref=hoy.minusDays(1);
        if(tiene(n,"mes|mensual|global"))alcance=Alcance.MES;
        if(tiene(n,"semana|semanal")&&tiene(n,"mes|mensual|global")&&tiene(n,"y|o")&&!tiene(n,"semana [0-9]+"))aviso="¿Quieres consultar la semana o el mes? Haz una pregunta por periodo.";
        if(tiene(n,"semana|semanal"))alcance=Alcance.SEMANA;
        if(tiene(n,"hoy|ayer|dia de hoy")&&!tiene(n,"semana|mes|mensual|semanal"))alcance=Alcance.DIA;
        if(tiene(n,"semana|semanal")&&!tiene(n,"esta semana|semana actual|semana pasada|semana anterior")&&seleccionado.equals(MarcacionCalculos.periodo(hoy)))ref=hoy;
        Matcher iso=Pattern.compile("\\b(\\d{4}-\\d{2}-\\d{2})\\b").matcher(n);
        if(iso.find()){try{ref=LocalDate.parse(iso.group(1));if(!tiene(n,"semana|mes"))alcance=Alcance.DIA;}catch(DateTimeException e){aviso="La fecha indicada no es válida.";}}
        Matcher numeroSemana=Pattern.compile("\\bsemana\\s+([0-9]{1,2})\\b").matcher(n);
        int mesNombrado=0;
        for(int m=0;m<MESES.size();m++)if(tiene(n,MESES.get(m))){mesNombrado=m+1;break;}
        if(mesNombrado>0){
            Matcher year=Pattern.compile("\\b(20[0-9]{2}|2100)\\b").matcher(n);
            int anio=year.find()?Integer.parseInt(year.group(1)):seleccionado.getYear();
            ref=MarcacionCalculos.semanas(YearMonth.of(anio,mesNombrado)).get(0);
            if(!tiene(n,"semana")&&!iso.find(0))alcance=Alcance.MES;
        }
        if(numeroSemana.find()){
            int num=Integer.parseInt(numeroSemana.group(1));
            var semanas=MarcacionCalculos.semanas(MarcacionCalculos.periodo(ref));
            if(num<1||num>semanas.size())aviso="Esa semana no existe en el mes comercial seleccionado.";
            else{ref=semanas.get(num-1);alcance=Alcance.SEMANA;}
        }
        if(tiene(n,"semana|semanal")&&!numeroSemana.find(0)&&!tiene(n,"esta semana|semana actual|semana pasada|semana anterior")&&(!seleccionado.equals(MarcacionCalculos.periodo(hoy))||mesNombrado>0)&&!iso.find(0)&&!seguimiento)
            aviso="Para un mes histórico, indica el número de semana, por ejemplo «semana 2».";
        Long monto=null;
        if(i==Intencion.CONVERSION){
            if(previo!=null&&seguimiento&&previo.intencion()==Intencion.CONVERSION) monto=previo.monto();
            Matcher amount=Pattern.compile("(?:\\$\\s*)?(\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:\\s*(millones|millon|mil))?").matcher(n);
            if(amount.find()){
                try{
                    if(n.matches(".*-\\s*\\$?\\s*\\d+.*")){aviso="Introduce un importe positivo o cero.";}
                    if(n.matches(".*\\d,\\d.*"))aviso="Usa puntos de miles y pesos enteros, por ejemplo $ 450.000.";
                    monto=Long.parseLong(amount.group(1).replace(".",""));
                    if(amount.group(2)!=null)monto=Math.multiplyExact(monto,amount.group(2).equals("mil")?1000L:1000000L);
                    if(monto>1000000000000L)throw new ArithmeticException();
                    if(n.matches(".*\\d+[,.]\\d{1,2}(?:\\D.*|$)")&&!amount.group(1).contains("."))aviso="Usa cantidades enteras, por ejemplo $ 150.000.";
                }catch(RuntimeException e){aviso="El valor está fuera de rango.";}
            }
            if(monto!=null&&(monto<0||monto>1000000000000L))aviso="El valor está fuera de rango.";
            if(monto==null&&aviso==null)aviso="Indica un importe en pesos, por ejemplo «¿A cuántas marcaciones equivalen $ 450.000?».";
            if(tiene(n,"cuantos pesos")&&!tiene(n,"cop|pesos a|pesos en")&&tiene(n,"marcaciones|tipo"))aviso="Por ahora convierto importes en pesos a servicios A o B. Escribe el importe en COP.";
        }
        if(tiene(n,"elimina|eliminar|borra|borrar|modifica|modificar|registra|registrar|guarda|guardar|actualiza|actualizar")&&!tiene(n,"registrado|registrados|registrada|registradas"))aviso="El asistente solo consulta información. Usa los formularios para registrar o modificar datos.";
        if(ref.getYear()<1999||ref.getYear()>2101||MarcacionCalculos.periodo(ref).getYear()<2000||MarcacionCalculos.periodo(ref).getYear()>2100)aviso="El periodo permitido es de 2000 a 2100.";
        return new Consulta(i,alcance,ref,objetivo,monto,tipo,aviso);
    }
}
