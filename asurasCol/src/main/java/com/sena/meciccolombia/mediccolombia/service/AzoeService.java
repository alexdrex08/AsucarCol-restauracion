package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.regex.*;
import java.math.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import lombok.RequiredArgsConstructor;
import com.sena.meciccolombia.mediccolombia.web.dto.response.*;
import com.sena.meciccolombia.mediccolombia.service.MarcacionIntenciones.Contexto;
import static com.sena.meciccolombia.mediccolombia.service.AzoeLenguaje.*;
import com.sena.meciccolombia.mediccolombia.service.AzoePersonalidad.Tema;
import com.sena.meciccolombia.mediccolombia.service.AzoePersonalidad.Social;

@Service @RequiredArgsConstructor
public class AzoeService {
    private final MarcacionAsistente marcaciones;
    private final MarcacionService datosMarcacion;
    private final IRestauracionService restauraciones;
    private final ClienteService clientes;
    private final IAlertaRestauracionService alertas;
    private final AzoeConsultasSistema sistema;
    private final AzoeOperaciones operaciones;
    private static final MarcacionFormato F=new MarcacionFormato();
    private static final DateTimeFormatter FECHA=DateTimeFormatter.ofPattern("d 'de' MMMM 'de' uuuu",Locale.forLanguageTag("es-CO"));
    private static final DateTimeFormatter HORA=DateTimeFormatter.ofPattern("d 'de' MMMM 'de' uuuu, HH:mm",Locale.forLanguageTag("es-CO"));
    private static final List<String> INICIO=List.of("¿Cuánto me falta esta semana?","¿Cuántas marcaciones necesito hoy?","Consultar restauración por SPV","Buscar cliente por nombre","¿Cuántas restauraciones he subido hoy?","¿Cuántas están en tienda?","Ejemplos de consultas de marcaciones","Ventanas disponibles");
    public record Dato(String etiqueta,String valor){}
    public record Opcion(int numero,String etiqueta,String valor,String tipo){
        public Opcion(int numero,String etiqueta,String valor){this(numero,etiqueta,valor,null);}
    }
    public record Enlace(String texto,String ruta){}
    public record CambioDatos(String modulo,List<Long> restauraciones){}
    public record Respuesta(String titulo,String mensaje,List<Dato> datos,List<Opcion> opciones,List<String> sugerencias,List<Enlace> enlaces,boolean pedirFecha,CambioDatos cambio){
        public Respuesta(String titulo,String mensaje,List<Dato> datos,List<Opcion> opciones,List<String> sugerencias,List<Enlace> enlaces,boolean pedirFecha){this(titulo,mensaje,datos,opciones,sugerencias,enlaces,pedirFecha,null);}
        public Respuesta conCambio(String modulo,List<Long> ids){return new Respuesta(titulo,mensaje,datos,opciones,sugerencias,enlaces,pedirFecha,new CambioDatos(modulo,List.copyOf(ids)));}
        public Respuesta conMensaje(String nuevo){return new Respuesta(titulo,nuevo,datos,opciones,sugerencias,enlaces,pedirFecha,cambio);}
    }
    public record Turno(String pregunta,Respuesta respuesta){}
    public record Vista(String version,List<Turno> historial,Respuesta bienvenida){}
    private record Seleccion(String clase,Long id,String etiqueta,String spv){}
    public static final class Conversacion {
        private final ArrayDeque<Turno> historial=new ArrayDeque<>();
        private List<Seleccion> opciones=List.of();
        private Seleccion actual;
        private String pendiente;
        private String consultaFecha;
        private Contexto marcacion;
        private AzoeAdvancedMarking.Request marcacionAvanzada;
        private LocalDate fechaMarcacion;
        private LocalDate hoyConsulta;
        private String dominio="";
        private Tema tema=Tema.GENERAL;
        private int varianteSocial, varianteTrato;
        public synchronized Tema tema(){return tema;}
        private void cancelarConsulta(){invalidarResultados();observadoRest=null;nombrePendiente=null;venceNombre=null;venceOpciones=null;opciones=List.of();actual=null;pendiente=null;consultaFecha=null;preguntaRecuento=null;marcacion=null;marcacionAvanzada=null;fechaMarcacion=null;filtroRest=null;paginaRest=0;dominio="";listadoEspecial=null;paginaEspecial=0;numeroPendiente=null;venceNumero=null;busquedaPendiente=null;venceBusqueda=null;flujo.limpiar();}
        private Long usuarioId;
        private String usuarioNombre;
        private String tratoNombre;
        public synchronized void trato(String nombre){tratoNombre=nombre;}
        private String nombreTrato(){return tratoNombre==null?AzoeTrato.nombre(null,usuarioNombre):tratoNombre;}
        private AzoeRecuento.Filtro filtroRest;
        private int paginaRest;
        private AzoeQueryContract.Observed observadoRest;
        private long revisionResultados;
        private AzoeResultSelection.Snapshot resultadoPagina,resultadoCompleto;
        private AzoeResultSelection.Selection seleccionResultados;
        private int paginaSeleccion;
        private void invalidarResultados(){revisionResultados++;resultadoPagina=null;resultadoCompleto=null;seleccionResultados=null;paginaSeleccion=0;}
        private boolean hayResultados(){return resultadoPagina!=null||resultadoCompleto!=null||seleccionResultados!=null;}
        private boolean seleccionVigente(Instant ahora){return seleccionResultados!=null&&seleccionResultados.snapshot().revision()==revisionResultados&&seleccionResultados.snapshot().live(ahora);}
        private void caducarResultados(Instant ahora){
            if(resultadoPagina!=null&&!resultadoPagina.live(ahora)||resultadoCompleto!=null&&!resultadoCompleto.live(ahora)||
                    seleccionResultados!=null&&!seleccionVigente(ahora)){
                invalidarResultados();referenciaBloqueada=true;
            }
        }
        private String preguntaRecuento;
        private String listadoEspecial;
        private int paginaEspecial;
        private String numeroPendiente;
        private Instant venceNumero;
        private AzoeHotfix.Busqueda busquedaPendiente;
        private Instant venceBusqueda;
        private String nombrePendiente;
        private Instant venceNombre, venceOpciones;
        private boolean referenciaBloqueada;
        private final AzoeOperaciones.Flujo flujo=new AzoeOperaciones.Flujo();
        public synchronized void identificar(Long id,String nombre){if(usuarioId!=null&&!Objects.equals(usuarioId,id)){limpiar();tratoNombre=null;}usuarioId=id;usuarioNombre=nombre;}
        private Respuesta saludo(){return bienvenida(nombreTrato());}
        public synchronized Vista vista(){return vista(Instant.now());}
        synchronized Vista vista(Instant ahora){
            caducarResultados(ahora);
            if(flujo.paso!=null&&(flujo.vence==null||!ahora.isBefore(flujo.vence))){
                flujo.limpiar();
                guardar("Operación caducada",texto("Operación no ejecutada","La operación caducó. Iníciala nuevamente; no se modificó ningún registro por esta caducidad.",List.of()));
            }
            if(nombrePendiente!=null&&!ahora.isBefore(venceNombre)){
                nombrePendiente=null;venceNombre=null;
                guardar("Búsqueda caducada",texto("Identifica el registro","La aclaración caducó. Escribe nuevamente el nombre.",List.of("Buscar cliente por nombre")));
            }
            if((busquedaPendiente!=null&&(venceBusqueda==null||!ahora.isBefore(venceBusqueda)))||
                (numeroPendiente!=null&&(venceNumero==null||!ahora.isBefore(venceNumero)))){
                busquedaPendiente=null;venceBusqueda=null;numeroPendiente=null;venceNumero=null;referenciaBloqueada=true;
                guardar("Identificador caducado",texto("Identifica el registro","La aclaración del identificador caducó. Escribe nuevamente el SPV o documento.",INICIO));
            }
            if(!opciones.isEmpty()&&venceOpciones!=null&&!ahora.isBefore(venceOpciones)){
                opciones=List.of();actual=null;pendiente=null;venceOpciones=null;referenciaBloqueada=true;
                guardar("Selección caducada",texto("Identifica el registro","La selección caducó. Repite la búsqueda.",INICIO));
            }
            // Old confirmation tokens are not actionable history. Keep only the live last preview.
            var turnos=new ArrayList<Turno>();int i=0;
            for(var turno:historial){
                var r=turno.respuesta();boolean ultima=++i==historial.size();
                if(!ultima||flujo.paso==null){
                    var opciones=r.opciones().stream().filter(o->!o.valor().matches("(?i)^confirmar [a-f0-9]{32}$")).toList();
                    if(opciones.size()!=r.opciones().size())r=new Respuesta(r.titulo(),r.mensaje(),r.datos(),opciones,r.sugerencias(),r.enlaces(),r.pedirFecha(),r.cambio());
                }
                turnos.add(new Turno(turno.pregunta(),r));
            }
            return new Vista("1.0.1",List.copyOf(turnos),saludo());
        }
        public synchronized void limpiar(){historial.clear();cancelarConsulta();referenciaBloqueada=false;tema=Tema.GENERAL;varianteSocial=0;varianteTrato=0;}
        private void guardar(String pregunta,Respuesta r){
            historial.addLast(new Turno(pregunta,r));
            while(historial.size()>30)historial.removeFirst();
        }
    }
    private static Respuesta bienvenida(String nombre){return respuesta("¡Hola"+(nombre==null||nombre.isBlank()?"":", "+nombre)+"!","¿En qué trabajamos hoy?",List.of(),INICIO,List.of(),false);}
    private static Respuesta respuesta(String t,String m,List<Dato> d,List<String> s,List<Enlace> e,boolean f){return new Respuesta(t,m,List.copyOf(d),List.of(),List.copyOf(s),List.copyOf(e),f);}
    private static Respuesta texto(String t,String m,List<String> sugerencias){return respuesta(t,m,List.of(),sugerencias,List.of(),false);}
    private static Dato dato(String k,String v){return new Dato(k,v==null||v.isBlank()?"No registrado":v);}
    private static String fecha(LocalDateTime d){return d==null?"No registrado":d.format(HORA);}
    private static String fecha(LocalDate d){return d.format(FECHA);}
    private static String seguro(String s){return s==null?"Sin información":s;}
    private static String idSpv(String n){
        Matcher m=Pattern.compile("\\bspv\\s*([0-9]{4,50})\\b").matcher(n);
        if(m.find())return m.group(1);
        if(n.matches("[0-9]{4,50}"))return n;
        m=Pattern.compile("\\brestauracion(?: con)?(?: numero)?\\s+([0-9]{4,50})\\b").matcher(n);if(m.find())return m.group(1);
        if(tiene(n,"quien|restauracion|estado")&&!AzoeRecuento.cantidad(n)&&!tiene(n,"ano|mes|dia|semana")){
            m=Pattern.compile("\\b([0-9]{4,50})$").matcher(n);
            if(m.find())return m.group(1);
        }
        return null;
    }
    private static boolean marcacion(String n){return tiene(n,"marcac\\w*|presupuesto|respuesto|venta\\w*|vend\\w*|asesor\\w*|factura\\w*|cumplimien\\w*|proye\\w*|tipo a|tipo b|110|100|ritmo|como voy|me falta|cuanto falta|pesos|cop|promedio diario|media diaria|promedio de ventas");}
    private static boolean cliente(String n){return tiene(n,"cliente\\w*|contacto|telefono|correo|identificacion");}
    private static boolean restauracion(String n){return tiene(n,"restauraci\\w*|spv|estado|llego|llegada|entreg\\w*|devuel\\w*|devoluci\\w*|taller|tienda|garantia|validacion|historial|guia\\w*|abandono|finaliz\\w*");}
    @Transactional(readOnly=true)
    public Respuesta consultar(Conversacion c,String pregunta,YearMonth periodo,LocalDate fechaElegida,LocalDate hoy){
        return consultar(c,pregunta,periodo,fechaElegida,hoy,null,false);
    }
    @Transactional(readOnly=true)
    public Respuesta consultar(Conversacion c,String pregunta,YearMonth periodo,LocalDate fechaElegida,LocalDate hoy,String spvActivo,boolean contextoBloqueado){
        if(pregunta==null||pregunta.isBlank()||pregunta.length()>1200)throw new IllegalArgumentException("Escribe una consulta de hasta 1200 caracteres.");
        synchronized(c){
            c.hoyConsulta=hoy;
            c.caducarResultados(Instant.now());
            String efectiva=pregunta.trim();
            boolean libre=c.flujo.paso==null;
            Respuesta r=null;
            AzoeContexto.Cambio explicito=null;
            AzoeAnotacion.Solicitud anotacionExplicita=null;
            boolean corregirSegundaParte=false;
            if(libre&&AzoeAdvancedRestoration.mutationOnSet(efectiva,c.hayResultados()||c.dominio.equals("recuento"))){
                c.referenciaBloqueada=true;
                r=texto("Operación no ejecutada","La selección de resultados es de solo lectura en esta versión. Para cambiar estados o anotar, indica explícitamente los SPV y utiliza la confirmación existente.",List.of("Ver selección","Consultar restauración por SPV"));
            }
            if(libre&&r==null){
                String aclaracion=AzoeIntent.fold(efectiva);
                if(c.nombrePendiente!=null){
                    String nombre=c.nombrePendiente;
                    boolean vigente=Instant.now().isBefore(c.venceNombre);
                    c.nombrePendiente=null;c.venceNombre=null;
                    if(aclaracion.matches("(?:buscar este nombre|si|si por favor)")){
                        if(vigente)efectiva="cliente "+nombre;
                        else r=texto("Identifica el registro","La aclaración caducó. Repite el nombre.",INICIO);
                    }else if(aclaracion.matches("(?:cancelar busqueda|cancelar|cancela|no|no gracias)")){
                        r=texto("Búsqueda cancelada","De acuerdo. No consulté ningún cliente.",INICIO);
                    }
                }else if(aclaracion.equals("buscar este nombre")||aclaracion.equals("cancelar busqueda")){
                    r=texto("Identifica el registro","No hay una aclaración activa. Indica nuevamente el nombre.",INICIO);
                }
                if(!c.opciones.isEmpty()&&c.venceOpciones!=null&&!Instant.now().isBefore(c.venceOpciones)){
                    c.cancelarConsulta();c.referenciaBloqueada=true;
                    if(opcion(normalizar(efectiva))!=null)
                        r=texto("Identifica el registro","La selección caducó. Repite la búsqueda.",INICIO);
                }
                efectiva=AzoeHotfix.corregirEstado(efectiva);
                var b=AzoeHotfix.buscar(efectiva);
                String tipo=AzoeHotfix.tipo(efectiva);
                if(c.busquedaPendiente!=null){
                    var pendiente=c.busquedaPendiente;
                    var vence=c.venceBusqueda;
                    c.busquedaPendiente=null;c.venceBusqueda=null;
                    if(b==null&&tipo!=null){
                        if(vence==null||!Instant.now().isBefore(vence))r=texto("Identifica el registro","La selección caducó. Escribe de nuevo el número.",INICIO);
                        else b=new AzoeHotfix.Busqueda(tipo,pendiente.numero(),pendiente.resto());
                    }
                }
                if(r==null&&b!=null){
                    // A new target invalidates any previous selection, even if the lookup fails.
                    c.cancelarConsulta();c.referenciaBloqueada=true;
                    if(b.tipo()==null){
                        c.busquedaPendiente=b;c.venceBusqueda=Instant.now().plusSeconds(300);
                        r=new Respuesta("¿Qué identificador es?","Selecciona qué representa el número. Conservaré la instrucción pendiente durante cinco minutos.",List.of(),List.of(new Opcion(1,"SPV","SPV"),new Opcion(2,"Documento","Documento"),new Opcion(3,"Fecha","Fecha"),new Opcion(4,"Otro","Otro")),List.of("SPV","Documento","Fecha","Otro"),List.of(),false);
                    }else if("spv".equals(b.tipo())){
                        if(!AzoeHotfix.spv(b.numero()))r=texto("Identifica el registro","Indica el SPV completo o sus últimas cuatro cifras.",INICIO);
                        else if(b.resto().isBlank())efectiva="SPV "+b.numero();
                        else{
                            String resto=AzoeHotfix.corregirEstado(b.resto());
                            explicito=AzoeContexto.cambio(resto);
                            var anot=AzoeAnotacion.interpretar(resto);
                            if(AzoeAnotacion.intento(resto)){
                                if(anot==null||anot.spv()!=null)r=texto("Operación no ejecutada","Indica una sola anotación para el SPV consultado.",INICIO);
                                else anotacionExplicita=new AzoeAnotacion.Solicitud(b.numero(),anot.texto());
                            }else if(explicito!=null)efectiva="cambiar estado SPV "+b.numero()+(explicito.destino()==null?"":" a "+explicito.destino());
                            else if(AzoeContexto.lectura(resto))efectiva="SPV "+b.numero()+" "+resto;
                            else {efectiva="SPV "+b.numero();corregirSegundaParte=true;}
                        }
                    }else if("documento".equals(b.tipo())){
                        if(!b.numero().matches("[0-9]{4,20}"))r=texto("Identifica el registro","Indica un documento de cliente completo.",INICIO);
                        else if(b.resto().isBlank())efectiva="documento "+b.numero();
                        else if(sistema==null)r=texto("Identifica el registro","Indica primero el documento y después la consulta o el SPV exacto.",INICIO);
                        else {
                            var encontrado=sistema.documento(b.numero());
                            if(encontrado.isEmpty())r=texto("Cliente no encontrado","No encontré un cliente activo con ese documento.",INICIO);
                            else {
                                boolean lectura=AzoeHotfix.lecturaCliente(b.resto());
                                r=seleccionar(c,List.of(seleccionCliente(encontrado.get())),lectura?normalizar(b.resto()):"cliente");
                                if(!lectura)r=r.conMensaje(r.mensaje()+" No ejecuté la segunda parte. Si quieres cambiar una restauración, indica el SPV exacto; si es una consulta, reformúlala.");
                            }
                        }
                    }else if("fecha".equals(b.tipo())){
                        String resto=normalizar(b.resto());
                        if(!b.resto().isBlank()&&!AzoeHotfix.posibleEscritura(b.resto())&&marcacion(resto)&&!restauracion(resto)){
                            c.consultaFecha=b.resto();
                            r=respuesta("Selecciona una fecha","Necesito el día, mes y año para continuar tu consulta de marcaciones.",List.of(),List.of(),List.of(),true);
                        }else if(!b.resto().isBlank()&&!AzoeHotfix.posibleEscritura(b.resto())&&AzoeRecuento.cantidad(resto)&&AzoeRecuento.tema(resto)&&!marcacion(resto)){
                            c.preguntaRecuento=b.resto();
                            r=respuesta("Selecciona una fecha","Necesito el día, mes y año para continuar tu consulta de restauraciones.",List.of(),List.of(),List.of(),true);
                        }else r=texto("Aclaremos la fecha","Indica la fecha completa (día/mes/año) y qué módulo deseas consultar. No interpretaré el número como una fecha sin esos datos.",INICIO);
                    }
                    else r=texto("Aclaremos la consulta","Especifica qué representa el número y qué deseas consultar.",INICIO);
                }
            }
            if(libre&&r==null&&(anotacionExplicita!=null||AzoeAnotacion.intento(efectiva))){
                var anot=anotacionExplicita!=null?anotacionExplicita:AzoeAnotacion.interpretar(efectiva);
                if(anot==null)r=texto("Operación no ejecutada","Usa «anota SPV 1234: texto» o «anota texto» con una restauración activa.",INICIO);
                else if(anot.spv()==null&&(contextoBloqueado||c.referenciaBloqueada||!AzoeContexto.valido(spvActivo)||!c.opciones.isEmpty()||c.consultaFecha!=null||c.preguntaRecuento!=null))
                    r=texto("Operación no ejecutada","Indica el SPV exacto antes de preparar la anotación.",INICIO);
                else if(operaciones!=null){
                    if(anot.spv()!=null)c.referenciaBloqueada=true;
                    String codigo=anot.spv()==null?spvActivo:anot.spv();
                    c.cancelarConsulta();
                    r=operaciones.anotar(c.flujo,new AzoeAnotacion.Solicitud(codigo,anot.texto()),c.usuarioId);
                }else r=texto("Operación no ejecutada","La anotación no está disponible.",INICIO);
            }
            var cambio=libre&&r==null&&explicito==null?AzoeContexto.cambio(efectiva):null;
            if(r==null&&cambio!=null){
                if(contextoBloqueado||c.referenciaBloqueada||!AzoeContexto.valido(spvActivo)||!c.opciones.isEmpty()||c.consultaFecha!=null||c.preguntaRecuento!=null)
                    r=texto("Operación no ejecutada","Indica el SPV exacto antes de preparar el cambio. No utilizaré un registro anterior sin confirmar.",List.of("Consultar restauración por SPV"));
                else efectiva=AzoeContexto.expandir(cambio,spvActivo);
            }else if(r==null&&explicito==null&&libre&&c.opciones.isEmpty()&&c.consultaFecha==null&&c.preguntaRecuento==null&&!(c.actual!=null&&c.actual.clase().equals("cliente"))&&AzoeContexto.lectura(efectiva)){
                if(contextoBloqueado||c.referenciaBloqueada)r=texto("Identifica el registro","La última búsqueda no quedó resuelta. Indica el SPV que deseas consultar.",List.of("Consultar restauración por SPV"));
                else if(AzoeContexto.valido(spvActivo))efectiva=AzoeComprension.reformular(efectiva,"restauracion")+" SPV "+spvActivo;
            }
            boolean respuestaPrevia=r!=null;
            if(r==null)r=operaciones==null?null:operaciones.procesar(c.flujo,efectiva,c.usuarioId,hoy,fechaElegida,explicito!=null?explicito:cambio);
            if(r==null&&libre&&AzoeHotfix.posibleEscritura(efectiva))
                r=texto("Aclaremos la instrucción","No entendí el cambio solicitado. Escribe de nuevo la instrucción; no modifiqué ningún registro.",List.of("Cambiar su estado a tienda","Consultar restauración por SPV"));
            if(r==null)r=resolver(c,efectiva,periodo,fechaElegida,hoy);
            else if(!respuestaPrevia&&!"Aclaremos la instrucción".equals(r.titulo())) {c.invalidarResultados();c.observadoRest=null;c.opciones=List.of();c.actual=null;c.pendiente=null;c.consultaFecha=null;c.filtroRest=null;c.preguntaRecuento=null;c.listadoEspecial=null;c.numeroPendiente=null;c.venceNumero=null;c.dominio="";c.tema="venta".equals(c.flujo.tipo)||r.titulo().contains("Marcaciones")?Tema.MARCACIONES:"restauracion".equals(c.flujo.tipo)||r.titulo().contains("Estado")?Tema.RESTAURACIONES:c.tema;}

            if(corregirSegundaParte&&r.titulo().startsWith("Restauración "))
                r=r.conMensaje(r.mensaje()+" No entendí la segunda parte. Conserva este SPV y vuelve a escribir el cambio o la consulta. No ejecuté ninguna modificación.");
            if("Operación · confirmar".equals(r.titulo())&&r.datos().stream().anyMatch(d->"SPV".equals(d.etiqueta())&&AzoeContexto.valido(d.valor())))
                c.referenciaBloqueada=false;
            r=personalizar(c,r,pregunta);
            c.guardar(pregunta.trim().replaceAll("(?i)^confirmar [a-f0-9]{32}$","Confirmar operación").replaceAll("(?<![0-9])([0-9]{5,50})(?![0-9])","[identificador]"),r);return r;
        }
    }
    private Respuesta personalizar(Conversacion c,Respuesta r,String pregunta){
        String nombre=c.nombreTrato();
        if(nombre==null||nombre.isBlank())return r;
        Social social=AzoePersonalidad.detectar(pregunta);
        if(social==Social.SALUDO||social==Social.IDENTIDAD||social==Social.IA)return r;
        boolean conversacional=social==Social.AGRADECIMIENTO||social==Social.DESPEDIDA||social==Social.AFIRMACION||social==Social.CANCELACION;
        boolean hito=r.cambio()!=null||r.titulo().equals("Operación · confirmar");
        boolean consulta=r.titulo().startsWith("Restauración ")||r.enlaces().stream().anyMatch(e->"/marcaciones".equals(e.ruta()));
        if(!conversacional&&!hito&&!consulta)return r;
        if(r.titulo().equals("Operación no ejecutada")||r.titulo().equals("SPV no encontrado")||r.titulo().equals("No pude identificar la consulta")||r.pedirFecha()||(!hito&&!r.opciones().isEmpty()))return r;
        if(!conversacional&&!hito&&Math.floorMod(c.varianteTrato++,3)!=0)return r;
        if(conversacional||hito)c.varianteTrato++;
        String prefijo=hito?(r.cambio()!=null?"Listo, ":"De acuerdo, ")+nombre+". ":conversacional?nombre+", ":""+nombre+", te cuento: ";
        String mensaje=r.mensaje();
        if(conversacional&&!mensaje.isBlank())mensaje=Character.toLowerCase(mensaje.charAt(0))+mensaje.substring(1);
        return r.conMensaje(prefijo+mensaje);
    }
    private Respuesta resolver(Conversacion c,String pregunta,YearMonth periodo,LocalDate elegida,LocalDate hoy){
        String n=normalizar(pregunta);
        Social social=AzoePersonalidad.detectar(pregunta);
        if(social!=null)return responderSocial(c,social);
        // Una cortesía seguida de una consulta no debe consumir la pregunta.
        pregunta=pregunta.replaceFirst("(?iu)^\\s*[¡¿]?(?:(?:muchas |mil )?gracias(?: azoe)?|perfecto|genial|listo)[!,.\\s]+","").trim();
        n=normalizar(pregunta);
        String sinReformular=pregunta;
        pregunta=AzoeComprension.reformular(pregunta,c.dominio);n=normalizar(pregunta);
        // The advanced read grammar must run before name and SPV heuristics. A result
        // selection is never an individual restoration or an implicit write target.
        var seleccion=AzoeAdvancedRestoration.selection(sinReformular,c.hayResultados());
        if(seleccion!=null)return responderConjunto(c,seleccion,Instant.now());
        boolean previoRest=c.filtroRest!=null&&c.dominio.equals("recuento");
        if(AzoeAdvancedRestoration.candidate(pregunta,previoRest))return responderAvanzada(c,pregunta,hoy);
        var previaComercial="marcacion-avanzada".equals(c.dominio)?c.marcacionAvanzada:null;
        if(n.matches("^(?:(?:dame|muestra(?:me)?) )?ejemplos de (?:consultas? de )?marcaciones$"))return texto("Ejemplos de consultas comerciales","Combina periodos comerciales, rangos exactos, tipos A/B, ventas y presupuestos. Prueba estas frases; después pregunta «Y solo tipo B» o «Y por semana».",EJEMPLOS_COMERCIALES);
        if(AzoeAdvancedMarking.candidate(sinReformular,previaComercial))return responderMarcacionAvanzada(c,sinReformular,hoy,previaComercial);
        if(previaComercial!=null&&AzoeComprension.esContexto(n))return texto("Nuestro contexto","Conservo el periodo, la métrica, el tipo y el desglose de la última consulta comercial.",List.of("Y ventas","Y marcaciones"));
        c.marcacionAvanzada=null;if("marcacion-avanzada".equals(c.dominio))c.dominio="";
        // The next business turn invalidates the old capture. Pagination is a new
        // read and captures its own revision. Social turns have already returned.
        c.invalidarResultados();
        if(!n.matches("^(ver lista|ver la lista|mostrar lista|mostrar la lista|muestrame la lista|siguiente pagina|pagina siguiente|anterior pagina|pagina anterior|si|si por favor|muestramelas|muestramelos|muestrame|verlas)$"))c.observadoRest=null;
        // Workspace is local to the current browser. Never infer its live state from business context.
        if(tiene(n,"ventana|ventanas|workspace|dock")&&!tiene(n,"ventana de tiempo"))
            return texto("Aurora Workspace","Las ventanas pertenecen a tu espacio de trabajo local. Consulta su capacidad y estado desde el chat de la página; no puedo deducirlos de los registros de negocio.",List.of("¿Cuántas ventanas puedo tener abiertas?","¿Qué ventanas tengo?"));
        if(tiene(n,"elimina|eliminar|borra|borrar|modifica|modificar|registra|registrar|guarda|guardar|actualiza|actualizar|cambia el estado"))
            return texto("Solo consultas","Para operaciones compatibles usa «cambiar estado SPV 1234» o «hoy vendí 15 marcaciones». Otras acciones se hacen desde formularios.",INICIO);
        if(n.equals("ayuda")||n.equals("que puedes hacer")||AzoeComprension.esCapacidad(n))return texto("Así puedo ayudarte","Consulto datos de Asuras y relaciono preguntas sucesivas mediante reglas. Puedo conservar una fecha, un objetivo, una restauración o una selección de resultados. También consulto rangos, comparo periodos y desgloso restauraciones. También administro ventanas si Workspace está activo. No soy IA. Preparo operaciones con confirmación y validaciones del servidor.",INICIO);
        if(AzoeComprension.esContexto(n))return texto("Nuestro contexto", "Estamos en el tema de "+c.tema.name().toLowerCase(Locale.ROOT)+". "+(c.actual!=null?"Hay un registro seleccionado.":c.filtroRest!=null&&c.dominio.equals("recuento")?"Conservo los filtros del recuento.":c.marcacion!=null&&c.dominio.equals("marcacion")?"Conservo el alcance de la consulta de marcaciones.":"Puedes iniciar otra consulta."),INICIO);
        if(n.matches("^(?:que significa|que es|explica(?:me)?) (?:el )?(?:110 ?%|110|meta adicional)$"))return texto("Meta del 110%","El 110% corresponde al presupuesto base más un 10% adicional. El faltante se calcula contra ese objetivo, no sumando dos metas independientes.",List.of("¿Y para el 110%?","¿Cuánto me falta esta semana?"));
        if(n.matches("^(?:cuanto cuesta|cuanto vale|cual es (?:el )?precio de|precio de|tarifas? de) (?:la |las )?(?:marcacion(?:es)?|servicios?)(?: tipo [ab])?$"))return respuesta("Tarifas vigentes","Estas son las tarifas de los dos tipos de marcación.",List.of(dato("Tipo A",F.cop(MarcacionCalculos.TARIFA_A)),dato("Tipo B",F.cop(MarcacionCalculos.TARIFA_B))),List.of("¿A cuántas marcaciones equivalen $ 450.000?"),List.of(),false);
        if(c.filtroRest!=null&&c.dominio.equals("recuento")&&n.matches("^(ver lista|ver la lista|mostrar lista|mostrar la lista|muestrame la lista|siguiente pagina|pagina siguiente|anterior pagina|pagina anterior)$")){
            int pagina=tiene(n,"siguiente pagina|pagina siguiente")?c.paginaRest+1:tiene(n,"anterior pagina|pagina anterior")?Math.max(0,c.paginaRest-1):0;
            return recuento(c,c.filtroRest,pagina,true);
        }
        if(c.filtroRest!=null&&c.dominio.equals("recuento")&&n.matches("^(si|si por favor|muestramelas|muestramelos|muestrame|verlas)$"))
            return recuento(c,c.filtroRest,0,true);
        if(n.equals("consultar restauracion por spv")){c.actual=null;c.opciones=List.of();c.pendiente=null;c.dominio="buscar-restauracion";c.tema=Tema.RESTAURACIONES;c.consultaFecha=null;c.preguntaRecuento=null;return texto("Restauraciones","Escribe el SPV completo, sus últimas cuatro cifras o el nombre del cliente.",List.of());}
        if(n.equals("buscar cliente por nombre")){c.actual=null;c.opciones=List.of();c.pendiente=null;c.dominio="buscar-cliente";c.tema=Tema.CLIENTES;c.consultaFecha=null;c.preguntaRecuento=null;return texto("Clientes","Escribe el nombre completo o una parte del nombre del cliente.",List.of());}
        // A follow-up count refers to an established client, not a name such as "tiene".
        // Reuse the existing selected-client read, never a global count or an ambiguous record.
        if(AzoeIntent.clientCountFollowup(pregunta)){
            if(!c.opciones.isEmpty()){
                String pendiente=c.opciones.stream().allMatch(s->s.clase().equals("cliente"))?"cuantas restauraciones tiene":c.pendiente;
                return opciones(c,"Selecciona una opción válida","Elige el registro antes de continuar con la consulta.",c.opciones,pendiente);
            }
            if(c.actual!=null&&c.actual.clase().equals("cliente")&&c.dominio.equals("cliente"))
                return responderSeleccion(c,c.actual,"cuantas restauraciones tiene");
            c.cancelarConsulta();c.tema=Tema.CLIENTES;
            return texto("Identifica el registro","¿De qué cliente quieres consultar las restauraciones? Escribe su nombre o documento.",List.of("Buscar cliente por nombre"));
        }
        // P2: bounded explicit reads precede legacy broad matching. Never reuse
        // the previous record when an explicit customer search is empty or unclear.
        String consultaIncompleta=AzoeIntent.incomplete(pregunta);
        if(consultaIncompleta!=null){
            c.cancelarConsulta();c.referenciaBloqueada=true;
            if(consultaIncompleta.startsWith("¿De qué cliente?")){c.dominio="buscar-cliente";c.tema=Tema.CLIENTES;}
            return texto("Aclaremos la consulta",consultaIncompleta,List.of("Buscar cliente por nombre","Consultar restauración por SPV"));
        }
        var lectura=AzoeIntent.classify(pregunta,c.dominio.equals("buscar-cliente"));
        if(lectura!=null){
            switch(lectura.kind()){
                case CLIENT_NAME, CLIENT_RESTORATIONS, CLIENT_COUNT -> {
                    c.cancelarConsulta();c.referenciaBloqueada=true;c.tema=Tema.CLIENTES;
                    var matches=clientes.listar().stream()
                        .filter(x->x.getId()!=null&&AzoeIntent.matchesName(lectura.value(),x.getNombreCliente()))
                        .map(AzoeService::seleccionCliente).toList();
                    if(matches.isEmpty())return texto("Cliente no encontrado","No encontré un cliente activo con ese nombre. Prueba con otra parte del nombre o con su documento.",List.of("Buscar cliente por nombre"));
                    String consulta=switch(lectura.kind()){
                        case CLIENT_COUNT -> "cuantas restauraciones tiene";
                        case CLIENT_RESTORATIONS -> "restauraciones";
                        default -> "cliente";
                    };
                    return seleccionar(c,matches,consulta);
                }
                case CLARIFY_NAME -> {
                    c.cancelarConsulta();c.referenciaBloqueada=true;c.tema=Tema.CLIENTES;
                    return texto("Identifica el registro","¿Te refieres al nombre de un cliente? Escribe el nombre o una parte de al menos tres letras, sin otros filtros.",List.of("Buscar cliente por nombre"));
                }
                case INVALID_IDENTIFIER -> {
                    c.cancelarConsulta();c.referenciaBloqueada=true;
                    return texto("Identifica el registro","Revisa el identificador: SPV completo o cuatro últimas cifras; documento completo. Una fecha no es un identificador de registro.",INICIO);
                }
                case SPV -> n="spv "+lectura.value();
                case DOCUMENT -> n="documento "+lectura.value();
            }
        }
        // Distinguir documentos de SPV; nunca convertir todos los números largos en SPV.
        if(sistema!=null){
            if(n.matches("^(?:total|cantidad|numero|cuantos) (?:de )?usuarios(?: (?:del|en el) sistema)?$")){
                c.cancelarConsulta();c.tema=Tema.SISTEMA;
                return respuesta("Usuarios del sistema","Total de cuentas registradas (incluidas las inactivas).",List.of(dato("Total",F.entero(sistema.totalUsuarios()))),List.of("Mi configuración","Configuración global"),List.of(),false);
            }
            if(n.matches("^(?:mi configuracion|mis preferencias|configuracion personal|mi tema|mi cristal sense|mi workspace|configuracion global|configuracion del sistema|parametros del sistema)$")){
                c.cancelarConsulta();c.tema=Tema.SISTEMA;
                boolean global=tiene(n,"global|del sistema");
                if(global&&!sistema.admin())return texto("Configuración restringida","Los parámetros globales están reservados a administradores.",List.of("Mi configuración"));
                var valores=global?sistema.globales():sistema.personales(c.usuarioId);
                return respuesta(global?"Configuración global":"Mis preferencias", "Solo parámetros autorizados; no muestro secretos ni credenciales.",valores.entrySet().stream().map(e->dato(e.getKey(),e.getValue())).toList(),List.of(),List.of(),false);
            }
            if(c.listadoEspecial!=null&&n.matches("^(?:pagina siguiente|siguiente pagina|pagina anterior|anterior pagina)$")){
                return listadoEspecial(c,c.listadoEspecial,Math.max(0,c.paginaEspecial+(n.contains("siguiente")?1:-1)));
            }
            if(n.matches("^(?:(?:lista|listar|listado|muestrame|mostrar)(?: de)? (?:los )?clientes|clientes)$"))return listadoEspecial(c,"clientes",0);
            if(tiene(n,"clientes")&&tiene(n,"incomplet\\w*|faltan datos"))return listadoEspecial(c,"incompletos",0);
            if(tiene(n,"restauraci\\w*")&&tiene(n,"con observacion\\w*|que tienen observacion\\w*|con comentario inicial"))return listadoEspecial(c,"observaciones",0);
            if(tiene(n,"restauraci\\w*|estauraci\\w*")&&tiene(n,"mas reciente|ultima registrada|ultima creada|ultimo registro")){
                c.cancelarConsulta();c.tema=Tema.RESTAURACIONES;
                var page=restauraciones.consultarAzoe(new AzoeRecuento.Filtro(null,null,null,null,null,null),0);
                if(page.filas().isEmpty())return texto("Restauraciones","No hay restauraciones registradas.",INICIO);
                var f=page.filas().get(0);
                return responderSeleccion(c,new Seleccion("restauracion",f.id(),f.cliente(),f.spv()),"fecha de creacion");
            }
            if(c.numeroPendiente!=null){
                String num=c.numeroPendiente;Instant vence=c.venceNumero;c.numeroPendiente=null;c.venceNumero=null;
                if((vence==null||!Instant.now().isBefore(vence))&&n.matches("^(?:si|spv|restauracion|si es un spv|documento|cedula|identificacion|cliente)$")){
                    c.referenciaBloqueada=true;
                    return texto("Identifica el registro","La aclaración del identificador caducó. Escribe nuevamente el número.",INICIO);
                }
                if(n.matches("^(?:si|spv|restauracion|si es un spv)$"))n="spv "+num;
                else if(n.matches("^(?:documento|cedula|identificacion|cliente)$"))n="documento "+num;
            }
            if(n.matches("[0-9]{4}")&&c.opciones.isEmpty()&&!c.dominio.equals("buscar-restauracion")){
                c.cancelarConsulta();c.referenciaBloqueada=true;c.numeroPendiente=n;c.venceNumero=Instant.now().plusSeconds(300);
                return texto("¿Qué identificador es?","¿Es un SPV de cuatro cifras o un documento de cliente?",List.of("SPV","Documento"));
            }
            Matcher doc=Pattern.compile("^(?:(?:busca|buscar|consulta|documento|cedula|identificacion|cliente)(?: por)?\\s+)?([0-9]{4,20})$").matcher(n);
            if(doc.matches()){
                String num=doc.group(1),pref=sistema.prefijo();
                boolean explicit=n.matches("^(?:documento|cedula|identificacion|cliente).*");
                boolean completo=pref!=null&&num.startsWith(pref+"00000")&&num.length()>pref.length()+5;
                if(explicit||num.length()>4&&!completo){
                    c.cancelarConsulta();c.referenciaBloqueada=true;c.tema=Tema.CLIENTES;
                    var found=sistema.documento(num);
                    if(found.isPresent())return seleccionar(c,List.of(seleccionCliente(found.get())),"cliente");
                    return texto("Cliente no encontrado","No hay un cliente activo con ese documento. Si es un SPV completo, escribe SPV seguido del número.",INICIO);
                }
                if(completo)n="spv "+num;
                else if(num.length()==4&&!n.equals(num)){c.cancelarConsulta();c.referenciaBloqueada=true;c.numeroPendiente=num;c.venceNumero=Instant.now().plusSeconds(300);return texto("¿Qué identificador es?","¿Es un SPV de cuatro cifras o un documento de cliente?",List.of("SPV","Documento"));}
            }
            if(n.matches("^(?:las )?restauraciones (?:en |con estado )?(?:tienda|garantia|borrador|entregadas?|entregados?|finalizadas?|abandonadas?|devueltas?|taller)$")){n="lista de "+n;pregunta=n;}
            Matcher parcial=Pattern.compile("\\brestauracion(?:es)? (?:del|de la|de) (?:(?:senor|senora|cliente) )?([a-z]+(?: [a-z]+){0,4}?)(?= (?:ya|esta|llego|tiene|fue|se encuentra|cuando|en que)\\b|$)").matcher(n);
            if(parcial.find()){
                String nombre=parcial.group(1);
                var matches=clientes.listar().stream().filter(x->nombreParcial(nombre,x.getNombreCliente())).map(AzoeService::seleccionCliente).toList();
                if(!matches.isEmpty())return seleccionar(c,matches,n);
            }
            c.listadoEspecial=null;
        }
        String spv=idSpv(n);
        if(!c.opciones.isEmpty()){
            Integer numero=opcion(n);
            Seleccion elegidaOpcion=null;
            if(numero!=null&&numero>0&&numero<=c.opciones.size())elegidaOpcion=c.opciones.get(numero-1);
            if(spv!=null&&n.matches("(?:spv )?[0-9]{4,50}")){var coincidencias=c.opciones.stream().filter(s->s.spv()!=null&&(spv.length()==4?s.spv().endsWith(spv):spv.equals(s.spv()))).toList();if(coincidencias.size()==1)elegidaOpcion=coincidencias.get(0);else if(coincidencias.size()>1)return opciones(c,"Coincidencias del SPV","Esos cuatro dígitos coinciden con varias restauraciones. Selecciona una opción.",coincidencias,c.pendiente);}
            if(elegidaOpcion==null&&numero!=null)return opciones(c,"Selecciona una opción válida","Responde con el número de una de las opciones.",c.opciones,c.pendiente);
            if(elegidaOpcion!=null){
                String pendiente=c.pendiente;
                if(c.referenciaBloqueada&&elegidaOpcion.clase().equals("cliente")){
                    Long id=elegidaOpcion.id();
                    if(clientes.listar().stream().noneMatch(x->Objects.equals(x.getId(),id))){
                        c.cancelarConsulta();
                        return texto("Identifica el registro","El cliente ya no está disponible. Repite la búsqueda.",List.of("Buscar cliente por nombre"));
                    }
                }
                c.actual=elegidaOpcion;c.opciones=List.of();c.pendiente=null;c.dominio=elegidaOpcion.clase();
                return responderSeleccion(c,elegidaOpcion,pendiente==null?n:pendiente);
            }
        }
        if(!c.opciones.isEmpty()){c.opciones=List.of();c.pendiente=null;c.actual=null;}
        if(c.consultaFecha!=null&&!marcacion(n)&&!restauracion(n)&&!cliente(n)){
            var fechaConsulta=tiempo(pregunta,hoy,elegida);
            if(fechaConsulta.fecha()!=null){
                pregunta=c.consultaFecha;n=normalizar(pregunta);elegida=fechaConsulta.fecha();c.consultaFecha=null;
            }else if(fechaConsulta.error()!=null)return respuesta("Selecciona una fecha",fechaConsulta.error(),List.of(),List.of(),List.of(),true);
        }
        if(marcacion(n)&&spv==null&&!cliente(n)&&!tiene(n,"restauraci\\w*|spv|estado|llego|llegada|entreg\\w*|devoluci\\w*|garantia|historial|guia\\w*|abandono|finaliz\\w*"))return responderMarcacion(c,pregunta,periodo,elegida,hoy);
        if(spv!=null){
            c.referenciaBloqueada=true;
            if(!AzoeHotfix.spv(spv)){c.cancelarConsulta();return texto("Identifica el registro","Indica el SPV completo o sus últimas cuatro cifras.",INICIO);}
            c.tema=Tema.RESTAURACIONES;c.consultaFecha=null;c.preguntaRecuento=null;
            var encontrados=(spv.length()==4?restauraciones.buscarPorSufijoSpv(spv).stream():restauraciones.buscarPorSpv(spv).stream()).map(AzoeService::seleccionRest).toList();
            if(encontrados.isEmpty()){c.actual=null;c.opciones=List.of();c.pendiente=null;return texto("SPV no encontrado","No encontré una restauración con ese SPV o terminación.",List.of("Consultar restauración por SPV"));}
            return seleccionar(c,encontrados,n);
        }
        if(c.preguntaRecuento!=null&&(elegida!=null||tiempo(pregunta,hoy,null).fecha()!=null)&&!restauracion(n)&&!marcacion(n)){
            var t=tiempo(pregunta,hoy,elegida);
            if(t.fecha()!=null){pregunta=c.preguntaRecuento;n=normalizar(pregunta);elegida=t.fecha();}
        }
        boolean seguimientoRest=c.filtroRest!=null&&c.dominio.equals("recuento")&&(AzoeRecuento.seguimiento(n)||AzoeRecuento.cantidad(n)&&!AzoeRecuento.tema(n))&&!marcacion(n)&&tiene(n,"hoy|ayer|anteayer|semana|mes|ano|dia|tienda|garantia|borrador|entregado|entregadas|finalizado|finalizadas|abandono|abandonadas|taller|devueltas|mis|mias|mios|todos|total|global");
        boolean recuentoNuevo=AzoeRecuento.cantidad(n)&&AzoeRecuento.tema(n)&&!marcacion(n)&&!tiene(n,"cuantos dias|cuantas horas|cuanto tiempo");
        boolean contextoCliente=c.actual!=null&&c.actual.clase().equals("cliente")&&c.dominio.equals("cliente")&&(tiene(n,"tiene|de este cliente|del cliente|sus")||n.equals("muestrame las restauraciones")||n.equals("lista de restauraciones"));
        if((seguimientoRest||recuentoNuevo)&&!contextoCliente){
            c.tema=Tema.RESTAURACIONES;c.consultaFecha=null;c.referenciaBloqueada=true;
            // Para un cliente explícito se utiliza su ID real, nunca se convierte un nombre en un recuento global.
            final String consulta=n;
            var coincidencias=clientes.listar().stream().filter(x->nombreEn(consulta,x.getNombreCliente())).toList();
            if(coincidencias.size()>1)return seleccionar(c,coincidencias.stream().map(AzoeService::seleccionCliente).toList(),n);
            Long clienteId=coincidencias.size()==1?coincidencias.get(0).getId():null;
            if(clienteId==null&&tiene(n,"del cliente|de la cliente|cliente llamado|cliente llamada|tiene"))
                return texto("Identifica el cliente","Escribe el nombre completo del cliente para aplicar ese filtro.",INICIO);
            if(clienteId==null&&n.matches(".*\\bde [a-z]+ [a-z]+$")&&!tiene(n,"de restauraciones|de este mes|de esta semana|de este ano|de la semana|de la tienda|de este dia|de todos|de estado|de todo el historico"))
                return texto("Identifica el alcance","No pude identificar ese nombre o filtro. Escribe el nombre completo del cliente o una fecha.",INICIO);
            var consultaRest=AzoeRecuento.interpretar(seguimientoRest&&!AzoeRecuento.seguimiento(n)?"y "+pregunta:pregunta,hoy,elegida,c.usuarioId,restauraciones.estadosAzoe(),seguimientoRest?c.filtroRest:null,clienteId);
            if(consultaRest.error()!=null){
                c.preguntaRecuento=consultaRest.pedirFecha()?pregunta:null;
                return respuesta("Aclaremos la consulta",consultaRest.error(),List.of(),List.of(),List.of(),consultaRest.pedirFecha());
            }
            c.preguntaRecuento=null;c.consultaFecha=null;
            c.observadoRest=null;
            return recuento(c,consultaRest.filtro(),0,AzoeRecuento.lista(n));
        }
        String nombrePosible=AzoeIntent.possibleName(pregunta);
        if(nombrePosible!=null&&c.consultaFecha==null&&c.preguntaRecuento==null){
            c.cancelarConsulta();c.referenciaBloqueada=true;c.tema=Tema.CLIENTES;
            c.nombrePendiente=nombrePosible;c.venceNombre=Instant.now().plusSeconds(300);
            return new Respuesta("¿Es un nombre de cliente?","¿Quieres buscar clientes que coincidan con «"+nombrePosible+"»?",List.of(),List.of(new Opcion(1,"Buscar por nombre","Buscar este nombre"),new Opcion(2,"Cancelar","Cancelar búsqueda")),List.of(),List.of(),false);
        }
        // Los datos se consultan de nuevo en cada turno; nunca se reutiliza un resultado antiguo como estado actual.
        final String consultaNombre=n;
        var cl=clientes.listar();
        var porNombre=cl.stream().filter(x->nombreEn(consultaNombre,x.getNombreCliente())||mismoNombre(consultaNombre,x.getNombreCliente())).toList();
        var rest=porNombre.isEmpty()?restauraciones.listar():porNombre.stream().flatMap(x->restauraciones.listarPorCliente(x.getId()).stream()).distinct().toList();
        var restNombre=rest.stream().filter(x->nombreEn(consultaNombre,x.getNombreCliente())||mismoNombre(consultaNombre,x.getNombreCliente())).toList();
        if(porNombre.isEmpty()&&restNombre.isEmpty()){
            String nombre=n.replaceFirst("^.*\\b(?:del cliente|de la cliente|de|cliente) ","").trim();
            if(nombre.matches("[a-z]+(?: [a-z]+){1,5}")&&!restauracion(nombre)&&!marcacion(nombre)&&!cliente(nombre)){
                porNombre=cl.stream().filter(x->nombreParcial(nombre,x.getNombreCliente())).toList();
                restNombre=rest.stream().filter(x->nombreParcial(nombre,x.getNombreCliente())).toList();
            }
        }
        if((restauracion(n)||c.dominio.equals("buscar-restauracion"))&&!restNombre.isEmpty()){
            if(tiene(n,"cuantas|cuantos|cantidad|total")&&!tiene(n,"dias|tiempo|horas")){
                if(porNombre.size()==1){c.actual=seleccionCliente(porNombre.get(0));c.dominio="cliente";c.tema=Tema.RESTAURACIONES;}
                return texto("Restauraciones encontradas","Hay "+restNombre.size()+(restNombre.size()==1?" restauración que coincide con el nombre consultado.":" restauraciones que coinciden con el nombre consultado."),List.of("Muéstrame las restauraciones"));
            }
            return seleccionar(c,restNombre.stream().map(AzoeService::seleccionRest).toList(),n);
        }
        if(!porNombre.isEmpty())return seleccionar(c,porNombre.stream().map(AzoeService::seleccionCliente).toList(),n);
        if(!restNombre.isEmpty())return seleccionar(c,restNombre.stream().map(AzoeService::seleccionRest).toList(),n);
        if(c.actual!=null&&!c.dominio.equals("marcacion")&&(restauracion(n)||cliente(n)||tiene(n,"cuando|quien|cuantas|cuantos|cual|ultima|ultimo|mas informacion|detalle|alerta|alertas|observacion\\w*"))&&!marcacion(n)){
            if(tiene(n,"de|del")&&n.matches(".*\\b(?:de|del) [a-z]+ [a-z]+.*")&&!tiene(n,"de estado|de tienda|de entrega|de la restauracion|del cliente|de este cliente|de esta restauracion|de restauracion|de contacto|de devolucion|de creacion|de garantia"))
                {c.actual=null;c.opciones=List.of();c.pendiente=null;return texto("Identifica el registro","No pude asociar ese nombre con un registro. Escribe el nombre completo o el SPV.",INICIO);}
            return responderSeleccion(c,c.actual,n);
        }
        if(c.dominio.equals("marcacion")&&(n.matches("^(?:y|entonces|ahora|solo|tambien)\\b.*")||tiene(n,"hoy|ayer|semana|mes|dia|diarias")||elegida!=null))return responderMarcacion(c,pregunta,periodo,elegida,hoy);
        if(restauracion(n)||cliente(n)){c.tema=restauracion(n)?Tema.RESTAURACIONES:Tema.CLIENTES;return texto("Identifica el registro","Dime el SPV completo o el nombre y apellido del cliente para consultar información.",List.of("Consultar restauración por SPV","Buscar cliente por nombre"));}
        if(marcacion(n))return responderMarcacion(c,pregunta,periodo,elegida,hoy);
        return texto("No pude identificar la consulta","Escribe una pregunta sobre marcaciones, un SPV completo o el nombre de un cliente. No inventaré datos.",INICIO);
    }
    private Respuesta responderSocial(Conversacion c,Social social){
        if(social==Social.IDENTIDAD&&c.tema==Tema.GENERAL)c.tema=Tema.SISTEMA;
        var frase=AzoePersonalidad.responder(c.tema,social,c.varianteSocial++,social==Social.IDENTIDAD?c.usuarioNombre:c.nombreTrato());
        if(social==Social.CANCELACION||social==Social.DESPEDIDA){
            c.cancelarConsulta();
            return texto(frase.titulo(),frase.mensaje(),INICIO);
        }
        // Los agradecimientos y saludos no consultan datos ni invalidan la selección pendiente.
        var opts=new ArrayList<Opcion>();
        for(int i=0;i<c.opciones.size();i++)opts.add(new Opcion(i+1,c.opciones.get(i).etiqueta(),String.valueOf(i+1),c.opciones.get(i).clase()));
        boolean pedir=c.consultaFecha!=null||c.preguntaRecuento!=null;
        List<String> sugerencias=opts.isEmpty()&&!pedir?(c.historial.isEmpty()?INICIO:c.historial.peekLast().respuesta().sugerencias()):List.of();
        String mensaje=frase.mensaje();
        if(social==Social.IDENTIDAD&&!c.nombreTrato().isBlank()&&!c.nombreTrato().equalsIgnoreCase(c.usuarioNombre==null?"":c.usuarioNombre))mensaje+=" En nuestras conversaciones te llamo "+c.nombreTrato()+".";
        if(!opts.isEmpty())mensaje+=" Puedes elegir una de las opciones cuando quieras.";
        else if(pedir)mensaje+=" La fecha sigue pendiente.";
        return new Respuesta(frase.titulo(),mensaje,List.of(),opts,sugerencias,List.of(),pedir);
    }
    private static boolean nombreParcial(String fragmento,String nombre){
        if(nombre==null)return false;String completo=normalizar(nombre);
        return Arrays.stream(fragmento.split(" ")).allMatch(p->tiene(completo,Pattern.quote(p)));
    }
    private static Seleccion seleccionRest(RestauracionResumenDTO r){return new Seleccion("restauracion",r.getId(),seguro(r.getNombreCliente())+" · SPV "+seguro(r.getNumeroSpv())+" · "+seguro(r.getEstadoActual()),r.getNumeroSpv());}
    private static Seleccion seleccionCliente(ClienteResponseDTO c){String id=c.getIdentificacion();String mascara=id==null||id.length()<4?"":" · ID termina en "+id.substring(id.length()-3);return new Seleccion("cliente",c.getId(),seguro(c.getNombreCliente())+mascara,null);}
    private Respuesta seleccionar(Conversacion c,List<Seleccion> list,String consulta){
        if(!list.isEmpty()){c.tema=list.get(0).clase().equals("cliente")?Tema.CLIENTES:Tema.RESTAURACIONES;c.consultaFecha=null;c.preguntaRecuento=null;}
        if(list.size()==1){c.actual=list.get(0);c.opciones=List.of();c.pendiente=null;c.dominio=c.actual.clase();return responderSeleccion(c,c.actual,consulta);}
        return opciones(c,"Encontré "+list.size()+" coincidencias",list.size()>10?"Hay muchas coincidencias. Muestro las primeras 10; si no está la que buscas, escribe el SPV o el nombre completo.":"¿A cuál te refieres? Puedes responder por número, SPV o primera/segunda.",list,consulta);
    }
    private Respuesta opciones(Conversacion c,String titulo,String mensaje,List<Seleccion> list,String pendiente){
        c.actual=null;c.venceOpciones=Instant.now().plusSeconds(300);c.opciones=List.copyOf(list.stream().sorted(Comparator.comparing(Seleccion::id)).limit(10).toList());c.pendiente=pendiente;
        var opts=new ArrayList<Opcion>();for(int i=0;i<c.opciones.size();i++){var s=c.opciones.get(i);opts.add(new Opcion(i+1,s.etiqueta(),String.valueOf(i+1),s.clase()));}
        return new Respuesta(titulo,mensaje,List.of(),opts,List.of(),List.of(),false);
    }
    private Respuesta responderSeleccion(Conversacion c,Seleccion s,String n){
        c.dominio=s.clase();c.actual=s;c.tema=s.clase().equals("cliente")?Tema.CLIENTES:Tema.RESTAURACIONES;c.consultaFecha=null;c.preguntaRecuento=null;
        if(s.clase().equals("cliente")){
            var detalle=clientes.obtenerDetalles(s.id());
            var lista=restauraciones.listarPorCliente(s.id());
            boolean preguntaRest=restauracion(n)||tiene(n,"cuantas restauraciones|cuantos procesos");
            if(preguntaRest)c.tema=Tema.RESTAURACIONES;
            if(preguntaRest&&tiene(n,"llego|llegada|estado|entrega|entrego|ultimo cambio|devolucion|guia|tienda|observacion\\w*")){
                if(lista.isEmpty())return texto("Cliente sin restauraciones",detalle.getNombreCliente()+" no tiene restauraciones vinculadas.",List.of("Ver información del cliente"));
                return seleccionar(c,lista.stream().map(AzoeService::seleccionRest).toList(),n);
            }
            var d=new ArrayList<Dato>();
            d.add(dato("Restauraciones vinculadas",F.entero(lista.size())));
            d.add(dato("Alertas pendientes",F.entero(alertas.contarPendientesPorCliente(s.id()))));
            d.add(dato("Teléfono registrado",detalle.getTelefonos()!=null&&!detalle.getTelefonos().isEmpty()?"Sí":"No"));
            d.add(dato("Correo registrado",detalle.getCorreos()!=null&&!detalle.getCorreos().isEmpty()?"Sí":"No"));
            if(preguntaRest&&tiene(n,"cuantas|cuantos|cantidad|total"))return respuesta("Restauraciones de "+detalle.getNombreCliente(),"Tiene "+lista.size()+(lista.size()==1?" restauración vinculada.":" restauraciones vinculadas."),d,List.of("Muéstrame las restauraciones"),List.of(new Enlace("Abrir ficha del cliente","/clientes/"+s.id())),false);
            if(preguntaRest&&!lista.isEmpty())return seleccionar(c,lista.stream().map(AzoeService::seleccionRest).toList(),"");
            String mensajeCliente=tiene(n,"telefono|celular")?(detalle.getTelefonos()!=null&&!detalle.getTelefonos().isEmpty()?"Tiene teléfono registrado.":"No tiene teléfono registrado."):tiene(n,"correo|email")?(detalle.getCorreos()!=null&&!detalle.getCorreos().isEmpty()?"Tiene correo registrado.":"No tiene correo registrado."):"Encontré al cliente. ¿Qué deseas saber?";
            return respuesta("Cliente: "+detalle.getNombreCliente(),mensajeCliente+" Los datos de contacto completos se consultan desde su ficha.",d,List.of("¿Cuántas restauraciones tiene?","Muéstrame las restauraciones","¿Tiene teléfono registrado?"),List.of(new Enlace("Abrir ficha del cliente","/clientes/"+s.id())),false);
        }
        var r=restauraciones.obtenerDetalle(s.id());
        c.referenciaBloqueada=false;
        String nombre=r.getCliente()==null?"el cliente":seguro(r.getCliente().getNombre());
        String sujeto="La restauración "+seguro(r.getNumeroSpv())+" de "+nombre;
        var datos=new ArrayList<Dato>();
        String mensaje;
        if(tiene(n,"observacion\\w*|comentario inicial")){
            mensaje=r.getObservaciones()==null||r.getObservaciones().isBlank()?sujeto+" no tiene observación inicial registrada.":r.getObservaciones();
        }else if(tiene(n,"cuantos dias|cuantas horas|cuanto tiempo|hace cuanto")&&tiene(n,"tienda|llegada|llego|creacion|registro|registrada|creada")){
            boolean tienda=tiene(n,"tienda|llegada|llego");
            LocalDateTime origen=tienda?r.getFechaLlegadaTienda():r.getFechaCreacion();
            if(tiene(n,"cuantas horas"))mensaje="Puedo calcular días calendario, no horas exactas transcurridas. ";else mensaje="";
            if(origen==null)mensaje+="No hay fecha de "+(tienda?"llegada a tienda":"creación")+" registrada para esta restauración.";
            else if(origen.toLocalDate().isAfter(c.hoyConsulta))mensaje+="La fecha registrada es posterior a hoy. Revisa la información.";
            else{
                long dias=java.time.temporal.ChronoUnit.DAYS.between(origen.toLocalDate(),c.hoyConsulta);
                mensaje+="Han transcurrido "+dias+(dias==1?" día calendario":" días calendario")+" desde "+(tienda?"su última llegada a tienda":"su creación")+" ("+fecha(origen)+").";
                if(tienda&&!"tienda".equals(normalizar(seguro(r.getEstadoActual()))))mensaje+=" Actualmente no está en estado Tienda; este dato no representa permanencia continua en tienda.";
                datos.add(dato("Días calendario",F.entero(dias)));datos.add(dato("Fecha de referencia",fecha(c.hoyConsulta)));
            }
        }else if(tiene(n,"quien")&&tiene(n,"subio|registro|creo|ingreso|cargo|hizo")&&tiene(n,"llego|llegada|recibida en tienda")){
            mensaje=sujeto+" fue registrada por "+seguro(r.getUsuarioRegistra())+" el "+fecha(r.getFechaCreacion())+". "+(r.getFechaLlegadaTienda()==null?"No tiene llegada a tienda registrada.":"Su última llegada a tienda fue el "+fecha(r.getFechaLlegadaTienda())+".");
            datos.add(dato("Registrada por",r.getUsuarioRegistra()));datos.add(dato("Última llegada a tienda",fecha(r.getFechaLlegadaTienda())));
        }else if(tiene(n,"quien")&&tiene(n,"subio|registro|creo|ingreso|cargo|hizo|registrada|creada|subida|registrar|usuario")){
            mensaje=sujeto+" fue registrada por "+seguro(r.getUsuarioRegistra())+" el "+fecha(r.getFechaCreacion())+".";
            datos.add(dato("Registrada por",r.getUsuarioRegistra()));datos.add(dato("Fecha de creación",fecha(r.getFechaCreacion())));
        }else if(tiene(n,"llego|llegada|recibio en tienda|recibida en tienda|llegaron|llegaba")){
            mensaje=r.getFechaLlegadaTienda()==null?sujeto+" no tiene una llegada a tienda registrada.":sujeto+" llegó a tienda por última vez el "+fecha(r.getFechaLlegadaTienda())+".";
            datos.add(dato("Última llegada a tienda",fecha(r.getFechaLlegadaTienda())));
        }else if(tiene(n,"ultimo cambio|ultima transicion|cambio de estado|cuando cambio|quien cambio|ultimo estado|ultima modificacion de estado")){
            var h=historial(r).stream().filter(x->x.getEstadoAnterior()!=null&&x.getEstadoNuevo()!=null&&!Objects.equals(x.getEstadoAnterior(),x.getEstadoNuevo())).max(Comparator.comparing(HistorialResponseDTO::getFecha).thenComparing(x->x.getId()==null?0L:x.getId())).orElse(null);
            mensaje=h==null?sujeto+" no tiene un cambio de estado posterior a su creación registrado.":sujeto+" pasó de "+h.getEstadoAnterior()+" a "+h.getEstadoNuevo()+" el "+fecha(h.getFecha())+".";
            if(h!=null){datos.add(dato("Último cambio",fecha(h.getFecha())));datos.add(dato("Realizado por",Boolean.TRUE.equals(h.getEsAutomatico())?"Sistema (automático)":h.getUsuarioNombre()));if(tiene(n,"quien|usuario|responsable"))mensaje+=" Responsable: "+(Boolean.TRUE.equals(h.getEsAutomatico())?"Sistema (automático)":seguro(h.getUsuarioNombre()))+"."; }
        }else if(tiene(n,"quien")&&tiene(n,"entrega|entrego|entregada|entregado")){
            mensaje=sujeto+(r.getUsuarioEntrega()==null||r.getUsuarioEntrega().isBlank()?" no tiene usuario de entrega registrado.":" fue entregada por "+r.getUsuarioEntrega()+".");
            datos.add(dato("Responsable de entrega",r.getUsuarioEntrega()));datos.add(dato("Fecha de entrega",fecha(r.getFechaEntrega())));
        }else if(tiene(n,"entrega|entrego|entregada|entregado")){
            mensaje=r.getFechaEntrega()==null?sujeto+" no tiene entrega registrada.":sujeto+" fue entregada el "+fecha(r.getFechaEntrega())+".";
            datos.add(dato("Fecha de entrega",fecha(r.getFechaEntrega())));
        }else if(tiene(n,"devolucion|devuelta|devolvio|devuelto")){
            mensaje=r.getFechaDevolucion()==null?sujeto+" no tiene devolución registrada.":sujeto+" registra devolución el "+fecha(r.getFechaDevolucion())+".";
        }else if(tiene(n,"creacion|creo|registro|registrada|borrador")){
            mensaje=sujeto+" fue registrada el "+fecha(r.getFechaCreacion())+".";
        }else if(tiene(n,"historial|eventos|movimientos")){
            mensaje="Estos son los últimos eventos del historial de "+seguro(r.getNumeroSpv())+".";
            historial(r).stream().sorted(Comparator.comparing(HistorialResponseDTO::getFecha).thenComparing(x->x.getId()==null?0L:x.getId()).reversed()).limit(8).forEach(x->{
                boolean anot=x.getEstadoAnterior()!=null&&Objects.equals(x.getEstadoAnterior(),x.getEstadoNuevo());
                datos.add(dato(fecha(x.getFecha()),anot?"Anotación (estado "+seguro(x.getEstadoNuevo())+"): "+seguro(x.getComentario()):seguro(x.getEstadoAnterior())+" → "+seguro(x.getEstadoNuevo())));
            });
            if(datos.isEmpty())mensaje="No hay eventos registrados.";
        }else if(tiene(n,"estado|donde esta|como va|situacion|esta en tienda|esta en garantia|esta en taller|donde anda|en que va")){
            mensaje=sujeto+" se encuentra en estado "+seguro(r.getEstadoActual())+".";
        }else if(tiene(n,"guia|guias")){
            mensaje=sujeto+" tiene "+(r.getGuias()==null?0:r.getGuias().size())+" guía(s) registrada(s). Puedes consultarlas en el detalle.";
        }else if(tiene(n,"alerta|alertas")){
            mensaje=sujeto+" tiene "+(r.getAlertas()==null?0:r.getAlertas().size())+" alerta(s) en su historial. El detalle indica cuáles están resueltas.";
        }else if(cliente(n)&&r.getCliente()!=null&&r.getCliente().getId()!=null){
            return responderSeleccion(c,new Seleccion("cliente",r.getCliente().getId(),nombre,null),n.replace("restauracion",""));
        }else{
            mensaje=sujeto+" está registrada. ¿Qué deseas saber?";
        }
        datos.add(dato("SPV",r.getNumeroSpv()));datos.add(dato("Estado actual",r.getEstadoActual()));
        datos.add(dato("Tipo",r.getTipoRestauracionDescripcion()));
        return respuesta("Restauración "+seguro(r.getNumeroSpv()),mensaje,datos,List.of("¿Quién la registró?","¿Cuándo llegó a tienda?","¿Quién realizó el último cambio de estado?","¿Cuántos días lleva en tienda?","¿Cuál es su estado actual?","Ver historial","¿Cuándo se entregó?"),List.of(new Enlace("Abrir restauración","/restauraciones/"+s.id())),false);
    }
    private Respuesta listadoEspecial(Conversacion c,String tipo,int pagina){
        c.cancelarConsulta();c.listadoEspecial=tipo;c.paginaEspecial=pagina;
        c.tema=tipo.equals("observaciones")?Tema.RESTAURACIONES:Tema.CLIENTES;
        var datos=new ArrayList<Dato>();var sugerencias=new ArrayList<String>();var enlaces=new ArrayList<Enlace>();long total;boolean siguiente;
        if(tipo.equals("observaciones")){
            var p=restauraciones.observacionesAzoe(pagina);total=p.total();siguiente=p.siguiente();
            for(var x:p.filas()){datos.add(dato("SPV "+x.spv(),x.cliente()+" · 1 observación inicial"));enlaces.add(new Enlace("Abrir SPV "+x.spv(),"/restauraciones/"+x.id()));}
        }else{
            var p=sistema.clientes(tipo.equals("incompletos"),pagina);total=p.total();siguiente=p.siguiente();
            c.opciones=p.filas().stream().map(AzoeService::seleccionCliente).toList();c.pendiente="cliente";
            for(var x:p.filas())enlaces.add(new Enlace("Ficha: "+x.getNombreCliente(),"/clientes/"+x.getId()));
        }
        if(pagina>0)sugerencias.add("Página anterior");if(siguiente)sugerencias.add("Página siguiente");
        var opts=new ArrayList<Opcion>();for(int i=0;i<c.opciones.size();i++)opts.add(new Opcion(i+1,c.opciones.get(i).etiqueta(),String.valueOf(i+1),c.opciones.get(i).clase()));
        return new Respuesta(tipo.equals("observaciones")?"Restauraciones con observación":tipo.equals("incompletos")?"Clientes con contacto incompleto":"Lista de clientes",
            "Total: "+F.entero(total)+". Página "+(pagina+1)+". "+(tipo.equals("incompletos")?"Se considera incompleto si falta teléfono o correo; la dirección no se exige.":""),datos,opts,sugerencias,enlaces,false);
    }
    private Respuesta aclararAvanzada(String mensaje){
        return texto("Aclaremos la consulta",mensaje,List.of("¿Cuántas restauraciones he subido hoy?","Lista de restauraciones de los últimos 7 días"));
    }
    private AzoeRecuento.Estado estadoConsulta(String nombre){
        if(nombre==null||nombre.isBlank())return null;
        String alias=switch(normalizar(nombre)){
            case "devueltas","devueltos","devuelta","devuelto","taller","devolucion taller"->"devuelto taller";
            case "entregadas","entregados"->"entregado";
            case "finalizadas","finalizados","cerradas"->"finalizado";
            case "abandonadas","abandonados"->"abandono";
            case "borradores"->"borrador";
            default->AzoeLotes.aliasDestino(normalizar(nombre));
        };
        var estados=restauraciones.estadosAzoe();
        var exactos=estados.stream().filter(e->e.id()!=null&&e.id()>0&&mismoNombre(e.nombre(),alias)).toList();
        if(exactos.size()==1)return exactos.get(0);
        return null;
    }
    private static AzoeRecuento.Filtro conFechas(AzoeRecuento.Filtro base,AzoeQueryContract.Slice intervalo){
        return new AzoeRecuento.Filtro(base.usuario(),base.estado(),base.nombreEstado(),intervalo.from(),intervalo.untilExclusive().minusDays(1),base.cliente());
    }
    private static String rango(AzoeQueryContract.Slice intervalo){
        return fecha(intervalo.from())+" al "+fecha(intervalo.untilExclusive().minusDays(1));
    }
    private static String filtroTexto(AzoeRecuento.Filtro f){
        return (f.usuario()==null?"Registros del sistema":"Registradas por ti")+(f.nombreEstado()==null?"":" · Estado actual: "+f.nombreEstado())+(f.cliente()==null?"":" · Cliente filtrado");
    }
    private Respuesta responderAvanzada(Conversacion c,String pregunta,LocalDate hoy){
        var previo=c.dominio.equals("recuento")?c.filtroRest:null;
        if(previo!=null&&c.observadoRest!=null)
            previo=conFechas(previo,c.observadoRest.requested().dates());
        c.cancelarConsulta();c.referenciaBloqueada=true;c.tema=Tema.RESTAURACIONES;
        var parsed=AzoeAdvancedRestoration.parse(pregunta,hoy,previo);
        if(parsed.error()!=null)return aclararAvanzada(parsed.error());
        var req=parsed.request();
        Long usuario=req.own()==null?(req.followup()&&previo!=null?previo.usuario():null):req.own()?c.usuarioId:null;
        if(c.usuarioId==null)return aclararAvanzada("No puedo comprobar tu sesión para consultar estos resultados.");
        Long estado=null,clienteId=null;String nombreEstado=null;
        if(req.followup()&&previo!=null){estado=previo.estado();nombreEstado=previo.nombreEstado();clienteId=previo.cliente();}
        if(req.state()!=null){
            if(req.state().isBlank()){estado=null;nombreEstado=null;}
            else {
                var e=estadoConsulta(req.state());
                if(e==null)return aclararAvanzada("No identifiqué ese estado actual. Indica un estado registrado, por ejemplo Tienda o Garantía.");
                estado=e.id();nombreEstado=e.nombre();
            }
        }
        if(req.client()!=null){
            var matches=clientes.listar().stream().filter(x->x.getId()!=null&&AzoeIntent.matchesName(req.client(),x.getNombreCliente())).toList();
            if(matches.size()!=1)return aclararAvanzada(matches.isEmpty()?"No encontré ese cliente. Revisa su nombre.":"Hay varios clientes con ese nombre. Escribe su nombre completo; no haré una consulta global.");
            clienteId=matches.get(0).getId();
        }
        // The same server-selected scope as the existing restoration read endpoint.
        // No authorization predicate is sourced from the browser.
        var filtros=new AzoeQueryContract.RestorationFilters(usuario==null?AzoeQueryContract.Owner.AUTHORIZED:AzoeQueryContract.Owner.OWN,estado,clienteId);
        var metric=req.list()?AzoeQueryContract.Metric.RESTORATIONS_LIST:AzoeQueryContract.Metric.RESTORATIONS_COUNT;
        var query=new AzoeQueryContract.Query(metric,req.period(),filtros,req.group(),req.list()?new AzoeQueryContract.Page(0,AzoeQueryContract.Order.NEWEST_FIRST):null);
        if(AzoeQueryContract.plan(query,q->c.usuarioId!=null).outcome()!=AzoeCapabilityCatalog.Outcome.READY)return aclararAvanzada("No pude validar tu sesión para esta consulta.");
        var f=new AzoeRecuento.Filtro(usuario,estado,nombreEstado,null,null,clienteId);
        if(req.comparison()!=null){
            var comparacion=AzoeQueryContract.compare(req.period(),req.baseline(),req.comparison(),hoy);
            if(comparacion.isEmpty())return aclararAvanzada("No hay dos intervalos completos o días terminados equivalentes para comparar. Indica otros periodos.");
            var comp=comparacion.get();
            long a=restauraciones.contarAzoe(conFechas(f,comp.currentRead())),b=restauraciones.contarAzoe(conFechas(f,comp.baselineRead()));
            if(a<0||b<0)return aclararAvanzada("No pude verificar los totales.");
            var d=new ArrayList<Dato>();
            d.add(dato("Primer periodo",rango(comp.currentRead())));d.add(dato("Restauraciones · primero",F.entero(a)));
            d.add(dato("Segundo periodo",rango(comp.baselineRead())));d.add(dato("Restauraciones · segundo",F.entero(b)));
            BigDecimal delta=BigDecimal.valueOf(a).subtract(BigDecimal.valueOf(b));
            d.add(dato("Diferencia",delta.signum()>0?"+"+F.entero(a-b):F.entero(a-b)));
            d.add(dato("Variación",b==0?"No calculable (base cero)":delta.multiply(BigDecimal.valueOf(100)).divide(BigDecimal.valueOf(b),2,RoundingMode.HALF_UP).toPlainString()+" %"));
            d.add(dato("Filtros",filtroTexto(f)));
            String modo=comp.mode()==AzoeQueryContract.ComparisonMode.COMPLETE_PERIODS?"periodos completos":"igual número de días terminados (no incluye hoy)";
            return respuesta("Comparación de restauraciones","Comparé "+modo+" por fecha de creación y estado actual. El primer periodo "+(a==b?"tiene la misma cantidad que el segundo.":a>b?"tiene más registros que el segundo.":"tiene menos registros que el segundo."),d,List.of("¿Cuántas restauraciones he subido hoy?"),List.of(),false);
        }
        var observado=AzoeQueryContract.observe(req.period(),hoy);
        if(observado.coverage()==AzoeQueryContract.Coverage.NOT_STARTED)return texto("Periodo no iniciado","Ese periodo aún no comienza. No lo interpreto como cero restauraciones.",List.of("¿Cuántas restauraciones he subido hoy?"));
        f=conFechas(f,observado.readable());
        c.observadoRest=observado;
        if(req.group()!=AzoeQueryContract.Group.NONE)return agruparAvanzada(c,f,req.group(),observado);
        // A count has no page capture; "ver lista" is an explicit fresh read.
        if(!req.list()){
            long total=restauraciones.contarAzoe(f);
            if(total<0)return aclararAvanzada("No pude verificar el total.");
            c.filtroRest=f;c.paginaRest=0;c.dominio="recuento";
            return respuesta("Recuento de restauraciones","Encontré "+F.entero(total)+(total==1?" restauración registrada.":" restauraciones registradas.")+" "+detallePeriodo(observado),
                    List.of(dato("Total",F.entero(total)),dato("Alcance",filtroTexto(f))),total>0?List.of("Ver lista","Y por estado"):List.of("Y por estado"),List.of(),false);
        }
        return recuento(c,f,0,true);
    }
    private static String detallePeriodo(AzoeQueryContract.Observed observado){
        return "Periodo de creación solicitado: "+fecha(observado.requested().from())+" al "+fecha(observado.requested().through())+
                ". "+(observado.coverage()==AzoeQueryContract.Coverage.PARTIAL?"Datos hasta "+fecha(observado.asOf())+" (día en curso, periodo parcial).":"Periodo completo.");
    }
    private Respuesta agruparAvanzada(Conversacion c,AzoeRecuento.Filtro f,AzoeQueryContract.Group grupo,AzoeQueryContract.Observed observado){
        var datos=new ArrayList<Dato>();long total=0;
        if(grupo==AzoeQueryContract.Group.CURRENT_STATE){
            for(var g:restauraciones.gruposEstadoAzoe(f)){
                if(g.total()<0)throw new IllegalStateException("Recuento inválido.");
                datos.add(dato(g.nombre(),F.entero(g.total())));total=Math.addExact(total,g.total());
            }
        }else{
            var agrupados=new LinkedHashMap<LocalDate,Long>();
            for(LocalDate dia=f.desde();!dia.isAfter(f.hasta());dia=dia.plusDays(1)){
                LocalDate k=grupo==AzoeQueryContract.Group.DAY?dia:grupo==AzoeQueryContract.Group.WEEK?MarcacionCalculos.inicioSemana(dia):dia.withDayOfMonth(1);
                agrupados.putIfAbsent(k,0L);
            }
            // Keep the chat result legible; never truncate a total or a grouped result.
            if(agrupados.size()>53)return aclararAvanzada("El desglose supera 53 grupos visibles. Usa un rango más corto o agrupa por semana o mes.");
            var vistos=new HashSet<LocalDate>();
            for(var dia:restauraciones.diasAzoe(f)){
                if(!observado.readable().contains(dia.fecha())||dia.total()<0||!vistos.add(dia.fecha()))throw new IllegalStateException("Recuento inválido.");
                LocalDate k=grupo==AzoeQueryContract.Group.DAY?dia.fecha():grupo==AzoeQueryContract.Group.WEEK?MarcacionCalculos.inicioSemana(dia.fecha()):dia.fecha().withDayOfMonth(1);
                agrupados.merge(k,dia.total(),Math::addExact);total=Math.addExact(total,dia.total());
            }
            for(var g:agrupados.entrySet()){
                String etiqueta=grupo==AzoeQueryContract.Group.MONTH?YearMonth.from(g.getKey()).toString():grupo==AzoeQueryContract.Group.WEEK?"Semana del "+fecha(g.getKey()):fecha(g.getKey());
                datos.add(dato(etiqueta,F.entero(g.getValue())));
            }
        }
        datos.add(0,dato("Total",F.entero(total)));datos.add(1,dato("Alcance",filtroTexto(f)));
        c.filtroRest=f;c.dominio="recuento";c.paginaRest=0;
        String label=switch(grupo){case CURRENT_STATE->"estado actual";case DAY->"día";case WEEK->"semana";case MONTH->"mes";default->"periodo";};
        return respuesta("Desglose de restauraciones","Agrupé por "+label+". "+detallePeriodo(observado),datos,List.of("Ver lista"),List.of(),false);
    }

