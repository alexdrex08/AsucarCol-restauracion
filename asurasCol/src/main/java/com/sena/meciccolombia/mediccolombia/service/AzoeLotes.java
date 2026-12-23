package com.sena.meciccolombia.mediccolombia.service;
import java.time.*;
import java.util.*;
import java.util.regex.*;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import static com.sena.meciccolombia.mediccolombia.service.AzoeLenguaje.*;
import static com.sena.meciccolombia.mediccolombia.service.AzoeService.*;
/** Borrador por conversación. No escribe hasta recibir el token de la vista previa. */
final class AzoeLotes {
    private final IRestauracionService rest;
    private final AzoeEscrituras write;
    AzoeLotes(IRestauracionService rest,AzoeEscrituras write){this.rest=rest;this.write=write;}
    static final class Plan {
        String tipo,modulo="restauraciones",destino,token,paso,obs,scope,guiaComun;
        boolean obsDef,spvConfirmado,fisico,fechaPendiente,individual;
        Long estado;
        LocalDate desde,hasta;
        List<String> spvs=new ArrayList<>(),cols=new ArrayList<>();
        List<AzoeEscrituras.Estado> registros=new ArrayList<>();
        Map<String,String> excepciones=new LinkedHashMap<>(),guiasNuevas=new LinkedHashMap<>();
        Map<String,List<String>> guias=new LinkedHashMap<>();
        List<com.sena.meciccolombia.mediccolombia.web.dto.response.RestauracionResumenDTO> opciones=List.of();
        String ambiguo,obsSeleccion;
    }
    static final Pattern OBS=AzoeGuiaCompuesta.OBS;
    static final Pattern EX=Pattern.compile("(?iu)\\b(?:menos|excepto|salvo)\\s+(?:el\\s+)?(?:spv\\s+)?([0-9]{4,13})\\s+(?:con\\s+)?(?:observaci[oó]n(?:es)?|comentario)(?: de)?\\s+");
    static final Pattern NUM=Pattern.compile("(?<![0-9])(?:[0-9]{10,13}|[0-9]{4})(?![0-9])");
    static List<String> numeros(String s){
        var m=NUM.matcher(s.replaceAll("\\b\\d{4}-\\d{2}-\\d{2}\\b"," ").replaceAll("\\b\\d{1,2}/\\d{1,2}/\\d{4}\\b"," "));
        var v=new LinkedHashSet<String>();while(m.find())v.add(m.group());return new ArrayList<>(v);
    }
    static boolean exporta(String n){return tiene(n,"export\\w*|imprim\\w*|excel|xlsx|descarga\\w*|genera\\w* (?:un )?listado");}
    static boolean lote(String n){
        return tiene(n,"cambia\\w*|cambie\\w*|pasar|pasa|mueve|actualiza\\w*|modifica\\w*|poner|pon")&&tiene(n,"estado|spv|restauraci\\w*|garantia|tienda|validacion|entregado|taller|borrador")&&(numeros(n).size()>1||tiene(n,"lote|varios|varias|todos|todas")||(numeros(n).size()==1&&tiene(n,"garantia|sin observaciones|sin observacion")));
    }
    // Extract operation scope before interpreting notes. A quoted number or word in a
    // restoration observation is data, never a request to export or widen the operation.
    static String alcanceOperacion(String raw){
        var m=OBS.matcher(raw);
        String antes=normalizar(m.find()?raw.substring(0,m.start()):raw);
        if(tiene(antes,"cambia\\w*|cambie\\w*|pasar|pasa|mueve|actualiza\\w*|modifica\\w*|poner|pon|gestiona\\w*")&&
                tiene(antes,"estado|spv|restauraci\\w*|garantia|tienda|validacion|entregado|taller|borrador")){
            // Strip an explicit guide before identifying SPVs, even when it precedes the note.
            String comando=AzoeGuiaCompuesta.separar(raw).comando();
            m=OBS.matcher(comando);
            if(m.find())return normalizar(comando.substring(0,m.start()))+(normalizar(m.group()).startsWith("sin ")?" sin observacion":"");
            return normalizar(comando);
        }
        return normalizar(raw);
    }
    static boolean abreviado(String n){return numeros(n).size()>1&&tiene(n,"datos cliente|datos del cliente|fecha|tipo producto|tipo de producto|columnas|cabeceros|spv");}
    static List<String> columnas(String n,String modulo){
        var c=new LinkedHashSet<String>();
        if("marcaciones".equals(modulo)){
            if(tiene(n,"fecha|dia"))c.add("fecha");if(tiene(n,"tipo a|cantidad a|marcaciones a"))c.add("a");if(tiene(n,"tipo b|cantidad b|marcaciones b"))c.add("b");
            if(tiene(n,"total|servicios|cantidad total"))c.add("total");if(tiene(n,"venta\\w*|ingresos|valor"))c.add("venta");
            if(tiene(n,"tarifa a|tarifas"))c.add("tarifaA");if(tiene(n,"tarifa b|tarifas"))c.add("tarifaB");
        }else if("clientes".equals(modulo)){
            if(tiene(n,"nombre|cliente|datos cliente|datos del cliente"))c.add("cliente");
            if(tiene(n,"activo|estado"))c.add("activo");if(tiene(n,"telefono|telefonos"))c.add("telefono");if(tiene(n,"correo|correos"))c.add("correo");
        }else{
            if(tiene(n,"spv|codigo|numero de restauracion"))c.add("spv");
            if(tiene(n,"tipo (?:de )?producto|tipo (?:de )?restauracion|producto|articulo"))c.add("producto");
            if(tiene(n,"cliente|datos cliente|datos del cliente"))c.add("cliente");
            if(tiene(n,"fecha (?:de |en la que |en que )?(?:creacion|registro|generacion|registro inicial|se registro|se creo|se genero)|fecha inicial|fecha registrada"))c.add("creacion");
            if(tiene(n,"fecha (?:de )?llegada(?: a tienda)?|fecha en que llego"))c.add("llegada");
            if(tiene(n,"fecha (?:de )?entrega"))c.add("entrega");if(tiene(n,"fecha (?:de )?devolucion"))c.add("devolucion");
            if(tiene(n,"estado(?: actual)?"))c.add("estado");if(tiene(n,"guia"))c.add("guia");
            if(tiene(n,"responsable|registrado por|usuario"))c.add("responsable");
            if(tiene(n,"observaci\\w*"))c.add("observacion");if(tiene(n,"verificacion|cotejo|check"))c.add("verificacion");
        }return new ArrayList<>(c);
    }
    private Respuesta respuesta(String t,String m,List<Dato>d,List<Opcion>o,List<String>s,List<Enlace>e){return new Respuesta(t,m,d,o,s,e,false);}
    private Respuesta pregunta(String m,String... s){return respuesta("Operación · datos pendientes",m,List.of(),List.of(),List.of(s),List.of());}
    private Respuesta fin(AzoeOperaciones.Flujo f,String m){f.limpiar();return respuesta("Operación no ejecutada",m,List.of(),List.of(),List.of(),List.of());}
    Respuesta comenzar(AzoeOperaciones.Flujo f,String raw,Long uid,LocalDate hoy){
        String n=alcanceOperacion(raw);
        boolean guiaExplicita=AzoeGuiaCompuesta.separar(raw).guia()!=null&&
            tiene(n,"cambia\\w*|cambie\\w*|pasar|pasa|mueve|actualiza\\w*|modifica\\w*|poner|pon")&&
            tiene(n,"estado|spv|restauraci\\w*")&&!numeros(n).isEmpty();
        boolean esLote=lote(n)||guiaExplicita,exp=exporta(n)||(!esLote&&abreviado(n));
        if(exp&&esLote)return fin(f,"Solicita el cambio de estado y la exportación por separado. No se modificó ningún registro.");
        if(!exp&&!esLote)return null;
        if(uid==null)return fin(f,"Necesito una sesión válida.");
        f.iniciar(exp?"exportacion":"lote",uid);f.plan=new Plan();f.plan.tipo=f.tipo;f.paso="plan";
        return exp?iniciarExport(f,raw,hoy):iniciarLote(f,raw);
    }
    static boolean admiteGuia(String destino){return "Garantía".equals(destino)||"Devuelto Taller".equals(destino);}
    static String aliasDestino(String n){return n!=null&&n.matches("devuelto a taller|devolucion(?: a)? taller|devuelta(?: a)? taller")?"devuelto taller":n;}
    // A server-verified contextual SPV, with the note and guide already parsed separately.
    Respuesta comenzarIndividual(AzoeOperaciones.Flujo f,String codigo,AzoeContexto.Cambio cambio,Long uid){
        if(uid==null||!AzoeHotfix.spv(codigo))return fin(f,"Necesito una sesión y un SPV válidos.");
        if(cambio.conflictoGuia())return fin(f,"Hay más de una cláusula de guía. Indica una sola guía.");
        f.iniciar("lote",uid);f.plan=new Plan();f.plan.tipo=f.tipo;f.paso="plan";
        var p=f.plan;p.individual=true;p.spvs.add(codigo);p.destino=cambio.destino()==null?null:estado(cambio.destino());
        if(cambio.destino()!=null&&p.destino==null)return fin(f,"Indica un estado válido antes de continuar.");
        p.obsDef=cambio.observacionDefinida();p.obs=cambio.observacion();p.guiaComun=cambio.guia();
        return avanzarLote(f);
    }
    // Transfer an already selected single record, retaining its exact observed state and event.
    Respuesta continuarIndividual(AzoeOperaciones.Flujo f,String destino,String guia){
        var e=f.estado;var uid=f.usuario;boolean obsDef=f.observacionDefinida;String obs=f.comentario;
        f.iniciar("lote",uid);f.plan=new Plan();f.plan.tipo=f.tipo;f.paso="plan";
        var p=f.plan;p.individual=true;p.spvs.add(e.spv());p.registros.add(e);p.guias.put(e.spv(),write.guias(e.id()));
        p.destino=destino;p.obsDef=obsDef;p.obs=obs;p.guiaComun=guia;
        return avanzarLote(f);
    }
    private String estado(String n){
        String destino=aliasDestino(n);
        var encontrados=rest.estadosAzoe().stream().filter(e->nombreEn(destino,e.nombre())).toList();
        if(encontrados.size()==1)return encontrados.get(0).nombre();
        if(encontrados.size()>1)return null;
        if(tiene(n,"devuelto a taller|devolucion(?: a)? taller|devuelta(?: a)? taller"))return "Devuelto Taller";
        if(tiene(n,"entregadas|entregados"))return "Entregado";
        if(tiene(n,"borradores"))return "Borrador";
        return null;
    }
    private Respuesta iniciarExport(AzoeOperaciones.Flujo f,String raw,LocalDate hoy){
        Plan p=f.plan;String n=normalizar(raw);
        if(tiene(n,"marcaci\\w*|ventas")&&!tiene(n,"restauraci\\w*|spv"))p.modulo="marcaciones";
        if(tiene(n,"lista de clientes|listado de clientes|todos los clientes|export\\w* (?:los )?clientes")&&!tiene(n,"restauraci\\w*|spv"))p.modulo="clientes";
        // Separa el alcance de los cabeceros para que 'estado' como columna no sea filtro.
        var split=Pattern.compile("\\b(?:que solo muestre|que muestre|solo muestre|mostrando|con los datos|con datos|con columnas|columnas|cabeceros|que incluya|incluyendo|solo con|con el spv|con spv|con fecha|con nombre)\\b").matcher(n);
        String alcance=n,campos="";
        if(split.find()){alcance=n.substring(0,split.start());campos=n.substring(split.start());}
        else if(abreviado(n)){campos=n;alcance=n.replaceFirst("\\b(?:fecha|datos|tipo)\\b.*$","");}
        p.spvs=numeros(alcance);
        // No inferir un año como SPV si se pide un periodo.
        if(tiene(alcance,"mes|semana|ano|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|desde|hasta"))
            p.spvs.removeIf(x->x.matches("20[0-9]{2}|2100"));
        p.cols=columnas(campos,p.modulo);
        p.fechaPendiente="restauraciones".equals(p.modulo)&&tiene(campos,"fecha")&&p.cols.stream().noneMatch(Set.of("creacion","llegada","entrega","devolucion")::contains);
        if("marcaciones".equals(p.modulo)){
            p.scope="Marcaciones de la tienda configurada";p.spvs.clear();
            if(tiene(alcance,"asesor\\w*|presupuesto|cumplimiento|meta|promedio"))return fin(f,"El imprimible configurable contiene registros diarios. Para presupuesto, cumplimiento o asesores, utiliza los reportes completos de Marcaciones.");
            var per=AzoeRecuento.interpretar(alcance,hoy,null,f.usuario,List.of(),null,null);
            if(per.error()==null&&per.filtro()!=null&&!tiene(alcance,"desde|hasta")){p.desde=per.filtro().desde();p.hasta=per.filtro().hasta();}
            if(p.desde==null||p.hasta==null){p.paso="periodo";return pregunta("¿Qué periodo de marcaciones? Escribe «desde AAAA-MM-DD hasta AAAA-MM-DD».");}
        }else if("clientes".equals(p.modulo)){
            p.scope="Clientes activos";p.spvs.clear();
            if(tiene(n,"incompletos|incompleta|sin telefono|sin correo")){return fin(f,"El imprimible de clientes admite todos los clientes activos. Este filtro todavía no está disponible.");}
        }else{
            if(AzoeRecuento.personal(alcance)||tiene(alcance,"cliente (?:llamado|de nombre)|por cliente|por guia|con guia|sin guia|por tipo|tipo rest|por usuario|observaci\\w*|registradas por"))return fin(f,"Ese filtro aún no está disponible en imprimibles. Selecciona los SPV exactos o usa un estado y periodo de creación.");
            p.fisico=tiene(alcance,"inventario fisico|fisicamente en tienda|existencias fisicas|cotejo fisico");
            p.destino=estado(alcance);
            String alcanceFinal=alcance;
            long estadosMencionados=rest.estadosAzoe().stream().filter(e->nombreEn(alcanceFinal,e.nombre())).count();
            if(!p.fisico&&estadosMencionados>1){
                if(estadosMencionados==2&&tiene(alcance,"tienda")&&tiene(alcance,"validacion"))p.fisico=true;
                else {p.paso="alcance";return pregunta("¿Qué estado exacto quieres exportar? No ampliaré la selección sin tu confirmación.");}
            }
            if(p.fisico){p.destino=null;p.scope="Inventario físico: Tienda y Validación";}
            else if(p.destino!=null)p.scope="Estado "+p.destino;
            else if(!p.spvs.isEmpty())p.scope="SPV seleccionados";
            else if(tiene(alcance,"todas|todos|historico")&&!tiene(alcance,"estado|cliente\\w*|guia|tipo|observaci\\w*"))p.scope="Todos los estados";
            else if(tiene(alcance,"todos los estados"))p.scope="Todos los estados";
            if(tiene(alcance,"hoy|ayer|semana|mes|ano|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|desde|hasta")){
                // No confundir fecha de corte física con fecha de registro.
                if(!tiene(alcance,"creacion|registro|registrad\\w*|cread\\w*")){p.paso="periodo";return pregunta("¿El periodo corresponde a fecha de creación? Indica «creación desde AAAA-MM-DD hasta AAAA-MM-DD» o «sin periodo».");}
                var periodo=AzoeRecuento.interpretar(alcance,hoy,null,f.usuario,rest.estadosAzoe(),null,null);
                if(periodo.error()!=null||periodo.filtro()==null||tiene(alcance,"desde|hasta")){p.paso="periodo";return pregunta("Indica el rango de creación: «creación desde AAAA-MM-DD hasta AAAA-MM-DD» o «sin periodo».");}
                p.desde=periodo.filtro().desde();p.hasta=periodo.filtro().hasta();
            }
        }
        if(!p.spvs.isEmpty()&&!tiene(alcance,"spv|restauraci\\w*")){p.paso="spv-confirm";return pregunta("¿Estos números son SPV de restauración: "+String.join(", ",p.spvs)+"?","Son SPV","Cancelar operación");}
        return avanzarExport(f);
    }
    private Respuesta avanzarExport(AzoeOperaciones.Flujo f){
        Plan p=f.plan;
        if(p.spvs.size()>100)return fin(f,"Máximo 100 SPV por imprimible.");
        if(p.scope==null){p.paso="alcance";return pregunta("¿Qué restauraciones quieres exportar: todas, un estado, inventario físico o SPV específicos?","Tienda","Validación","Inventario físico","Todos los estados");}
        if(!p.spvs.isEmpty()&&!p.spvConfirmado){
            // Resolver cada código, sin sustituir uno ambiguo por otro.
            var completos=new ArrayList<String>();
            for(String s:p.spvs){var hits=s.length()==4?rest.buscarPorSufijoSpv(s):rest.buscarPorSpv(s).stream().toList();
                if(hits.isEmpty())return fin(f,"No encontré el SPV "+s+". Repite la solicitud sin omitir registros.");
                if(hits.size()>1){p.ambiguo=s;p.opciones=hits;p.paso="export-elegir";return opciones(p);}
                completos.add(hits.get(0).getNumeroSpv());
            }
            p.spvs=new ArrayList<>(new LinkedHashSet<>(completos));p.spvConfirmado=true;
        }
        if(p.fechaPendiente){p.paso="fecha";return pregunta("¿Qué fecha debe aparecer en la tabla?","Fecha de creación","Fecha de llegada","Fecha de entrega","Fecha de devolución");}
        if(p.cols.isEmpty()){p.paso="columnas";return pregunta("¿Qué columnas deseas? "+String.join(", ",ImpresionService.columnas(p.modulo).stream().map(ImpresionService.Columna::nombre).toList())+".",switch(p.modulo){case "marcaciones"->"Fecha, tipo A, tipo B, total, venta";case "clientes"->"Nombre del cliente, tiene teléfono, tiene correo";default->"SPV, tipo de producto, nombre del cliente, fecha de creación";});}
        p.cols=ImpresionService.validarColumnas(p.modulo,p.cols);
        if(p.destino!=null){var e=rest.estadosAzoe().stream().filter(x->x.nombre().equals(p.destino)).findFirst().orElse(null);if(e==null)return fin(f,"Estado no disponible.");p.estado=e.id();}
        String ruta="/exportaciones/xlsx?modulo="+p.modulo;
        for(String c:p.cols)ruta+="&columnas="+c;
        if(p.estado!=null)ruta+="&estado="+p.estado;if(p.fisico)ruta+="&fisico=true";
        if(!p.spvs.isEmpty())ruta+="&spv="+URLEncoder.encode(String.join(",",p.spvs),StandardCharsets.UTF_8);
        if(p.desde!=null)ruta+="&desde="+p.desde;if(p.hasta!=null)ruta+="&hasta="+p.hasta;
        var datos=new ArrayList<Dato>();datos.add(new Dato("Alcance",p.scope));
        if(!p.spvs.isEmpty())datos.add(new Dato("SPV",String.join(", ",p.spvs)));
        if(p.desde!=null||p.hasta!=null)datos.add(new Dato("Periodo de creación",Objects.toString(p.desde,"Sin inicio")+" — "+Objects.toString(p.hasta,"Sin fin")));
        datos.add(new Dato("Columnas",String.join(", ",p.cols.stream().map(c->ImpresionService.columnas(p.modulo).stream().filter(x->x.id().equals(c)).findFirst().orElseThrow().nombre()).toList())));
        f.limpiar();return respuesta("Imprimible preparado","Descarga el Excel con los registros vigentes al momento de abrir el enlace. Incluye únicamente las columnas indicadas.",datos,List.of(),List.of(),List.of(new Enlace("Descargar Excel",ruta)));
    }
    private Respuesta iniciarLote(AzoeOperaciones.Flujo f,String raw){
        Plan p=f.plan;
        var partes=AzoeGuiaCompuesta.separar(raw);
        if(partes.conflicto())return fin(f,"Hay más de una cláusula de guía. Indica una guía común o usa el paso de guías individuales.");
        p.guiaComun=partes.guia();raw=partes.comando();
        var obs=OBS.matcher(raw);String comando=raw;
        if(obs.find()){comando=raw.substring(0,obs.start());p.obsDef=true;String marca=normalizar(obs.group());if(marca.startsWith("sin "))p.obs=null;else{String texto=raw.substring(obs.end());var ex=EX.matcher(texto);if(!texto.stripLeading().startsWith("\"")&&!texto.stripLeading().startsWith("“")&&ex.find()){p.obs=limpiarTexto(texto.substring(0,ex.start()));String spv=ex.group(1);int inicio=ex.end();while(true){if(ex.find()){p.excepciones.put(spv,limpiarTexto(texto.substring(inicio,ex.start())));spv=ex.group(1);inicio=ex.end();}else{p.excepciones.put(spv,limpiarTexto(texto.substring(inicio)));break;}}}else p.obs=limpiarTexto(texto);}}
        if(p.guiaComun!=null&&!p.excepciones.isEmpty())return fin(f,"Aclara si la guía es común o individual. Indica la guía en el paso específico después de las observaciones.");
        p.spvs=numeros(comando);p.destino=estado(normalizar(comando));
        if(p.spvs.isEmpty()){p.paso="spvs";return pregunta("Indica los SPV completos o sus últimos cuatro dígitos, separados por coma o espacio.");}
        if(!tiene(normalizar(comando),"spv|restauraci\\w*")){p.paso="spv-confirm";return pregunta("¿Confirmas que "+String.join(", ",p.spvs)+" son SPV?","Son SPV","Cancelar operación");}
        return avanzarLote(f);
    }
    private static String limpiarTexto(String s){return s.trim().replaceAll("^[\\\"“]|[\\\"”]$","").trim();}
    private Respuesta opciones(Plan p){
        var o=new ArrayList<Opcion>();for(int i=0;i<p.opciones.size();i++){var x=p.opciones.get(i);o.add(new Opcion(i+1,x.getNumeroSpv()+" · "+x.getNombreCliente()+" · "+x.getEstadoActual(),String.valueOf(i+1)));}
        return respuesta("Operación · elegir restauración","El SPV "+p.ambiguo+" coincide con varios registros. Selecciona el correcto.",List.of(),o,List.of("Cancelar operación"),List.of());
    }
    private Respuesta avanzarLote(AzoeOperaciones.Flujo f){
        Plan p=f.plan;
        if(p.spvs.size()>50)return fin(f,"Máximo 50 SPV por lote.");
        if(p.spvs.isEmpty())return fin(f,"No hay SPV seleccionados.");
        if(p.registros.isEmpty()){
            var registros=new ArrayList<AzoeEscrituras.Estado>();
            for(String s:p.spvs){var hits=s.length()==4?rest.buscarPorSufijoSpv(s):rest.buscarPorSpv(s).stream().toList();
                if(hits.isEmpty())return fin(f,"No encontré el SPV "+s+". No se modificó ninguno.");
                if(hits.size()>1){p.ambiguo=s;p.opciones=hits;p.paso="lote-elegir";return opciones(p);}
                var e=write.estado(hits.get(0).getId());if(e.fin())return fin(f,"El SPV "+e.spv()+" es final. Gestiona la reapertura en el formulario.");
                if(registros.stream().noneMatch(x->Objects.equals(x.id(),e.id())))registros.add(e);
            }p.registros=registros;
            for(var e:registros)p.guias.put(e.spv(),write.guias(e.id()));
        }
        if(p.destino==null){p.paso="destino";return pregunta("¿A qué estado quieres cambiar los "+p.registros.size()+" SPV?","Garantía","Tienda","Validación","Entregado","Devuelto Taller","Borrador");}
        if(p.guiaComun!=null&&!admiteGuia(p.destino))return fin(f,"La guía solo se registra al cambiar a Garantía o Devuelto Taller. No se modificó ningún registro.");
        if(p.registros.stream().anyMatch(AzoeEscrituras.Estado::fin))return fin(f,"Una restauración final requiere gestión individual en el formulario.");
        if(!Set.of("Tienda","Entregado","Garantía","Validación","Devuelto Taller","Borrador").contains(p.destino))return fin(f,"Ese destino requiere gestión individual en el formulario (cierre, abandono o reapertura).");
        var dest=rest.estadosAzoe().stream().filter(x->x.nombre().equals(p.destino)).findFirst().orElse(null);if(dest==null)return fin(f,"Estado no configurado.");p.estado=dest.id();
        for(var e:p.registros){
            if(e.anterior().equals(p.destino))return fin(f,"El SPV "+e.spv()+" ya está en "+p.destino+". Corrige la selección.");
            if("Validación".equals(e.anterior())&&!Set.of("Tienda","Garantía","Devuelto Taller").contains(p.destino))return fin(f,"El SPV "+e.spv()+" requiere resolver Validación primero.");
        }
        if(!p.obsDef){p.paso="obs";return elegirModoObservaciones(p,false);}
        if(p.obs!=null&&(p.obs.isBlank()||p.obs.length()>250)){p.obsDef=false;p.obs=null;p.paso="obs";return elegirModoObservaciones(p,false);}
        for(var entry:p.excepciones.entrySet()){
            if(p.registros.stream().filter(e->e.spv().equals(entry.getKey())||e.spv().endsWith(entry.getKey())).count()!=1)return fin(f,"La excepción "+entry.getKey()+" no identifica exactamente un SPV del lote.");
            if(entry.getValue()!=null&&(entry.getValue().isBlank()||entry.getValue().length()>250))return fin(f,"Observación individual inválida.");
        }
        if(p.guiaComun!=null){
            if(!admiteGuia(p.destino))return fin(f,"La guía en este flujo solo se registra al cambiar a Garantía o Devuelto Taller.");
            // Never replace an existing guide or silently ignore a different requested guide.
            if(p.registros.stream().anyMatch(e->!p.guias.get(e.spv()).isEmpty()&&!p.guias.get(e.spv()).contains(p.guiaComun)))
                return fin(f,"Algún SPV ya tiene una guía diferente. Revísala en gestión individual; no se modificó ninguno.");
            for(var e:p.registros)if(p.guias.get(e.spv()).isEmpty())p.guiasNuevas.put(e.spv(),p.guiaComun);
        }
        if("Garantía".equals(p.destino)){
            var faltan=p.registros.stream().filter(e->p.guias.get(e.spv()).isEmpty()&&!p.guiasNuevas.containsKey(e.spv())).map(AzoeEscrituras.Estado::spv).toList();
            if(!faltan.isEmpty()){p.paso="guia";return pregunta("Falta guía para "+String.join(", ",faltan)+". Indica «guía NUMERO» para todos los pendientes o «guía SPV NUMERO» para uno. Transportadora actual: Coordinadora. Si necesitas adjuntar fotos, cancela y usa gestión individual.","Cancelar operación");}
        }
        p.paso="confirmar";p.token=UUID.randomUUID().toString().replace("-","");f.vence=Instant.now().plusSeconds(300);
        return preguntaConfirmacion(p);
    }
    private List<AzoeEscrituras.Estado> pendientesObs(Plan p){
        return p.registros.stream().filter(e->p.excepciones.keySet().stream().noneMatch(k->e.spv().equals(k)||e.spv().endsWith(k))).toList();
    }
    private Respuesta tarjetas(String titulo,String mensaje,List<Opcion> opciones){
        return respuesta(titulo,mensaje,List.of(),opciones,List.of(),List.of());
    }
    private Respuesta elegirModoObservaciones(Plan p,boolean restantes){
        var opciones=new ArrayList<Opcion>();
        opciones.add(new Opcion(1,"Sin observaciones","sin observaciones"));
        opciones.add(new Opcion(2,"Observación común","observacion comun"));
        opciones.add(new Opcion(3,restantes?"Otra específica":"Observación específica","observacion especifica"));
        if(restantes&&p.obsDef)opciones.add(new Opcion(opciones.size()+1,p.obs==null?"Mantener sin observación":"Mantener observación común","mantener observacion"));
        opciones.add(new Opcion(opciones.size()+1,"Cancelar operación","cancelar operacion"));
        return tarjetas("Operación · observaciones",restantes?"Observación específica anotada. Quedan "+pendientesObs(p).size()+" SPV sin una observación individual. ¿Cómo quieres tratar los restantes?":"¿Deseas una observación común, ninguna, o una específica para uno o varios SPV?",opciones);
    }
    private Respuesta elegirSpvObservacion(Plan p){
        var opciones=new ArrayList<Opcion>();
        for(var e:pendientesObs(p))opciones.add(new Opcion(opciones.size()+1,"SPV "+e.spv()+" · "+e.anterior(),"observacion spv "+e.spv()));
        if(p.obsDef||pendientesObs(p).isEmpty())opciones.add(new Opcion(opciones.size()+1,"Listo","listo"));
        opciones.add(new Opcion(opciones.size()+1,"Cancelar operación","cancelar operacion"));
        p.paso="obs-select";
        return tarjetas("Operación · elegir SPV para observación","Selecciona la restauración que tendrá una observación diferente, o escribe «SPV 1234 observación texto».",opciones);
    }
    private Respuesta terminarObservaciones(Plan p){
        p.paso="obs-listo";
        var opciones=new ArrayList<Opcion>();
        opciones.add(new Opcion(1,"Listo · revisar cambios","listo"));
        if(!pendientesObs(p).isEmpty())opciones.add(new Opcion(opciones.size()+1,"Añadir observación específica","observacion especifica"));
        opciones.add(new Opcion(opciones.size()+1,"Cancelar operación","cancelar operacion"));
        var datos=new ArrayList<Dato>();for(var e:p.registros)datos.add(new Dato(e.spv(),Objects.toString(observacion(p,e.spv()),"Sin observación")));
        return respuesta("Operación · observaciones listas","Revisa las observaciones. Pulsa Listo para comprobar los requisitos restantes y preparar la confirmación; aún no se guardará nada.",datos,opciones,List.of(),List.of());
    }
    private Respuesta despuesEspecifica(Plan p){
        if(pendientesObs(p).isEmpty()){p.obsDef=true;return terminarObservaciones(p);}
        p.paso="obs-rest";return elegirModoObservaciones(p,true);
    }
    private AzoeEscrituras.Estado identificarObs(Plan p,String codigo){
        var hits=p.registros.stream().filter(e->e.spv().equals(codigo)||e.spv().endsWith(codigo)).toList();
        return hits.size()==1?hits.get(0):null;
    }
    private Respuesta guardarEspecifica(Plan p,String codigo,String texto){
        var e=identificarObs(p,codigo);
        if(e==null)return pregunta("Ese SPV no identifica un registro único del lote. Usa el código completo.");
        String obs=limpiarTexto(texto);
        if(normalizar(obs).matches("sin observaci\\w*|sin comentarios?|ninguna"))obs=null;
        if(obs!=null&&(obs.isBlank()||obs.length()>250))return pregunta("La observación debe tener entre 1 y 250 caracteres. Inténtalo nuevamente.");
        p.excepciones.keySet().removeIf(k->e.spv().equals(k)||e.spv().endsWith(k));
        p.excepciones.put(e.spv(),obs);p.obsSeleccion=null;
        return despuesEspecifica(p);
    }
    private static final Pattern OBS_DIRECTA=Pattern.compile("(?iu)^(?:spv\\s+)?([0-9]{4,13})\\s+(?:con\\s+)?(?:observaci[oó]n(?: de)?\\s+)(.+)$");
    private Respuesta preguntaConfirmacion(Plan p){
        if(p.individual){var e=p.registros.get(0);var datos=new ArrayList<Dato>();datos.add(new Dato("SPV",e.spv()));datos.add(new Dato("Cambio",e.anterior()+" → "+p.destino));datos.add(new Dato("Observación",Objects.toString(observacion(p,e.spv()),"Sin observación")));
            if(admiteGuia(p.destino))datos.add(new Dato("Guía",Objects.toString(p.guiasNuevas.get(e.spv()),p.guias.get(e.spv()).isEmpty()?"Sin guía":String.join(", ",p.guias.get(e.spv())))));
            return respuesta("Operación · confirmar","Confirma el cambio de estado. Se registrará con tu usuario. No se adjuntarán fotos.",datos,List.of(new Opcion(1,"Confirmar y guardar","confirmar "+p.token),new Opcion(2,"Cancelar","cancelar operacion")),List.of(),List.of());}
        var d=new ArrayList<Dato>();for(var e:p.registros){String o=observacion(p,e.spv());d.add(new Dato(e.spv(),e.anterior()+" → "+p.destino+" · "+(o==null?"Sin observación":o)+(admiteGuia(p.destino)&&(p.guiasNuevas.containsKey(e.spv())||!p.guias.get(e.spv()).isEmpty())?" · Guía: "+(p.guiasNuevas.containsKey(e.spv())?p.guiasNuevas.get(e.spv()):String.join(", ",p.guias.get(e.spv()))):"")));}
        return respuesta("Operación · confirmar","Confirma "+p.registros.size()+" cambios. Se guardarán juntos o ninguno. No se adjuntarán fotos; si son necesarias, cancela y usa gestión individual.",d,List.of(new Opcion(1,"Confirmar y guardar","confirmar "+p.token),new Opcion(2,"Cancelar","cancelar operacion")),List.of(),List.of());
    }
    private static String observacion(Plan p,String spv){for(var e:p.excepciones.entrySet())if(spv.equals(e.getKey())||spv.endsWith(e.getKey()))return e.getValue();return p.obs;}
    Respuesta continuar(AzoeOperaciones.Flujo f,String raw,Long uid,LocalDate hoy){
        Plan p=f.plan;String n=normalizar(raw);if(p==null)return fin(f,"No hay borrador.");
        if("confirmar".equals(p.paso)){
            if(!n.equals("confirmar "+p.token))return preguntaConfirmacion(p);
            var filas=p.registros.stream().map(e->new AzoeEscrituras.FilaLote(e,p.guias.get(e.spv()),observacion(p,e.spv()),p.guiasNuevas.get(e.spv()))).toList();Long dest=p.estado;String nombre=p.destino;boolean individual=p.individual;f.limpiar();
            try{write.guardarLote(filas,dest,nombre,uid);return respuesta(individual?"Estado actualizado":"Lote actualizado",filas.size()+" restauraciones pasaron a "+nombre+". Historial registrado por cada SPV.",List.of(),List.of(),List.of(),List.of()).conCambio("restauraciones",filas.stream().map(x->x.estado().id()).toList());}
            catch(RuntimeException e){return fin(f,"No se guardó el lote. Algún registro, guía, permiso o regla cambió; revisa y vuelve a iniciar.");}
        }
        if("spv-confirm".equals(p.paso)){
            if(!n.matches("^(?:son spv|si|si son spv|correcto|confirmo)$"))return pregunta("Confirma que son SPV o cancela.","Son SPV","Cancelar operación");
            return "lote".equals(p.tipo)?avanzarLote(f):avanzarExport(f);
        }
        if(p.paso!=null&&p.paso.endsWith("-elegir")){
            Integer i=opcion(n);if(i==null||i<1||i>p.opciones.size())return opciones(p);
            String elegido=p.opciones.get(i-1).getNumeroSpv();Collections.replaceAll(p.spvs,p.ambiguo,elegido);
            p.opciones=List.of();p.ambiguo=null;return "lote".equals(p.tipo)?avanzarLote(f):avanzarExport(f);
        }
        if("exportacion".equals(p.tipo)){
            switch(p.paso){
                case "alcance" -> {p.destino=estado(n);p.fisico=tiene(n,"inventario fisico");var nuevos=numeros(n);if(!nuevos.isEmpty()){p.spvs=nuevos;p.spvConfirmado=false;}if(p.fisico)p.destino=null;p.scope=p.fisico?"Inventario físico: Tienda y Validación":p.destino!=null?"Estado "+p.destino:!p.spvs.isEmpty()?"SPV seleccionados":tiene(n,"todos|todas")?"Todos los estados":null;}
                case "fecha" -> {var c=columnas(n,p.modulo);var fs=c.stream().filter(Set.of("creacion","llegada","entrega","devolucion")::contains).toList();if(fs.isEmpty())return pregunta("Indica creación, llegada, entrega o devolución con la palabra fecha.");p.cols.addAll(fs);p.fechaPendiente=false;}
                case "columnas" -> {p.cols=columnas(n,p.modulo);p.fechaPendiente="restauraciones".equals(p.modulo)&&tiene(n,"fecha")&&p.cols.stream().noneMatch(Set.of("creacion","llegada","entrega","devolucion")::contains);}
                case "periodo" -> {if(n.equals("sin periodo")&&"marcaciones".equals(p.modulo))return pregunta("Marcaciones necesita un rango de fechas.");if(!n.equals("sin periodo")){var m=Pattern.compile("^(?:creacion )?desde (\\d{4}-\\d{2}-\\d{2}) hasta (\\d{4}-\\d{2}-\\d{2})$").matcher(n);if(!m.matches())return pregunta("Escribe «creación desde AAAA-MM-DD hasta AAAA-MM-DD» o «sin periodo».");try{p.desde=LocalDate.parse(m.group(1));p.hasta=LocalDate.parse(m.group(2));if(p.desde.isAfter(p.hasta))throw new IllegalArgumentException();}catch(RuntimeException e){return pregunta("Fechas inválidas. Corrige el rango.");}}}
                default -> {return fin(f,"No pude interpretar el borrador.");}
            }return avanzarExport(f);
        }
        switch(p.paso){
            case "spvs" -> {p.spvs=numeros(raw);if(p.spvs.isEmpty())return pregunta("Indica los SPV.");}
            case "destino" -> {
                var partes=AzoeGuiaCompuesta.separar(raw);
                if(partes.conflicto()||(p.guiaComun!=null&&partes.guia()!=null))return fin(f,"Indica una sola guía.");
                if(partes.guia()!=null)p.guiaComun=partes.guia();
                p.destino=estado(normalizar(partes.comando()));
            }
            case "obs","obs-rest","obs-extra","obs-ind","obs-select","obs-listo" -> {
                boolean restante="obs-rest".equals(p.paso);
                // Typed commands and selectable cards use the same server-side resolver.
                var directa=OBS_DIRECTA.matcher(raw.trim());
                if(directa.matches())return guardarEspecifica(p,directa.group(1),directa.group(2));
                var seleccion=Pattern.compile("^(?:observacion )?(?:spv )?([0-9]{4,13})$").matcher(n);
                if(seleccion.matches()){
                    var e=identificarObs(p,seleccion.group(1));
                    if(e==null)return elegirSpvObservacion(p);
                    p.obsSeleccion=e.spv();p.paso="obs-text";
                    return pregunta("Escribe la observación del SPV "+e.spv()+". Puedes escribir «sin observaciones» si no necesita ninguna.");
                }
                if(n.matches("sin observaci\\w*|sin comentarios?|ninguna|no")){
                    p.obs=null;p.obsDef=true;return terminarObservaciones(p);
                }
                if(n.matches("observacion comun|comun")){
                    p.paso="obs-comun";return pregunta("Escribe la observación común para los SPV restantes.");
                }
                if(n.matches("observaciones individuales|observacion individual|observacion especifica|especifica|otra especifica|otra observacion|individual")){
                    if(pendientesObs(p).isEmpty())return terminarObservaciones(p);
                    return elegirSpvObservacion(p);
                }
                if(n.equals("mantener observacion")&&p.obsDef)return terminarObservaciones(p);
                if(n.equals("listo")){
                    if(!p.obsDef&&!pendientesObs(p).isEmpty()){p.paso=p.excepciones.isEmpty()?"obs":"obs-rest";return elegirModoObservaciones(p,!p.excepciones.isEmpty());}
                    p.obsDef=true;break;
                }
                var m=OBS.matcher(raw);
                if(m.find()&&!normalizar(m.group()).startsWith("sin ")){
                    String texto=limpiarTexto(raw.substring(m.end()));
                    if(texto.isBlank()||texto.length()>250)return pregunta("Escribe una observación de 1 a 250 caracteres.");
                    p.obs=texto;p.obsDef=true;return elegirSpvObservacion(p);
                }
                if("obs-select".equals(p.paso)||"obs-extra".equals(p.paso)||"obs-ind".equals(p.paso))return elegirSpvObservacion(p);
                if("obs-listo".equals(p.paso))return terminarObservaciones(p);
                return elegirModoObservaciones(p,restante);
            }
            case "obs-comun" -> {
                String texto=limpiarTexto(raw);
                if(texto.isBlank()||texto.length()>250)return pregunta("La observación debe tener entre 1 y 250 caracteres.");
                p.obs=texto;p.obsDef=true;return elegirSpvObservacion(p);
            }
            case "obs-text" -> {return guardarEspecifica(p,p.obsSeleccion,raw);}
            case "guia" -> {
                var m=Pattern.compile("(?iu)^gu[ií]a\\s+(?:([0-9]{4,13})\\s+)?([A-Za-z0-9-]{1,50})$").matcher(raw.trim());if(!m.matches())return pregunta("Indica «guía NUMERO» o «guía SPV NUMERO».");
                var pendientes=p.registros.stream().filter(e->p.guias.get(e.spv()).isEmpty()&&!p.guiasNuevas.containsKey(e.spv())&&(m.group(1)==null||e.spv().endsWith(m.group(1)))).toList();
                if(pendientes.isEmpty()||m.group(1)!=null&&pendientes.size()!=1)return pregunta("El SPV no identifica un pendiente único.");for(var e:pendientes)p.guiasNuevas.put(e.spv(),m.group(2));
            }
            default -> {return fin(f,"No pude interpretar el borrador.");}
        }return avanzarLote(f);
    }
}

