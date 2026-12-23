package com.sena.meciccolombia.mediccolombia.service;

import java.time.*;
import java.util.*;
import java.util.regex.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import static com.sena.meciccolombia.mediccolombia.service.AzoeLenguaje.*;
import static com.sena.meciccolombia.mediccolombia.service.AzoeService.*;

@Service @RequiredArgsConstructor
public class AzoeOperaciones {
    private final IRestauracionService restauraciones;
    private final AzoeEscrituras escrituras;
    private static final Pattern CAMBIO=Pattern.compile("^(?:cambia|cambiar|cambiale|gestiona|gestionar) (?:el )?estado(?: de (?:la )?restauracion)?(?: con)?(?: spv)? ([0-9]{4,50})(?: a (.+))?$");
    private static final Pattern REGISTRO=Pattern.compile("^(?:(?:registra|registrar)(?: la venta de)? (?:hoy )?|hoy (?:vendi|marque|se marco|se marcaron|vendimos) |se (?:marco|marcaron|vendieron) |vendi |marque )([0-9]{1,7})(?: marcaciones?)?(?: (?:de |del )?(?:tipo )?([ab]))?(?: hoy)?$");
    public static final class Flujo {
        String paso,tipo,token,comentario,objetivo;boolean observacionDefinida;Long usuario,idEstado;Instant vence;
        LocalDate fecha;int cantidad,a,b;
        AzoeLotes.Plan plan;
        AzoeEscrituras.Venta venta;
        AzoeEscrituras.Estado estado;
        List<com.sena.meciccolombia.mediccolombia.web.dto.response.RestauracionResumenDTO> opciones=List.of();
        void limpiar(){plan=null;observacionDefinida=false;paso=tipo=token=comentario=objetivo=null;usuario=idEstado=null;vence=null;fecha=null;cantidad=a=b=0;venta=null;estado=null;opciones=List.of();}
        void iniciar(String clase,Long uid){limpiar();tipo=clase;usuario=uid;vence=Instant.now().plusSeconds(300);}
    }
    private Respuesta r(String titulo,String mensaje,List<Dato> datos,List<Opcion> opciones,List<String> sugerencias,List<Enlace> enlaces){
        return new Respuesta(titulo,mensaje,datos,opciones,sugerencias,enlaces,false);
    }
    private Respuesta paso(String mensaje,String... sugerencias){return r("Operación · datos pendientes",mensaje,List.of(),List.of(),List.of(sugerencias),List.of());}
    private Respuesta aviso(String mensaje){return r("Operación no ejecutada",mensaje,List.of(),List.of(),List.of(),List.of());}
    private Respuesta cancelar(Flujo f,String mensaje){f.limpiar();return aviso(mensaje);}
    Respuesta anotar(Flujo f,AzoeAnotacion.Solicitud solicitud,Long uid){
        if(uid==null||solicitud==null||solicitud.spv()==null||!AzoeHotfix.spv(solicitud.spv()))return aviso("Indica el SPV exacto y la anotación.");
        String texto=solicitud.texto();
        if(texto==null||texto.isBlank()||texto.length()>250)return aviso("La anotación debe tener entre 1 y 250 caracteres.");
        f.iniciar("anotacion",uid);f.comentario=texto;
        String spv=solicitud.spv();
        var encontrados=spv.length()==4?restauraciones.buscarPorSufijoSpv(spv):restauraciones.buscarPorSpv(spv).stream().toList();
        if(encontrados.isEmpty())return cancelar(f,"No encontré ese SPV.");
        if(encontrados.size()>1){f.opciones=encontrados.stream().limit(10).toList();f.paso="elegir-anotacion";return opciones(f);}
        f.estado=escrituras.estado(encontrados.get(0).getId());return confirmar(f);
    }
    public Respuesta procesar(Flujo f,String original,Long usuario,LocalDate hoy,LocalDate elegida){
        return procesar(f,original,usuario,hoy,elegida,null);
    }
    Respuesta procesar(Flujo f,String original,Long usuario,LocalDate hoy,LocalDate elegida,AzoeContexto.Cambio contextual){
        String n=normalizar(original).replaceAll("[.,]+$","");
        if(f.paso!=null&&(!Objects.equals(f.usuario,usuario)||f.vence==null||!Instant.now().isBefore(f.vence)))return cancelar(f,"La operación caducó o cambió la sesión. Iníciala nuevamente.");
        if(n.matches("^(?:cancelar(?: operacion)?|cancela|no|no gracias|ya no|mejor no|adios)$")&&f.paso!=null&&!(f.plan!=null&&Set.of("obs","obs-rest","obs-extra","obs-ind","obs-select","obs-listo").contains(f.plan.paso)&&n.equals("no")))return cancelar(f,"Cancelé el borrador. No se modificó ningún registro.");
        var lotes=new AzoeLotes(restauraciones,escrituras);
        if(f.plan!=null)return lotes.continuar(f,original,usuario,hoy);
        if(f.paso==null&&contextual!=null&&(contextual.conflictoGuia()||contextual.guia()!=null||"garantia".equals(contextual.destino())||"devuelto taller".equals(AzoeLotes.aliasDestino(contextual.destino())))){
            var m=CAMBIO.matcher(n);
            return m.matches()?lotes.comenzarIndividual(f,m.group(1),contextual,usuario):aviso("Indica el SPV exacto antes de preparar el cambio.");
        }
        if(f.paso==null&&contextual==null){var nueva=lotes.comenzar(f,original,usuario,hoy);if(nueva!=null)return nueva;}
        if(f.paso!=null){
            if("confirmar".equals(f.paso)){
                if(!n.equals("confirmar "+f.token))return vistaPrevia(f);
                try{
                    // Consume antes de escribir: un segundo envío no repite la operación.
                    String tipo=f.tipo;var v=f.venta;var e=f.estado;int a=f.a,b=f.b;Long id=f.idEstado;String nombre=f.objetivo,obs=f.comentario;f.limpiar();
                    if("venta".equals(tipo)){if(!hoy.equals(v.fecha()))return aviso("Cambió el día. Inicia un registro de hoy; no se modificó ninguna marcación.");escrituras.guardarVenta(v,a,b,usuario);return r("Marcaciones guardadas","Registro diario actualizado: "+a+" tipo A y "+b+" tipo B. Actualiza la vista para consultar las cifras.",List.of(),List.of(),List.of("¿Cuánto vendí hoy?"),List.of(new Enlace("Abrir Marcaciones","/marcaciones"))).conCambio("marcaciones",List.of());}
                    if("anotacion".equals(tipo)){
                        escrituras.guardarAnotacion(e,obs,usuario);
                        return r("Anotación registrada","Se añadió la anotación al historial del SPV "+e.spv()+". El estado permanece en "+e.anterior()+".",List.of(),List.of(),List.of(),List.of(new Enlace("Abrir restauración","/restauraciones/"+e.id()))).conCambio("restauraciones",List.of(e.id()));
                    }
                    escrituras.guardarEstado(e,id,nombre,obs,usuario);
                    return r("Estado actualizado","El SPV "+e.spv()+" pasó de "+e.anterior()+" a "+nombre+". Se registró el cambio en el historial.",List.of(),List.of(),List.of(),List.of(new Enlace("Abrir restauración","/restauraciones/"+e.id()))).conCambio("restauraciones",List.of(e.id()));
                }catch(RuntimeException ex){f.limpiar();return aviso("No se pudo confirmar el cambio. Revisa el registro, los permisos y sus valores actuales antes de intentarlo nuevamente.");}
            }
            if("elegir-anotacion".equals(f.paso)){
                Integer num=opcion(n);if(num==null||num<1||num>f.opciones.size())return opciones(f);
                f.estado=escrituras.estado(f.opciones.get(num-1).getId());f.opciones=List.of();return confirmar(f);
            }
            if("elegir".equals(f.paso)){
                Integer num=opcion(n);if(num==null||num<1||num>f.opciones.size())return opciones(f);
                f.estado=escrituras.estado(f.opciones.get(num-1).getId());f.opciones=List.of();return solicitarEstado(f,f.objetivo);
            }
            if("estado".equals(f.paso)){
                var cambio=AzoeContexto.cambio("cambia su estado a "+original);
                if(cambio!=null&&(cambio.guia()!=null||cambio.conflictoGuia()||cambio.observacionDefinida())){
                    if(cambio.conflictoGuia())return cancelar(f,"Indica una sola guía.");
                    f.comentario=cambio.observacion();f.observacionDefinida=cambio.observacionDefinida();
                    if(cambio.guia()!=null){
                        var destino=restauraciones.estadosAzoe().stream().filter(e->normalizar(e.nombre()).equals(AzoeLotes.aliasDestino(cambio.destino()))).findFirst().orElse(null);
                        if(destino==null||!AzoeLotes.admiteGuia(destino.nombre()))return cancelar(f,"La guía solo se registra al cambiar a Garantía o Devuelto Taller.");
                        return lotes.continuarIndividual(f,destino.nombre(),cambio.guia());
                    }
                    return solicitarEstado(f,cambio.destino());
                }
                return solicitarEstado(f,n);
            }
            if("observacion".equals(f.paso)){
                if(n.matches("^(?:sin observacion|sin comentario|ninguna)$"))f.comentario=null;
                else if(n.startsWith("observacion ")||n.startsWith("comentario "))f.comentario=original.replaceFirst("(?iu)^\\s*(?:observaci[oó]n|comentario)\\s+","").trim();
                else return paso("Escribe «observación» seguida del texto, o «sin observación».", "Sin observación","Cancelar operación");
                if(f.comentario!=null&&(f.comentario.isBlank()||f.comentario.length()>250)){f.comentario=null;f.observacionDefinida=false;return paso("La observación debe tener entre 1 y 250 caracteres.");}
                f.observacionDefinida=true;return confirmar(f);
            }
            if("tipo".equals(f.paso)){
                if(!n.matches("^(?:tipo )?[ab]$"))return paso("¿Tipo A o B? Indica uno de los dos.","Tipo A","Tipo B","Cancelar operación");
                f.objetivo=n.endsWith("a")?"a":"b";return prepararVenta(f);
            }
            if("modo".equals(f.paso)){
                if(!n.matches("^(?:sumar|reemplazar)$"))return paso("Ya existe un registro. ¿Sumar al total o reemplazar solo la cantidad de ese tipo?","Sumar","Reemplazar","Cancelar operación");
                int cantidad=f.cantidad+(n.equals("sumar")?(f.objetivo.equals("a")?f.venta.a():f.venta.b()):0);
                if(cantidad>1000000)return cancelar(f,"Cantidad fuera del rango permitido.");
                f.a=f.objetivo.equals("a")?cantidad:f.venta.a();f.b=f.objetivo.equals("b")?cantidad:f.venta.b();return confirmar(f);
            }
        }
        if(n.startsWith("confirmar "))return aviso("No hay una operación vigente con esa confirmación.");
        Matcher m=CAMBIO.matcher(n);
        if(m.matches()){
            if(usuario==null)return aviso("Necesito una sesión válida.");
            f.iniciar("restauracion",usuario);
            String spv=m.group(1);if(spv.length()!=4&&!n.contains("spv")&&!n.contains("restauracion"))return cancelar(f,"Especifica SPV completo o cuatro cifras.");
            String destino=m.group(2);
            String obs=null;
            if(destino!=null){Matcher raw=Pattern.compile("(?iu)\\bcon (?:la )?(?:observaci[oó]n|comentario)(?: de)?\\s+(.+)$").matcher(original);if(raw.find()){obs=raw.group(1).trim().replaceAll("^[\"“]|[\"”]$","");destino=destino.replaceFirst("\\s+con (?:la )?(?:observacion|comentario).*$","");}}
            f.objetivo=destino;f.comentario=contextual==null?obs:contextual.observacion();
            f.observacionDefinida=contextual==null?obs!=null:contextual.observacionDefinida();
            var encontrados=(spv.length()==4?restauraciones.buscarPorSufijoSpv(spv):restauraciones.buscarPorSpv(spv).stream().toList());
            if(encontrados.isEmpty())return cancelar(f,"No encontré ese SPV.");
            if(encontrados.size()>1){f.opciones=encontrados.stream().limit(10).toList();f.paso="elegir";return opciones(f);}
            f.estado=escrituras.estado(encontrados.get(0).getId());return solicitarEstado(f,destino);
        }
        if(n.matches("^(?:cambia|cambiar|gestiona|gestionar).*(?:estado|restauracion).*"))return aviso("Usa: cambiar estado SPV 1234; o cambia estado de la restauración 1234 a tienda con la observación de producto recibido.");
        m=REGISTRO.matcher(n);
        if(m.matches()){
            if(usuario==null)return aviso("Necesito una sesión válida.");
            if(elegida!=null&&!elegida.equals(hoy))return aviso("Esta operación registra únicamente hoy. Para otra fecha utiliza el formulario.");
            int cantidad=Integer.parseInt(m.group(1));if(cantidad>1000000)return aviso("Cantidad fuera de rango.");
            f.iniciar("venta",usuario);f.fecha=hoy;f.cantidad=cantidad;f.objetivo=m.group(2);
            if(f.objetivo==null){f.paso="tipo";return paso("¿Las "+cantidad+" marcaciones de hoy son tipo A o B?","Tipo A","Tipo B","Cancelar operación");}
            return prepararVenta(f);
        }
        if(n.matches("^(?:registra|registrar|hoy vendi|hoy marque|se marco|se marcaron|vendi|marque).*")&&tiene(n,"marcacion\\w*"))return aviso("Usa: hoy vendí 15 marcaciones tipo A. Si no conoces el tipo, indícalo en el siguiente mensaje.");
        return null;
    }
    private Respuesta opciones(Flujo f){
        var opts=new ArrayList<Opcion>();for(int i=0;i<f.opciones.size();i++){var x=f.opciones.get(i);opts.add(new Opcion(i+1,x.getNumeroSpv()+" · "+x.getNombreCliente()+" · "+x.getEstadoActual(),String.valueOf(i+1)));}
        return r("Operación · elegir restauración","Coinciden varios SPV. Selecciona el registro exacto.",List.of(),opts,List.of("Cancelar operación"),List.of());
    }
    private Respuesta solicitarEstado(Flujo f,String destino){
        if(destino==null||destino.isBlank()){f.paso="estado";return paso("El SPV "+f.estado.spv()+" está en "+f.estado.anterior()+". ¿A qué estado quieres cambiarlo?","Tienda","Entregado","Cancelar operación");}
        String valor=destino.equals("entregada")?"entregado":AzoeLotes.aliasDestino(destino);
        var e=restauraciones.estadosAzoe().stream().filter(x->normalizar(x.nombre()).equals(valor)).findFirst().orElse(null);
        if(e==null){f.paso="estado";return paso("Indica un estado válido.","Tienda","Entregado","Cancelar operación");}
        if(!f.estado.fin()&&AzoeLotes.admiteGuia(e.nombre()))return new AzoeLotes(restauraciones,escrituras).continuarIndividual(f,e.nombre(),null);
        if(f.estado.fin()||!Set.of("Tienda","Entregado","Validación").contains(e.nombre())){
            var enlace=new Enlace("Gestionar restauración","/restauraciones/"+f.estado.id()+"/gestion");
            f.limpiar();return r("Usa gestión de restauraciones","Esta operación requiere el formulario de gestión individual (por ejemplo, fotografías, cierres finales o reaperturas).",List.of(),List.of(),List.of(),List.of(enlace));
        }
        if(e.nombre().equals(f.estado.anterior()))return cancelar(f,"La restauración ya está en ese estado.");
        f.objetivo=e.nombre();f.idEstado=e.id();
        if(!f.observacionDefinida){f.paso="observacion";return paso("¿Qué observación quieres registrar? Escribe «observación» seguida del texto o elige «Sin observación». No se adjuntarán fotos.","Sin observación","Cancelar operación");}
        if(f.comentario!=null&&(f.comentario.isBlank()||f.comentario.length()>250)){f.comentario=null;f.observacionDefinida=false;f.paso="observacion";return paso("La observación debe tener entre 1 y 250 caracteres. Escríbela de nuevo.");}
        return confirmar(f);
    }
    private Respuesta prepararVenta(Flujo f){
        f.venta=escrituras.venta(f.fecha);
        if(f.venta.id()!=null){f.paso="modo";return paso("Hoy ya hay "+f.venta.a()+" tipo A y "+f.venta.b()+" tipo B. ¿Sumar "+f.cantidad+" de tipo "+f.objetivo.toUpperCase(Locale.ROOT)+" o reemplazar únicamente ese tipo?","Sumar","Reemplazar","Cancelar operación");}
        f.a=f.objetivo.equals("a")?f.cantidad:0;f.b=f.objetivo.equals("b")?f.cantidad:0;return confirmar(f);
    }
    private Respuesta confirmar(Flujo f){
        f.paso="confirmar";f.token=UUID.randomUUID().toString().replace("-","");f.vence=Instant.now().plusSeconds(300);
        return vistaPrevia(f);
    }
    private Respuesta vistaPrevia(Flujo f){
        var datos=new ArrayList<Dato>();String msg;
        if("venta".equals(f.tipo)){
            datos.add(new Dato("Tienda y fecha",f.venta.tienda()+" · "+f.fecha));
            datos.add(new Dato("Anterior",f.venta.a()+" A / "+f.venta.b()+" B"));
            datos.add(new Dato("Nuevo total",f.a+" A / "+f.b+" B"));
            datos.add(new Dato("Venta",new MarcacionFormato().cop(f.a*f.venta.tarifaA()+f.b*f.venta.tarifaB())));
            msg="Confirma los totales del día. No se cambiará otro registro.";
        }else if("anotacion".equals(f.tipo)){
            datos.add(new Dato("SPV",f.estado.spv()));datos.add(new Dato("Estado actual (se conserva)",f.estado.anterior()));datos.add(new Dato("Anotación",f.comentario));
            msg="Confirma la anotación. Se registrará con tu usuario, sin cambiar el estado ni adjuntar fotos.";
        }else{
            datos.add(new Dato("SPV",f.estado.spv()));datos.add(new Dato("Cambio",f.estado.anterior()+" → "+f.objetivo));datos.add(new Dato("Observación",f.comentario==null?"Sin observación":f.comentario));
            msg="Confirma el cambio de estado. Se registrará con tu usuario. No se adjuntarán fotos.";
        }
        return r("Operación · confirmar",msg,datos,List.of(new Opcion(1,"Confirmar y guardar","confirmar "+f.token),new Opcion(2,"Cancelar","cancelar operacion")),List.of(),List.of());
    }
}