    /** Captures only exact IDs/SPVs from this read; the complete set is never queried later by implication. */
    private void capturarResultados(Conversacion c,AzoeRecuento.Filtro f,int pagina,AzoeRecuento.Pagina resultado){
        c.invalidarResultados();
        Instant ahora=Instant.now();
        try {
            var refs=resultado.filas().stream().map(x->new AzoeResultSelection.Ref(x.id(),x.spv())).toList();
            c.resultadoPagina=new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.PAGE,pagina,resultado.total(),refs,c.revisionResultados,ahora);
        }catch(IllegalArgumentException|NullPointerException ex){return;}
        if(resultado.total()>AzoeResultSelection.MAX_ALL)return;
        try{
            var refs=restauraciones.referenciasAzoe(f);
            // Compare the exact visible slice too. Concurrent/inconsistent reads cannot
            // create a full snapshot that contradicts the page the user actually saw.
            int offset=pagina*AzoeQueryContract.PAGE_SIZE;
            if(refs==null||refs.size()!=resultado.total()||offset>refs.size()||
                    !refs.subList(offset,Math.min(offset+AzoeQueryContract.PAGE_SIZE,refs.size())).equals(c.resultadoPagina.records()))return;
            c.resultadoCompleto=new AzoeResultSelection.Snapshot(AzoeResultSelection.Scope.ALL,null,resultado.total(),refs,c.revisionResultados,ahora);
        }catch(IllegalArgumentException|NullPointerException ex){/* Page remains valid; do not offer ALL. */}
    }
    private Respuesta elegirAlcance(Conversacion c,String mensaje){
        var s=new ArrayList<String>();
        if(c.resultadoPagina!=null)s.add("Seleccionar página actual");
        if(c.resultadoCompleto!=null)s.add("Seleccionar conjunto completo");
        if(s.isEmpty())s.add("Ver lista");
        return texto("Selección de restauraciones",mensaje,s);
    }
    private Respuesta responderConjunto(Conversacion c,AzoeAdvancedRestoration.SelectionCommand cmd,Instant ahora){
        c.referenciaBloqueada=true;c.actual=null;c.opciones=List.of();c.pendiente=null;
        if(c.usuarioId==null){c.invalidarResultados();return elegirAlcance(c,"No puedo identificar tu sesión. Consulta de nuevo después de iniciar sesión.");}
        if(cmd.action()==AzoeAdvancedRestoration.Action.PAGE||cmd.action()==AzoeAdvancedRestoration.Action.ALL){
            var snap=cmd.action()==AzoeAdvancedRestoration.Action.PAGE?c.resultadoPagina:c.resultadoCompleto;
            if(snap==null)return elegirAlcance(c,cmd.action()==AzoeAdvancedRestoration.Action.ALL?
                    "No hay un conjunto completo capturado. Si supera 200, reduce los filtros; no seleccionaré las coincidencias de otras páginas por mi cuenta.":"No tengo una página vigente. Consulta la lista nuevamente.");
            try{c.seleccionResultados=AzoeResultSelection.start(snap,c.revisionResultados,ahora);c.paginaSeleccion=0;return mostrarConjunto(c,"Seleccioné el alcance que indicaste.",true);}
            catch(IllegalArgumentException ex){c.invalidarResultados();return elegirAlcance(c,"El resultado caducó o fue sustituido. Consulta la lista de nuevo.");}
        }
        if(!c.seleccionVigente(ahora))return elegirAlcance(c,"Primero elige página actual o conjunto completo de una lista vigente.");
        switch(cmd.action()){
            case EXCLUDE,ONLY -> {
                try{
                    int anterior=c.seleccionResultados.records().size();
                    var actual=cmd.action()==AzoeAdvancedRestoration.Action.EXCLUDE?
                            AzoeResultSelection.except(c.seleccionResultados,cmd.spvs(),c.revisionResultados,ahora):
                            AzoeResultSelection.only(c.seleccionResultados,cmd.spvs(),c.revisionResultados,ahora);
                    c.seleccionResultados=actual;c.paginaSeleccion=0;
                    return mostrarConjunto(c,"Ajusté la selección: "+(anterior-actual.records().size())+" registros retirados, sin modificar restauraciones.",true);
                }catch(IllegalArgumentException ex){return mostrarConjunto(c,"Algún SPV no pertenece a la selección actual. No cambié su alcance; verifica el SPV completo.",false);}
            }
            case COUNT_STATE -> {
                var e=estadoConsulta(cmd.state());
                if(e==null)return mostrarConjunto(c,"Indica un estado actual válido para contar dentro de la selección.",false);
                var refs=c.seleccionResultados.records();
                var actual=refs.isEmpty()?List.<AzoeRecuento.EstadoReferencia>of():restauraciones.estadosReferenciasAzoe(refs.stream().map(AzoeResultSelection.Ref::id).toList());
                var mapa=new HashMap<Long,AzoeRecuento.EstadoReferencia>();
                for(var row:actual)mapa.put(row.id(),row);
                if(actual.size()!=refs.size()||mapa.size()!=refs.size()||refs.stream().anyMatch(r->!mapa.containsKey(r.id())||!Objects.equals(mapa.get(r.id()).spv(),r.spv()))){
                    c.invalidarResultados();return elegirAlcance(c,"Uno o más registros cambiaron de identidad o ya no están disponibles. Consulta nuevamente la lista.");
                }
                long cantidad=actual.stream().filter(r->Objects.equals(r.estado(),e.id())).count();
                return respuesta("Selección de restauraciones","Consulté el estado actual de los mismos registros, sin añadir nuevas coincidencias.",
                        List.of(dato("Seleccionadas",F.entero(refs.size())),dato("En "+e.nombre(),F.entero(cantidad))),List.of("Ver selección","¿Cuántas quedaron?"),List.of(),false);
            }
            case NEXT -> {if((c.paginaSeleccion+1L)*AzoeQueryContract.PAGE_SIZE<c.seleccionResultados.records().size())c.paginaSeleccion++;return mostrarConjunto(c,"Página de la selección capturada.",true);}
            case PREVIOUS -> {c.paginaSeleccion=Math.max(0,c.paginaSeleccion-1);return mostrarConjunto(c,"Página de la selección capturada.",true);}
            case SHOW -> {return mostrarConjunto(c,"Estos son los SPV de tu selección capturada.",true);}
            case COUNT -> {return mostrarConjunto(c,"Esta cantidad corresponde a la selección exacta, no a una búsqueda nueva.",false);}
            default -> {return elegirAlcance(c,"Indica el alcance (página o conjunto completo) o usa SPV completos para ajustar la selección. No cambié la selección actual.");}
        }
    }
    private Respuesta mostrarConjunto(Conversacion c,String mensaje,boolean listar){
        var sel=c.seleccionResultados;var refs=sel.records();var snap=sel.snapshot();
        var datos=new ArrayList<Dato>();datos.add(dato("Alcance",snap.scope()==AzoeResultSelection.Scope.PAGE?"Página "+(snap.pageIndex()+1)+" capturada":"Conjunto completo capturado"));
        datos.add(dato("Total de la consulta",F.entero(snap.total())));datos.add(dato("Seleccionadas",F.entero(refs.size())));
        var sugerencias=new ArrayList<String>();
        if(listar){
            int inicio=c.paginaSeleccion*AzoeQueryContract.PAGE_SIZE;
            for(var ref:refs.subList(inicio,Math.min(inicio+AzoeQueryContract.PAGE_SIZE,refs.size())))datos.add(dato("SPV "+ref.spv(),"Referencia de la selección"));
            if(c.paginaSeleccion>0)sugerencias.add("Página anterior de selección");
            if(inicio+AzoeQueryContract.PAGE_SIZE<refs.size())sugerencias.add("Página siguiente de selección");
            if(refs.size()>AzoeQueryContract.PAGE_SIZE)mensaje+=" Página "+(c.paginaSeleccion+1)+" de la selección.";
        }else sugerencias.add("Ver selección");
        sugerencias.add("¿Cuántas quedaron?");
        if(!refs.isEmpty())sugerencias.add("¿Cuántas de la selección están en Tienda?");
        return respuesta("Selección de restauraciones",mensaje+" Solo lectura; vigencia de cinco minutos desde la captura.",datos,sugerencias,List.of(),false);
    }

    private Respuesta recuento(Conversacion c,AzoeRecuento.Filtro f,int pagina,boolean listar){
        c.invalidarResultados();c.referenciaBloqueada=true;
        if(pagina<0||pagina>10_000)return aclararAvanzada("La página está fuera del límite admitido.");
        var resultado=restauraciones.consultarAzoe(f,pagina);
        if(pagina>0&&resultado.filas().isEmpty())return aclararAvanzada("No hay registros en esa página. Vuelve a consultar la lista.");
        c.filtroRest=f;c.paginaRest=pagina;c.dominio="recuento";c.tema=Tema.RESTAURACIONES;c.consultaFecha=null;c.preguntaRecuento=null;c.actual=null;c.opciones=List.of();c.pendiente=null;
        String alcance=f.usuario()==null?"en el sistema":"por ti";
        String rango=f.desde()==null?"Todo el histórico":f.desde().equals(f.hasta())?fecha(f.desde()):fecha(f.desde())+" al "+fecha(f.hasta());
        String mensaje="Encontré "+F.entero(resultado.total())+(resultado.total()==1?" restauración registrada ":" restauraciones registradas ")+alcance+
            (f.nombreEstado()==null?"":" en estado actual "+f.nombreEstado())+". Periodo de creación: "+rango+".";
        var datos=new ArrayList<Dato>();datos.add(dato("Total",F.entero(resultado.total())));
        if(f.usuario()!=null)datos.add(dato("Usuario",c.usuarioNombre));
        if(f.cliente()!=null)datos.add(dato("Cliente","Filtro de cliente aplicado"));
        if(c.observadoRest!=null)mensaje+=" "+detallePeriodo(c.observadoRest);
        if(listar)for(var fila:resultado.filas())datos.add(dato("SPV "+fila.spv(),fecha(fila.fecha())+" · "+fila.cliente()));
        var sugerencias=new ArrayList<String>();
        if(resultado.total()>0&&!listar){sugerencias.add("Ver lista");mensaje+=" ¿Quieres ver la lista?";}
        if(listar){
            mensaje+=" Página "+(pagina+1)+" · "+resultado.filas().size()+" registros visibles.";
            if(pagina>0)sugerencias.add("Página anterior");if(resultado.siguiente())sugerencias.add("Página siguiente");
            if(c.usuarioId!=null){
                capturarResultados(c,f,pagina,resultado);
                if(c.resultadoPagina!=null){sugerencias.add("Seleccionar página actual");mensaje+=" Puedes referirte a la página capturada durante cinco minutos.";}
                if(c.resultadoCompleto!=null){sugerencias.add("Seleccionar conjunto completo");mensaje+=" El conjunto completo también está disponible para selección explícita.";}
            }
        }
        sugerencias.add("¿Cuántas restauraciones he subido hoy?");sugerencias.add("¿Cuántas están en tienda?");
        return respuesta(listar?"Lista de restauraciones":"Recuento de restauraciones",mensaje,datos,sugerencias,List.of(),false);
    }
    private static List<HistorialResponseDTO> historial(RestauracionDetalleDTO r){
        return r.getHistorial()==null?List.of():r.getHistorial().stream().filter(h->h.getFecha()!=null).toList();
    }

    private static final List<String> EJEMPLOS_COMERCIALES=List.of("Cuántas marcaciones tipo A desde ayer hasta hoy","Ventas por semana de los últimos 30 días","Compara ventas este mes con el mes pasado","Presupuesto por semana este mes comercial","Cumplimiento del presupuesto este mes comercial");
    private Respuesta aclararComercial(String mensaje){return texto("Aclaremos la consulta",mensaje,EJEMPLOS_COMERCIALES);}
    private Respuesta responderMarcacionAvanzada(Conversacion c,String pregunta,LocalDate hoy,AzoeAdvancedMarking.Request previa){
        c.cancelarConsulta();c.referenciaBloqueada=true;c.tema=Tema.MARCACIONES;
        var parsed=AzoeAdvancedMarking.parse(pregunta,hoy,previa);if(parsed.error()!=null)return aclararComercial(parsed.error());
        var req=parsed.request();var q=req.query();
        if(AzoeQueryContract.plan(q,x->c.usuarioId!=null).outcome()!=AzoeCapabilityCatalog.Outcome.READY)return aclararComercial("No pude validar tu sesión para consultar la tienda.");
        try{
            var prepared=AzoeMarkingRead.prepare(req,hoy);var report=datosMarcacion.lecturaAzoe(prepared);
            if(report==null||report.first()==null||prepared.second()!=null&&report.second()==null)return aclararComercial("No pude verificar los datos de la tienda.");
            c.marcacionAvanzada=req;c.dominio="marcacion-avanzada";
            boolean budget=q.metric()==AzoeQueryContract.Metric.MARKINGS_BUDGET,units=q.metric()==AzoeQueryContract.Metric.MARKINGS_COUNT;
            var filter=(AzoeQueryContract.MarkingFilters)q.filters();
            var out=new ArrayList<Dato>();out.add(dato("Tienda activa",report.store()));out.add(dato("Tipo",switch(filter.type()){case A->"A";case B->"B";case ALL->"Ambos tipos";}));
            var a=report.first().total();
            if(prepared.second()!=null){
                var b=report.second().total();
                out.add(dato("Primer periodo",rango(prepared.first().period().dates())));out.add(dato("Primer intervalo leído",rango(a.dates())));out.add(dato("Primero",valorComercial(a,budget,units)));out.add(dato("Cobertura primero",coberturaComercial(a,budget)));
                out.add(dato("Segundo periodo",rango(prepared.second().period().dates())));out.add(dato("Segundo intervalo leído",rango(b.dates())));out.add(dato("Segundo",valorComercial(b,budget,units)));out.add(dato("Cobertura segundo",coberturaComercial(b,budget)));
                Long x=budget?a.target():(a.hasActual()?Long.valueOf(a.value()):null);Long y=budget?b.target():(b.hasActual()?Long.valueOf(b.value()):null);
                if(x==null||y==null)out.add(dato("Variación","No calculable: falta información de un periodo."));
                else{long delta=x-y;out.add(dato("Diferencia",units?F.entero(delta):F.cop(delta)));var variacion=AzoeMarkingRead.change(x,y);out.add(dato("Variación",variacion==null?"No calculable (base cero)":F.porcentaje(variacion)));}
                String modo=budget?"Metas semanales completas planificadas; no se recortan por la fecha actual.":req.comparison()==AzoeQueryContract.ComparisonMode.COMPLETE_PERIODS?"Comparación de periodos comerciales cerrados.":"Comparación del mismo número de días terminados; hoy no se incluye.";
                return respuesta("Comparación comercial",modo+" "+(budget?"Una meta ausente no equivale a cero.":"Se comparan únicamente registros disponibles, no ventas supuestas."),out,budget?EJEMPLOS_COMERCIALES:List.of("Y solo tipo A","Y solo tipo B","Y ambos tipos","Y marcaciones","Y ventas"),List.of(new Enlace("Abrir Marcaciones","/marcaciones")),false);
            }
            out.add(dato("Periodo solicitado",rango(prepared.first().period().dates())));
            if(prepared.first().actual()!=null){var actual=prepared.first().actual();out.add(dato("Intervalo registrado",actual.days()==0?"Periodo no iniciado":rango(actual)));out.add(dato("Días con registro",a.registered()+" de "+a.observed()+" días consultables"));out.add(dato("Días sin registro",F.entero(a.observed()-a.registered())));out.add(dato(units?"Marcaciones":"Ventas registradas",valorComercial(a,false,units)));}
            if(budget){out.add(dato("Presupuesto completo",valorComercial(a,true,false)));out.add(dato("Semanas con presupuesto",a.configuredWeeks()+" de "+a.weeks()));if(a.target()==null&&a.configuredWeeks()>0)out.add(dato("Subtotal configurado (incompleto)",F.cop(a.configuredTarget())));
                if(req.fulfillment()){var pct=a.fulfillment();out.add(dato("Cumplimiento del presupuesto completo",pct==null?"No calculable":F.porcentaje(pct)));if(a.target()!=null&&a.hasActual())out.add(dato("Faltante sobre lo registrado",F.cop(MarcacionCalculos.faltante(a.value(),a.target()))));}
            }
            for(var g:report.first().groups()){String v=valorComercial(g,budget,units)+" · "+coberturaComercial(g,budget);if(req.fulfillment())v+=" · Ventas: "+valorComercial(g,false,false)+" · Cumplimiento: "+(g.fulfillment()==null?"No calculable":F.porcentaje(g.fulfillment()));out.add(dato(rango(g.dates()),v));}
            String msg=budget?"Metas de semanas comerciales completas. Una semana sin presupuesto no cuenta como cero.":"Total de los registros de la tienda activa en el intervalo consultado.";
            if(prepared.first().actual()!=null)msg+=" "+(prepared.first().actual().days()==0?"Periodo no iniciado; no hay ventas que consultar.":q.period().untilExclusive().isAfter(hoy)?"Periodo parcial hasta hoy, jornada en curso incluida.":"Periodo cerrado.")+" Los días sin registro no equivalen a cero ventas.";
            if(req.fulfillment())msg+=" El porcentaje se calcula contra la meta completa, no contra un presupuesto diario ni una proyección.";
            String title=req.fulfillment()?"Cumplimiento comercial":budget?"Presupuesto comercial":q.group()!=AzoeQueryContract.Group.NONE?"Desglose comercial":"Consulta comercial";
            var suggestions=budget?List.of("Y por semana","Y cumplimiento","Y ventas","Presupuesto por mes este año comercial"):List.of("Y solo tipo A","Y solo tipo B","Y ambos tipos","Y por semana",units?"Y ventas":"Y marcaciones");
            return respuesta(title,msg,out,suggestions,List.of(new Enlace("Abrir Marcaciones","/marcaciones")),false);
        }catch(IllegalArgumentException|ArithmeticException ex){c.marcacionAvanzada=null;c.dominio="";return aclararComercial(ex instanceof ArithmeticException?"Los importes registrados superan el rango admitido.":ex.getMessage());}
    }
    private static String coberturaComercial(AzoeMarkingRead.Bucket b,boolean budget){return budget?b.configuredWeeks()+" de "+b.weeks()+" semanas configuradas":b.registered()+" de "+b.observed()+" días con registro";}
    private static String valorComercial(AzoeMarkingRead.Bucket b,boolean budget,boolean units){if(budget)return b.target()!=null?F.cop(b.target()):"Incompleto ("+b.configuredWeeks()+" de "+b.weeks()+" semanas)";if(b.observed()==0)return "Periodo no iniciado";return !b.hasActual()?"Sin registros":units?F.entero(b.value()):F.cop(b.value());}

    private Respuesta responderMarcacion(Conversacion c,String pregunta,YearMonth periodo,LocalDate elegida,LocalDate hoy){
        String n=normalizar(pregunta);
        boolean mismoDominio=c.dominio.equals("marcacion");
        c.tema=AzoePersonalidad.marcacion(n,c.tema,mismoDominio&&(AzoeRecuento.seguimiento(n)||elegida!=null));
        if(!mismoDominio){c.marcacion=null;c.fechaMarcacion=null;}
        c.dominio="marcacion";c.preguntaRecuento=null;c.opciones=List.of();c.pendiente=null;c.actual=null;
        var tiempo=tiempo(pregunta,hoy,elegida);
        if(tiempo.fecha()==null&&tiene(n,"ese dia|aquel dia")&&c.fechaMarcacion!=null)tiempo=new AzoeLenguaje.Tiempo(c.fechaMarcacion,null);
        if(tiempo.error()!=null){c.consultaFecha=pregunta;return respuesta("Selecciona una fecha",tiempo.error(),List.of(),List.of(),List.of(),true);}
        if(mismoDominio&&c.consultaFecha==null&&c.marcacion!=null&&c.marcacion.alcance()==MarcacionIntenciones.Alcance.DIA&&c.marcacion.intencion()==MarcacionIntenciones.Intencion.FALTANTE&&n.matches("^y (?:para el (?:100|110)\\s*%?|solo [ab]|ambos tipos|hoy|ayer|anteayer|manana)$")){
            LocalDate f=tiempo.fecha()!=null?tiempo.fecha():c.marcacion.referencia();
            int objetivo=tiene(n,"110")?110:tiene(n,"100")?100:c.marcacion.objetivo();
            String tipo=tiene(n,"solo a")?"A":tiene(n,"solo b")?"B":tiene(n,"ambos tipos")?null:c.marcacion.tipo();
            c.fechaMarcacion=f;c.consultaFecha=null;return metaDia(c,f,hoy,objetivo,tipo);
        }
        if(tiempo.fecha()==null&&tiene(n,"el dia|un dia|para el dia")&&!tiene(n,"mejor dia|por dia|cada dia|dia registrado")){
            c.consultaFecha=pregunta;return respuesta("Selecciona una fecha","¿Qué día quieres consultar?",List.of(),List.of(),List.of(),true);
        }
        c.consultaFecha=null;c.dominio="marcacion";c.opciones=List.of();c.pendiente=null;
        String consulta=pregunta;
        var conversion=conversionServicios(n);
        if(conversion!=null)return conversion;
        if(tiempo.fecha()!=null){
            LocalDate fecha=tiempo.fecha();c.fechaMarcacion=fecha;
            // Para la pregunta concreta de hoy, distingue meta de ese día del ritmo de la semana.
            if(tiene(n,"marcac\\w*|cuantas|cuantos|cuanto")&&tiene(n,"necesit\\w*|debo|deberia|falt\\w*|cumplir|tengo que|requiero")&&!tiene(n,"mes|mensual|semana|semanal")){
                return metaDia(c,fecha,hoy,tiene(n,"110")?110:tiene(n,"100")?100:c.marcacion!=null&&n.startsWith("y ")?c.marcacion.objetivo():100,tiene(n,"solo a|tipo a")?"A":tiene(n,"solo b|tipo b")?"B":null);
            }
            consulta=n.replaceAll("\\b(?:hoy|ayer|anteayer|manana|este dia|ese dia|aquel dia|el dia de hoy)\\b","")
                .replaceAll("\\b\\d{4}-\\d{2}-\\d{2}\\b","")
                .replaceAll("\\b(?:dia )?\\d{1,2} de (?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre)(?: de \\d{4})?\\b","");
            consulta=consulta.replaceAll("\\b\\d{1,2} \\d{1,2}(?: \\d{4})?\\b","");
            consulta=consulta.trim()+" "+fecha;
            periodo=MarcacionCalculos.periodo(fecha);
            if(c.marcacion!=null&&n.matches("^(y )?(hoy|ayer|anteayer|manana|ese dia|este dia|aquel dia)$")){
                consulta=switch(c.marcacion.intencion()){
                    case FALTANTE,RITMO->"cuanto me falta "+fecha;
                    case VENTA,TIPOS->"cuanto vendi "+fecha;
                    case CUMPLIMIENTO->"cumplimiento "+fecha;
                    case PRESUPUESTO->"presupuesto "+fecha;
                    default->"cuanto vendi "+fecha;
                };
            }
        }
        if(consulta.length()>240)consulta=consulta.substring(0,240);
        var res=marcaciones.consultar(consulta,periodo,hoy,c.marcacion);c.marcacion=res.contexto();
        if(c.marcacion!=null&&c.marcacion.intencion()==MarcacionIntenciones.Intencion.ASESORES)c.tema=Tema.ASESORES;
        else if(c.marcacion!=null&&c.marcacion.intencion()==MarcacionIntenciones.Intencion.VENTA)c.tema=Tema.VENTAS;
        return respuesta(res.titulo(),res.mensaje(),res.datos().stream().map(d->dato(d.etiqueta(),d.valor())).toList(),res.sugerencias(),List.of(new Enlace("Abrir Marcaciones","/marcaciones")),false);
    }
    private Respuesta conversionServicios(String n){
        if(!tiene(n,"pesos|cop|dinero|cuanto valen|cuanto vale|cuanto equivalen"))return null;
        Matcher m=Pattern.compile("\\b([0-9]{1,7})\\s*(?:marcaciones? |servicios? )?(?:tipo )?([ab])\\b").matcher(n);
        long a=0,b=0;boolean encontrado=false;
        while(m.find()){
            encontrado=true;long cantidad=Long.parseLong(m.group(1));
            if(m.group(2).equals("a"))a+=cantidad;else b+=cantidad;
        }
        if(!encontrado)return null;
        if(a>1000000||b>1000000)return texto("Cantidad fuera de rango","Usa hasta un millón de servicios por tipo.",INICIO);
        long venta=a*MarcacionCalculos.TARIFA_A+b*MarcacionCalculos.TARIFA_B;
        return respuesta("Conversión de servicios",F.entero(a)+" A y "+F.entero(b)+" B equivalen a "+F.cop(venta)+" con las tarifas vigentes.",List.of(dato("Tipo A",F.cop(a*MarcacionCalculos.TARIFA_A)),dato("Tipo B",F.cop(b*MarcacionCalculos.TARIFA_B)),dato("Total",F.cop(venta))),List.of("¿Cuánto me falta esta semana?"),List.of(),false);
    }
    private Respuesta metaDia(Conversacion c,LocalDate dia,LocalDate hoy,int objetivo,String tipo){
        var resumen=datosMarcacion.resumen(MarcacionCalculos.periodo(dia));
        var semana=resumen.semanas().stream().filter(s->s.inicio().equals(MarcacionCalculos.inicioSemana(dia))).findFirst().orElseThrow();
        var d=semana.dias().stream().filter(x->x.fecha().equals(dia)).findFirst().orElseThrow();
        c.marcacion=new Contexto(MarcacionIntenciones.Intencion.FALTANTE,MarcacionIntenciones.Alcance.DIA,dia,objetivo,null,tipo);
        if(semana.presupuesto()==null)return texto("Presupuesto pendiente","No hay presupuesto para la semana del "+fecha(dia)+". Registra el presupuesto semanal primero.",List.of("¿Cuál es mi presupuesto semanal?"));
        int pos=(int)java.time.temporal.ChronoUnit.DAYS.between(semana.inicio(),dia);
        BigDecimal meta=MarcacionReporte.cuota(semana.presupuesto(),pos,pos);
        if(objetivo==110)meta=meta.multiply(new BigDecimal("1.10")).setScale(0,RoundingMode.CEILING);
        long venta=d.venta()==null?0:d.venta();BigDecimal falta=meta.subtract(BigDecimal.valueOf(venta)).max(BigDecimal.ZERO);
        long a=falta.divide(BigDecimal.valueOf(MarcacionCalculos.TARIFA_A),0,RoundingMode.CEILING).longValueExact(),b=falta.divide(BigDecimal.valueOf(MarcacionCalculos.TARIFA_B),0,RoundingMode.CEILING).longValueExact();
        var datos=new ArrayList<Dato>();datos.add(dato("Meta del día ("+objetivo+"%)",F.cop(meta)));datos.add(dato("Venta registrada",d.venta()==null?"Sin registro":F.cop(venta)));datos.add(dato("Faltante del día",F.cop(falta)));if(!"B".equals(tipo))datos.add(dato("Solo A",F.entero(a)+" servicios"));if(!"A".equals(tipo))datos.add(dato("Solo B",F.entero(b)+" servicios"));
        var informe=MarcacionAnalitica.calcular(resumen,hoy);
        informe.semanas().stream().filter(s->s.inicio().equals(semana.inicio())).findFirst().filter(s->s.objetivo()!=null).ifPresent(s->{datos.add(dato("Faltante de la semana al 100%",F.cop(s.objetivo().faltante())));datos.add(dato("Ritmo semanal por día disponible",F.cop(s.objetivo().requeridoDiario())));});
        String mensaje="Para el "+fecha(dia)+", "+(falta.signum()==0?"la meta monetaria del día está cubierta.":"te faltan "+F.cop(falta)+": "+("A".equals(tipo)?a+" marcaciones A.":"B".equals(tipo)?b+" marcaciones B.":a+" marcaciones A o "+b+" B. Las alternativas no se suman."));
        if(d.venta()==null)mensaje+=" No hay venta registrada para ese día; el faltante se calcula únicamente con la información disponible.";
        if(dia.isBefore(hoy))mensaje+=" Es un día pasado; no es una recomendación de trabajo pendiente.";
        return respuesta("Meta diaria",mensaje,datos,List.of("¿Y para el 110%?","Solo tipo A","Solo tipo B","Ambos tipos","¿Cuánto me falta esta semana?","¿Cómo voy este mes?"),List.of(new Enlace("Abrir Marcaciones","/marcaciones")),false);
    }
}

