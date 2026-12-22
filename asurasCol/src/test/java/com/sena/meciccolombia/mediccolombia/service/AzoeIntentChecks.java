package com.sena.meciccolombia.mediccolombia.service;

import static com.sena.meciccolombia.mediccolombia.service.AzoeIntent.Kind.*;

final class AzoeIntentChecks {
    private int count;
    private void check(boolean value, String label) {
        if (!value) throw new AssertionError(label);
        count++;
    }
    private void classified(String text, boolean prompt, AzoeIntent.Kind kind, String value) {
        var r=AzoeIntent.classify(text,prompt);
        check(r!=null && r.kind()==kind,text+" expected "+kind+" got "+r);
        check(r.value().equals(value),"value for "+text);
    }
    int run() {
        for(String s:new String[]{"Restauraciones Héctor","restauraciones de hector","restauraciones del cliente Hector","Muéstrame las restauraciones de Héctor","¿Ver las restauraciones de Héctor?"})
            classified(s,false,CLIENT_RESTORATIONS,"hector");
        classified("restauraciones de Héctor Reyes",false,CLIENT_RESTORATIONS,"hector reyes");
        classified("¿Cuántas restauraciones de Héctor?",false,CLIENT_COUNT,"hector");
        classified("Cantidad de restauraciones del cliente Héctor",false,CLIENT_COUNT,"hector");
        for(String s:new String[]{"cliente Héctor","Buscar cliente Héctor","consulta el cliente llamado Héctor","cliente por nombre Héctor"})
            classified(s,false,CLIENT_NAME,"hector");
        classified("Héctor",true,CLIENT_NAME,"hector");
        classified("Héc",true,CLIENT_NAME,"hec");
        classified("María-José O’Connor",true,CLIENT_NAME,"maria-jose o'connor");
        for(String s:new String[]{"cliente H","cliente Héctor hoy","restauraciones Hector y cambia estado","cliente Héctor <script>","cliente Héctor correo"})
            classified(s,false,CLARIFY_NAME,"");
        for(String s:new String[]{"SPV 0001","PSV 0001","consulta el SPV 0001","SPV: 0001"})
            classified(s,false,SPV,"0001");
        classified("SPV 5394000002790",false,SPV,"5394000002790");
        classified("Cédula 00001234",false,DOCUMENT,"00001234");
        for(String s:new String[]{"SPV 12345","SPV 2026-12-21","PSV 12/12/2026","SPV 2790.1","documento 123","documento 12-34","SPV 12345678901234","SPV 0001 0002","¿Quién registró SPV 2026-12-21?","restauración 2026/12/21"})
            check(AzoeIntent.classify(s,false).kind()==INVALID_IDENTIFIER,s);
        for(String s:new String[]{"Hector","restauraciones de hoy","cuantas restauraciones de este mes","restauraciones en tienda","restauraciones con observacion","restauraciones mas reciente","restauraciones de todos los usuarios","cuantas restauraciones he subido hoy","muestrame las restauraciones","cambia estado SPV 0001 a tienda con observación Literal","ubica SPV 2790 y cambia estado a tienda","SPV 2790 historial","buscar cliente por nombre","¿Cuándo llegó a tienda la restauración de Juancho Pérez?","cliente 123456","vamos a clientes"})
            check(AzoeIntent.classify(s,false)==null,"legacy "+s);
        for(String name:new String[]{"Héctor Reyes","HECTOR REYES","Juan Héctor Reyes","Héctor Alejandro Reyes"})
            check(AzoeIntent.matchesName("hec reyes",name),name);
        check(AzoeIntent.matchesName("maria jose","María-José Reyes"),"hyphen");
        check(AzoeIntent.matchesName("hector","Héctor Reyes"),"single");
        check(!AzoeIntent.matchesName("hector reyes","Reyes Héctor"),"order");
        check(!AzoeIntent.matchesName("he","Héctor Reyes"),"short prefix");
        check(!AzoeIntent.matchesName("hector hector","Héctor Reyes"),"repeat");
        check(!AzoeIntent.matchesName("hector","Juan Reyes"),"different");
        check(!AzoeIntent.matchesName("","Héctor"),"empty");
        check(!AzoeIntent.matchesName("hector",null),"null");
        check(!AzoeIntent.classify("cliente Héctor",false).toString().contains("hector"),"redacted diagnostic");
        for(String q:new String[]{"¿Cuántas restauraciones tiene?","cuantas restauraciones tiene","¿Y cuántas restauraciones tiene?","cuantas restauraciones tiene este cliente","cantidad de restauraciones del cliente","cuantas restauraciones de este cliente"}){
            check(AzoeIntent.clientCountFollowup(q),"contextual count "+q);
            check(AzoeIntent.classify(q,false)==null,"not a new name "+q);
            check(AzoeIntent.classify(q,true)==null,"not a name even in prompt "+q);
        }
        check(!AzoeIntent.clientCountFollowup("cuantas restauraciones de Hector"),"explicit new name");
        check(!AzoeIntent.clientCountFollowup("cuantas restauraciones de hoy"),"global period");
        check(!AzoeIntent.clientCountFollowup("cliente Tiene"),"explicit client name");
        for(String q:new String[]{"Gómez","Héctor","ubica Hector","localiza Héctor Reyes","María-José"})
            check(AzoeIntent.possibleName(q)!=null,"ambiguous name "+q);
        for(String q:new String[]{"SPV","PSV","ventas","historial","detalle","hoy","hola","ayuda","1234","ubica 1234","ubica SPV 1234","ubica Hector y cambia estado","ubica cliente Hector","ubica el cliente","clientes","vamos a clientes","Juancho Perez","primera","confirmar","contacto"})
            check(AzoeIntent.possibleName(q)==null,"not a name hypothesis "+q);
        for(String q:new String[]{"ubica","restauraciones de","cuantas restauraciones del cliente","cliente","vamos a","abre"})
            check(AzoeIntent.incomplete(q)!=null,"incomplete "+q);
        for(String q:new String[]{"ubica SPV 1234","cliente Gomez","vamos a clientes","abre historial","restauraciones de Hector"})
            check(AzoeIntent.incomplete(q)==null,"complete "+q);
        // Exact candidate, not merely a non-null hypothesis: the personal preposition is not a name token.
        for(String q:new String[]{"ubica a Ana Gómez","Ubica Ana Gomez","¿Ubícame a Ana Gómez?","localiza a Ana Gómez","localizar a Ana Gómez","ubicar a Ana Gómez"}){
            check("ana gomez".equals(AzoeIntent.possibleName(q)),"canonical name for "+q);
            check(AzoeIntent.matchesName(AzoeIntent.possibleName(q),"Ana Gómez"),"locate matches registered customer");
            check(AzoeIntent.classify(q,true)==null,"new command not stored as literal name");
        }
        check("hector".equals(AzoeIntent.possibleName("ubica a Héctor")),"partial name with personal a");
        check("ana maria".equals(AzoeIntent.possibleName("ubica a Ana María")),"preserve compound name");
        check("ana gomez".equals(AzoeIntent.possibleName("ubica  a  Ana Gómez")),"multiple spaces");
        check(AzoeIntent.possibleName("ubica a SPV 1234")==null,"not a name");
        check(AzoeIntent.possibleName("ubica a Ana Gómez y cambia estado")==null,"not a read");
        check(AzoeIntent.possibleName("ubica a clientes")==null,"not a name");
        check(AzoeIntent.incomplete("ubica a")!=null,"unfinished location");
        check(AzoeIntent.incomplete("ubica al cliente")!=null,"unfinished explicit client");
        classified("ubica al cliente Ana Gómez",false,CLIENT_NAME,"ana gomez");
        classified("localiza a la cliente Ana Gómez",false,CLIENT_NAME,"ana gomez");
        return count;
    }
    public static void main(String[] args) {
        System.out.println(new AzoeIntentChecks().run()+" comprobaciones Azoe Language & Intent correctas.");
    }
}
