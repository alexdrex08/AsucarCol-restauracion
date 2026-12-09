/* Local, deterministic Workspace intents. Never evaluates text as code or sends it to a write endpoint. */
(() => {
 'use strict';
 const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 const clean=s=>normalize(s).replace(/\b(?:la|el|las|los|una|un|de|del|en|al|por|favor|ventana|ventanas|apartado|apartados|panel|paneles|dock|doc|azoe|me|todos|todas|todo)\b/g,' ').replace(/\s+/g,' ').trim();
 const words=s=>clean(s).split(' ').filter(Boolean);
 function distance(a,b){let row=Array.from({length:b.length+1},(_,i)=>i);for(let i=1;i<=a.length;i++){let next=[i];for(let k=1;k<=b.length;k++)next[k]=Math.min(next[k-1]+1,row[k]+1,row[k-1]+(a[i-1]===b[k-1]?0:1));row=next;}return row[b.length];}
 function matches(query,catalog){
   const q=clean(query);if(!q)return [];
   return catalog.map(item=>{
     const names=[item.title,item.id,...item.aliases].map(clean).filter(Boolean);
     let score=0,exact=false;
     for(const n of names){if(n===q){score=100;exact=true;break;}
       if(q.length>=3&&(n.startsWith(q)||n.includes(' '+q)||q.includes(n)&&n.length>=4))score=Math.max(score,85);
       const qw=words(q),nw=words(n);
       const overlap=qw.filter(w=>nw.some(v=>v===w||w.length>=4&&v.startsWith(w))).length;
       if(overlap)score=Math.max(score,Math.min(80,65*overlap/Math.max(qw.length,nw.length)+15));
       if(q.length>=4){const similarity=1-distance(q,n)/Math.max(q.length,n.length);if(similarity>=.6)score=Math.max(score,Math.round(similarity*78));}
     }
     return {item,score,exact};
   }).filter(x=>x.score>=43).sort((a,b)=>b.score-a.score||a.item.title.localeCompare(b.item.title,'es'));
 }
 function parse(question){
   let n=normalize(question).replace(/\btoda (?=(?:las )?(?:ventanas|apartados|paneles)\b)/g,'todas ').replace(/\btodo (?=los (?:apartados|paneles)\b)/g,'todos ');
   n=n.replace(/^(minimizala|minimizalas|minizala|minizalas|minimizalo|minimizalos|cierrala|cierralas|cierralo|cierralos|restaurala|restauralas|restauralo|restauralos|maximizala|maximizalas|centrala)(?=\s|$)/,v=>v.startsWith('min')?'minimiza '+(v.endsWith('s')?'todas las ventanas':'la ventana'):v.startsWith('cierr')?'cierra '+(v.endsWith('s')?'todas las ventanas':'la ventana'):v.startsWith('rest')?'restaura '+(v.endsWith('s')?'todas las ventanas':'la ventana'):v.startsWith('max')?'maximiza la ventana':'centra la ventana');
   n=n.replace(/^(?:(?:hola|gracias|perfecto|listo|por favor|azoe|ahora|entonces|y|luego|despues) )+/,'').replace(/^(?:(?:puedes|podrias|quiero que|necesito que|me puedes|me podrias|quiero|necesito) )/,'');
   n=n.replace(/^(?:me ayudas a|ayudame a|podrias por favor|puedes por favor) /,'').replace(/^(?:por favor )/,'');
   n=n.replace(/^(?:manda|envia|lleva|llevar|enviala|mandala) (.*?) (?:al|a el) (?:dock|doc)$/,'minimiza ventana $1').replace(/^(?:saca|recupera|trae) (.*?) (?:del|de el) (?:dock|doc)$/,'restaura ventana $1');
   n=n.replace(/^(?:abre de nuevo|vuelve a abrir) /,'abre ').replace(/^(?:haz mas grande|haz grande) /,'maximiza ');
   const scope=/\b(?:ventanas?|workspace|dock|doc|apartados?|paneles?)\b/.test(n);
   const explicit=/\b(?:ventanas?|workspace|dock|doc)\b/.test(n);
   const questionForm=/^(?:cuant[oa]s?|cual(?:es)?|que|como|puedo|se puede|es posible|hay|tiene|tenemos|tengo|hasta|explica|dime|por que|para que|cuando)\b/.test(n);
   if(explicit&&questionForm&&/\b(?:maxim[oa]s?|limite|capacidad|simultaneas?|simultaneamente|a la vez|al mismo tiempo|pued[oa]s? tener|pueden (?:tener|abrir|minimizar)|puedo (?:abrir|minimizar|guardar)|caben|soporta|permit[eia]|espacio)\b/.test(n))return {action:'capacity',target:'',all:false,scope:true};
   if(explicit&&questionForm&&/\b(?:rendimiento|fluidez|fps|lento|lag|recursos|diagnostico|animaciones)\b/.test(n))return {action:'diagnostics',target:'',all:false,scope:true};
   if(explicit&&/^(?:cuant[oa]s?|cual(?:es)?|que|dime cuantas|dime que)\b/.test(n)&&/\b(?:abiertas?|minimizadas?|dock|hay|tengo|disponibles?)\b/.test(n))return {action:'list',target:'',all:false,scope:true};
   if(explicit&&/^(?:ventanas?|workspace|dock|doc|cuantas ventanas|dime cuantas ventanas)$/.test(n))return {action:'list',target:'',all:false,scope:true};
   if(explicit&&questionForm)return {action:'info',target:n,all:false,scope:true};
   if(/^(?:que ventanas (?:hay|tengo)(?: (?:abiertas|minimizadas))?|que ventanas estan (?:abiertas|minimizadas)|cuantas ventanas(?: tengo| hay)?(?: (?:abiertas|minimizadas))?|lista de ventanas|listar ventanas|ver ventanas|muestrame (?:las |mis )?ventanas|estado (?:del |de )?workspace|que hay en (?:el )?(?:dock|doc)|que apartados (?:puedo|hay)|ventanas disponibles|ayuda (?:de |con )?workspace)$/.test(n))return {action:'list',target:'',all:false};
   if(/\b(?:sesion|cuenta|aplicacion|navegador|pestana del navegador|azoe|modal|registro de cliente)\b/.test(n.replace(/^azoe /,''))&&!scope)return null;
   const m=n.match(/^(abrir|abre|abreme|desacopla|desacoplar|desacopla me|minimizar|minimiza|minimizame|minizalas|minizalas|minizarlas|oculta|ocultar|manda|envia|enviar|cerrar|cierra|cierrame|acopla|acoplar|devuelve|devolver|restaurar|restaura|recupera|recuperar|mostrar|muestra|maximizar|maximiza|amplia|ampliar|centra|centrar)\b\s*(.*)$/);
   if(!m)return null;
   const verb=m[1],tail=m[2],all=/\b(?:todas|todos|todo)\b/.test(tail);
   const action=/^(abr|desac)/.test(verb)?'open':/^(min|ocult|manda|env)/.test(verb)?'minimize':/^(cerr|cierr|acopl|devuel|devol)/.test(verb)?'close':/^(restaur|recuper|mostr|muestra)/.test(verb)?'restore':/^(max|ampl)/.test(verb)?'maximize':'center';
   // Explicit window language, or a recognizable local title; never hijack business questions by verb alone.
   return {action,target:clean(tail),all,scope:scope||/^(min|max|desac|acopl|centr)/.test(verb)};
 }
 let pending=null,context=null,last=null,variant=0;
 const capacity=ws=>ws?.limits?.()||{open:(ws?.state()||[]).filter(x=>x.state==='open').length,minimized:(ws?.state()||[]).filter(x=>x.state==='minimized').length,openMax:3,dockMax:5,mobile:false};
 const suggestions=['Ventanas disponibles','¿Qué ventanas tengo?','Minimizar todas las ventanas','Cerrar todas las ventanas'];
 const reply=(message,options=[],title='Aurora Workspace',extra=suggestions)=>({titulo:title,mensaje:message,datos:[],opciones:options.map((x,i)=>({numero:i+1,etiqueta:x.title,valor:'Elegir ventana '+(i+1)})),sugerencias:extra,enlaces:[],pedirFecha:false});
 function capacityReply(ws){const c=capacity(ws),r=reply('Puedes tener hasta '+c.openMax+' ventana(s) abierta(s) simultáneamente en esta pantalla y '+c.dockMax+' minimizadas en el Dock. '+(c.mobile?'En pantallas pequeñas solo una queda visible.':'En escritorio el máximo es 3; en pantallas pequeñas, 1.')+' Al alcanzar el límite, minimiza o cierra una. No se eliminan tus datos.',[],'Capacidad de Workspace',['¿Qué ventanas tengo?','¿Cuántas ventanas puedo abrir?','¿Cómo va el rendimiento de Workspace?']);r.datos=[{etiqueta:'Abiertas',valor:c.open+' / '+c.openMax},{etiqueta:'En el Dock',valor:c.minimized+' / '+c.dockMax},{etiqueta:'Espacios para abrir',valor:String(Math.max(0,c.openMax-c.open))}];return r;}
 function run(action,item,ws){
   const current=ws.state().find(x=>x.id===item.id);
   if(!current)return reply('Ese apartado ya no está disponible en tu espacio de trabajo.');
   if(action==='open'||action==='restore'){
     if(action==='restore'&&current.state==='open'&&current.maximized){if(ws.maximize(current.id)){last=current.id;return reply('He restaurado el tamaño anterior de '+current.title+'.');}}
     if(action==='restore'&&current.state==='static')return reply(current.title+' ya está en su posición original. Puedes pedirme que la abra como ventana.');
     if(ws.open(current.id,false)){last=current.id;return reply('He mostrado '+current.title+'. Puedes moverla, minimizarla o devolverla a su lugar.');}
   }else if(action==='close'){if(current.state==='minimized')return reply('Primero restaura '+current.title+' desde el Dock; luego puedo cerrarla.');if(ws.close(current.id,false)){last=current.id;return reply(current.title+' volvió a su lugar original. No he eliminado datos.');}}
   else if(action==='minimize'){if(ws.minimize(current.id,false)){last=current.id;return reply(current.title+' está en el dock. Puedes pedirme que la restaure.');}}
   else if(action==='maximize'){if(current.maximized)return reply(current.title+' ya está maximizada.');if(ws.maximize(current.id)){last=current.id;return reply('He cambiado el tamaño de '+current.title+'.');}}
   else if(action==='center'){if(ws.center(current.id)){last=current.id;return reply(current.title+' está centrada.');}}
   if(ws.lastIssue?.())return reply(ws.lastIssue(),[],'Límite de Workspace',['¿Qué ventanas tengo?','¿Cuántas ventanas puedo abrir?']);
   return reply('No pude realizar esa acción sobre '+current.title+'. Su estado actual es '+({static:'en su apartado',open:'abierta',minimized:'minimizada'}[current.state]||current.state)+'.');
 }
 function handle(question){
   const ws=window.AuroraWorkspace,n=normalize(question),catalog=ws?.state()||[];
   // Only a bare, ambiguous typo is clarified; actual financial queries always reach their service.
   if(context==='workspace'&&/^(?:y )?cuantas ventas(?: tengo| hay| puedo tener)?$/.test(n))return reply('¿Te refieres a ventanas de Workspace o a ventas de marcaciones?',[],'Aclaremos la consulta',['¿Cuántas ventanas tengo?','¿Cuánto vendí este mes?']);
   if(context==='workspace'&&/^(?:y )?(?:cuantas (?:tengo|hay)(?: abiertas|minimizadas|en el dock)?|cuales (?:tengo|hay)(?: abiertas|minimizadas|en el dock)?)$/.test(n)){const c=capacity(ws),r=reply('Tienes '+c.open+' ventana(s) abierta(s) y '+c.minimized+' en el dock.',[],'Tus ventanas');r.datos=catalog.filter(x=>x.state!=='static').map(x=>({etiqueta:x.title,valor:x.state==='open'?'Abierta':'En el dock'}));return r;}
   if(context==='workspace'&&/^(?:y )?(?:cuantas(?: mas)?(?: puedo (?:tener|abrir|minimizar))?|cuantas me (?:quedan|faltan)|cuantas caben|y en el dock|y en movil|y en el celular|y en escritorio)$/.test(n))return capacityReply(ws);
   if(context==='workspace'&&/^(?:y )?(?:hoy|ayer|este mes|esta semana|cuanto|cuantas hice)$/.test(n))return reply('¿Quieres seguir con las ventanas o consultar datos de Asuras? Indica el tema y el periodo.',[],'Aclaremos la consulta',['¿Qué ventanas tengo?','¿Cuánto vendí hoy?','¿Cuántas restauraciones he subido hoy?']);
   if(context&&/^(?:de que estabamos hablando|que estabamos consultando|cual es el contexto|que tema estamos viendo)$/.test(n))return reply('Estamos organizando Aurora Workspace. '+(last?'El último apartado referenciado fue '+(catalog.find(x=>x.id===last)?.title||'una ventana')+'.':'Puedes abrir, minimizar o devolver apartados a su lugar.'));
   if(context&&/^(?:(?:muchas |mil )?gracias(?: azoe| por tu ayuda)?|perfecto|genial|listo|vale|ok|adios|chao|hasta luego|nos vemos|ya no|no gracias|cancela|cancelar|dejalo)$/.test(n)){
     const cancel=/^(ya no|no gracias|cancela|cancelar|dejalo|adios|chao|hasta luego|nos vemos)$/.test(n);
     if(cancel){pending=null;context=null;last=null;return reply('De acuerdo. Las ventanas conservan su estado; aquí estaré si necesitas organizar tu espacio.');}
     return reply(variant++%2?'¡Con gusto! Podemos seguir organizando tu espacio de trabajo.':'Fue un gusto ayudarte con Workspace. Aquí estaré si necesitas otra ventana.',pending?.items||[]);
   }
   if(pending&&pending.items.length===1&&/^(?:si|si por favor|esa|ese|correcto|adelante|esa misma)$/.test(n)){const {action,items}=pending;pending=null;return run(action,items[0],ws);}
   if(pending){
     const ordinal={primera:1,primero:1,segunda:2,segundo:2,tercera:3,tercero:3,cuarta:4,cuarto:4,quinta:5,quinto:5,sexta:6,sexto:6,septima:7,septimo:7,octava:8,octavo:8,novena:9,noveno:9};
     const selected=n.match(/^(?:elegir ventana |opcion |la |el )?([1-9]|primera|primero|segunda|segundo|tercera|tercero|cuarta|cuarto|quinta|quinto|sexta|sexto|septima|septimo|octava|octavo|novena|noveno)$/);
     if(selected){const i=ordinal[selected[1]]||Number(selected[1]),item=pending.items[i-1];if(!item)return reply('Selecciona una de las opciones disponibles.',pending.items);const action=pending.action;pending=null;return run(action,item,ws);}
     const byName=matches(n,pending.items);
     if(byName.length===1&&byName[0].exact){const action=pending.action;pending=null;return run(action,byName[0].item,ws);}
   }
   const intent=parse(question);
   if(!intent){pending=null;context=null;last=null;return null;}
   // A data request is not a request to restore the similarly named window.
   if(!intent.scope&&intent.action==='restore'&&/^(?:mostrar|muestra)\b/.test(n)&&/\b(?:ventas?|marcaciones?|restauraciones?|clientes?|presupuesto|facturas?|asesores?)\b/.test(n)){pending=null;context=null;last=null;return null;}
   if(!intent.scope&&/\b(?:hoy|ayer|este mes|esta semana|mes pasado|semana pasada|cuanto|cuantas|cantidad|total|pesos|porcentaje)\b/.test(n)&&/\b(?:ventas?|marcaciones?|restauraciones?|clientes?|presupuesto|facturas?|asesores?)\b/.test(n)){pending=null;context=null;last=null;return null;}
   const ranked=matches(intent.target,catalog);
   if(!['list','capacity','diagnostics','info'].includes(intent.action)&&!intent.scope&&!ranked.length&&!(context&&!intent.target)) {pending=null;context=null;last=null;return null;}
   pending=null;context='workspace';
   if(!ws?.enabled)return reply('Aurora Workspace está desactivado. Actívalo en Configuración → Personaliza Aurora Glass → Workspace.');
   if(intent.action==='capacity')return capacityReply(ws);
   if(intent.action==='diagnostics'){const d=ws.diagnostics?.(),s=d?.effects,r=reply(s?.count?'Tengo '+s.count+' muestras locales recientes de transiciones. Los intervalos largos son una señal orientativa, no una medición completa de FPS ni una garantía de rendimiento.':'Todavía no hay muestras de animaciones. Abre, minimiza, restaura o cierra ventanas para obtener mediciones locales.',[],'Rendimiento de Workspace',['¿Cuántas ventanas puedo abrir?','¿Qué ventanas tengo?']);if(s?.count)r.datos=[{etiqueta:'Muestras',valor:String(s.count)},{etiqueta:'Intervalos superiores a 34 ms',valor:String(s.slowGaps)},{etiqueta:'Mayor intervalo observado',valor:s.maxGap+' ms'}];return r;}
   if(intent.action==='info'){const q=intent.target;if(/\b(?:cerrar|cierro|cierra|x)\b/.test(q))return reply('Cerrar con la X devuelve el apartado a su lugar original sin borrar registros ni los valores introducidos. Si la ventana está visible se reproduce Bubble Pop.');if(/\b(?:minimizar|minimizo|minimiza|restaurar|restauro|dock)\b/.test(q))return reply('Minimizar lleva la ventana al Dock mediante Genie. Para restaurarla, pulsa su icono o pídemelo. El Dock solo aparece cuando hay ventanas minimizadas.');if(/\b(?:recarga|recargar|persistencia|cambiar de pagina|entre modulos)\b/.test(q))return reply('Las ventanas compatibles pueden recuperarse al recargar dentro de la misma sesión y pestaña. No se recuperan borradores sin guardar ni apartados no compatibles.');return reply('Puedo decirte cuántas ventanas tienes, sus límites, cómo abrirlas, minimizarlas, restaurarlas o cerrarlas. ¿Qué quieres saber?',[],'Aurora Workspace',['¿Cuántas ventanas puedo abrir?','¿Qué ventanas tengo?','¿Cómo va el rendimiento de Workspace?']);}
   if(!catalog.length)return reply('En esta página no hay apartados compatibles. Abre Marcaciones o una ficha de restauración o cliente.');
   if(intent.action==='list'){
     const opened=catalog.filter(x=>x.state==='open').length,minimized=catalog.filter(x=>x.state==='minimized').length;
     const c=capacity(ws);const r=reply('Tienes '+opened+' ventana(s) abierta(s) y '+minimized+' en el dock. Capacidad: '+c.openMax+' abiertas y '+c.dockMax+' minimizadas. Hay '+catalog.length+' apartados compatibles en esta pantalla. Las ventanas compatibles pueden recuperarse al recargar en la misma pestaña y sesión.',[], 'Tus ventanas');
     r.datos=catalog.map(x=>({etiqueta:x.title,valor:{static:'En su apartado',open:'Abierta',minimized:'En el dock'}[x.state]}));
     r.sugerencias=catalog.filter(x=>x.state==='static').slice(0,4).map(x=>'Abrir ventana '+x.title).concat(suggestions.slice(2));return r;
   }
   if(intent.all){
     if(!intent.scope&&intent.target)return reply('Para aplicar una acción a todas, especifica todas las ventanas.');
     if(!['close','minimize','restore'].includes(intent.action))return reply('Puedes cerrar, minimizar o restaurar todas las ventanas; para abrir o maximizar indica un apartado.');
     const count=ws.all(intent.action);
     const verb={close:'devueltas a su lugar',minimize:'minimizadas en el dock',restore:'restauradas'}[intent.action];
     return reply(ws.lastIssue?.()||(count?count+' ventana(s) '+verb+'.':'No hay ventanas a las que aplicar esa acción.'));
   }
   let candidates=catalog;
   if(intent.action==='minimize'||intent.action==='maximize'||intent.action==='center')candidates=catalog.filter(x=>x.state==='open');
   if(intent.action==='close')candidates=catalog.filter(x=>x.state!=='static');
   if(intent.action==='restore')candidates=catalog.filter(x=>x.state==='minimized'||x.state==='open'&&x.maximized);
   if(!candidates.length)return reply('No hay ventanas disponibles para esa acción.');
   if(!intent.target){
     if(last&&context&&candidates.some(x=>x.id===last)&&!intent.all&&!/\b(?:una|un)\b/.test(n))return run(intent.action,candidates.find(x=>x.id===last),ws);
     if(candidates.length===1)return run(intent.action,candidates[0],ws);
     pending={action:intent.action,items:candidates};return reply('¿A cuál apartado te refieres?',candidates);
   }
   const scored=matches(intent.target,candidates),exact=scored.filter(x=>x.exact);
   if(exact.length===1)return run(intent.action,exact[0].item,ws);
   // Similarity proposes; it never executes a guess.
   const choices=(exact.length?exact:scored).slice(0,5).map(x=>x.item);
   if(!choices.length){pending={action:intent.action,items:candidates.slice(0,9)};return reply('No identifiqué ese apartado. Estos son los que puedes utilizar.',pending.items);}
   pending={action:intent.action,items:choices};return reply('Creo que te refieres a '+(choices.length===1?choices[0].title:'alguno de estos apartados')+'. ¿Cuál quieres utilizar?',choices);
 }
 window.AzoeWorkspace=Object.freeze({handle,parse,matches,domain:()=>context,remember(id){last=id;context='workspace';pending=null;},clearPending(){pending=null;},reset(){pending=null;context=null;last=null;variant=0;}});
})();