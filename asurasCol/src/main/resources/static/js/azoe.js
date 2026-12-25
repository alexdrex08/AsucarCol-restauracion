(() => {
 const root=document.getElementById('azoe-root');if(!root)return;
 const $=id=>document.getElementById(id),panel=$('azoe-panel'),launch=$('azoe-launch'),log=$('azoe-log'),form=$('azoe-form'),input=$('azoe-question'),date=$('azoe-date'),dateRow=$('azoe-date-row'),status=$('azoe-status'),suggestions=$('azoe-suggestions');
 let trato=null,tratoPrompt=false,tratoOffered=false,selectionPending=false,serverPending=false,localVariant=0,sending=false;
 let csrf=null,header='X-CSRF-TOKEN',initialized=false,loaded=false,busy=false,fechaPendiente=false,operando=false,confirmToken=null;
 const element=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;};
 const scroll=()=>{log.scrollTop=log.scrollHeight;window.AuroraScrollEdges?.refresh(log.parentElement);};
 const clear=$('azoe-clear'),submit=form.querySelector('[type="submit"]');
 const sessionScope=window.AuroraContinuity?.scope?.();
 let revoked=false,currentRequest=null,recoveryCard=null;
 function live(){
  if(!revoked&&(window.AuroraContinuity?.isRevoked?.()||(sessionScope!=null&&window.AuroraContinuity?.scope?.()!==sessionScope)))invalidate();
  return !revoked;
 }
 const lock=x=>{busy=x||revoked;submit.disabled=busy;clear.disabled=busy;log.setAttribute('aria-busy',String(busy));};
 function invalidate(){
  if(revoked)return;revoked=true;currentRequest?.abort();currentRequest=null;
  loaded=false;initialized=false;csrf=null;trato=null;tratoPrompt=false;tratoOffered=false;selectionPending=false;serverPending=false;operando=false;confirmToken=null;fechaPendiente=false;
  window.AzoeNavigation?.reset();window.AzoeWorkspace?.reset();window.AzoeRemote?.reset();
  log.replaceChildren();suggestions.replaceChildren();input.value='';date.value='';dateRow.hidden=true;status.textContent='';
  recoveryCard=null;panel.hidden=true;launch.setAttribute('aria-expanded','false');launch.disabled=true;input.disabled=true;date.disabled=true;$('azoe-date-toggle').disabled=true;$('azoe-date-toggle').setAttribute('aria-expanded','false');
  lock(true);
 }
 document.addEventListener('aurora:layout-session-revoked',invalidate);
 function mostrarFecha(open){dateRow.hidden=!open;$('azoe-date-toggle').setAttribute('aria-expanded',String(open));if(open)date.focus({preventScroll:true});}
 function sugerir(list){suggestions.replaceChildren();suggestions.scrollLeft=0;for(const q of list||[]){const b=element('button','azoe-chip',q);b.type='button';b.onclick=()=>enviar(q);suggestions.append(b);}window.AuroraScrollEdges?.refresh(suggestions.parentElement);}
 function mostrar(r,activo=true,animar=true,origen="servidor"){
  if(!live())return;
  const box=element('article','azoe-reply'+(r.tipo==='error'?' azoe-reply-error':'')+(animar?' ag-motion-message':''));box.append(element('strong','azoe-reply-title',r.titulo),element('p','',r.mensaje));
  if(r.datos?.length){
   const dl=element('dl','azoe-data'),rows=element('div','azoe-result-list');
   for(const d of r.datos){
    if((r.titulo==='Lista de restauraciones'||r.titulo==='Restauraciones con observación'||r.titulo==='Selección de restauraciones')&&/^SPV [0-9]{4,50}$/.test(d.etiqueta)){
      const row=element('div','azoe-result-row'),b=element('button','azoe-result-spv',d.etiqueta);
      b.type='button';b.onclick=()=>enviar(d.etiqueta);
      row.append(b,element('small','',d.valor));rows.append(row);
    }else dl.append(element('dt','',d.etiqueta),element('dd','',d.valor));
   }
   if(dl.childElementCount)box.append(dl);if(rows.childElementCount)box.append(rows);
  }
  if(r.opciones?.length&&!(r.titulo==='¿Qué identificador es?'&&r.sugerencias?.length)){const observaciones=r.titulo.startsWith('Operación · observaciones')||r.titulo==='Operación · elegir SPV para observación';const opts=element('div','azoe-choices'+(observaciones?' azoe-observation-choices':''));for(const o of r.opciones){const record=['cliente','restauracion'].includes(o.tipo);const b=element('button','azoe-choice'+(record?' azoe-choice-record':''),record?'':observaciones?o.etiqueta:o.numero+'. '+o.etiqueta);if(record){b.append(element('span','azoe-record-type',(o.tipo==='cliente'?'Cliente':'Restauración')+' · '+o.numero),element('span','azoe-record-label',o.etiqueta));}b.type='button';b.disabled=!activo;b.onclick=()=>enviar(o.valor);opts.append(b);}box.append(opts);}
  if(r.enlaces?.length){const links=element('div','azoe-links');for(const e of r.enlaces){if(!/^\/(?:restauraciones|clientes)\/\d+(?:\/gestion)?$|^\/marcaciones$|^\/exportaciones\/xlsx\?modulo=(?:restauraciones|clientes|marcaciones)(?:&(?:columnas|estado|fisico|spv|desde|hasta)=[A-Za-z0-9%,_-]+)+$/.test(e.ruta))continue;const a=element('a','',e.texto);a.href=root.dataset.base.replace(/\/$/,'')+e.ruta;links.append(a);}box.append(links);}
  log.append(box);
  if(activo){selectionPending=r.tipo!=='trato'&&!!r.opciones?.length;operando=r.titulo.startsWith('Operación ·');confirmToken=r.opciones?.find(o=>/^confirmar [a-f0-9]{32}$/.test(o.valor))?.valor||null;fechaPendiente=!!r.pedirFecha;serverPending=origen==="servidor"&&(operando||selectionPending||fechaPendiente);sugerir(r.sugerencias);if(fechaPendiente)mostrarFecha(true);}
  scroll();
 }
 function mostrarError(titulo,mensaje){mostrar({titulo,mensaje,tipo:'error',datos:[],opciones:[],sugerencias:[],enlaces:[],pedirFecha:false},false);}
 function recordarRespuesta(r){if(!live())return;const m=String(r.titulo||'').match(/^Restauración ([0-9]{10,13})$/);const spv=r.datos?.find(d=>d.etiqueta==='SPV'&&/^[0-9]{10,13}$/.test(String(d.valor)));if((m&&spv&&String(spv.valor)===m[1])||(r.titulo==='Operación · confirmar'&&spv))window.AzoeRemote?.rememberRecord(String(spv.valor));else if(r.enlaces?.some(e=>/^\/clientes\/\d+$/.test(e.ruta))||['¿Es un nombre de cliente?','Búsqueda cancelada','Aclaremos la consulta','Clientes','Cliente no encontrado','Lista de clientes','Clientes con contacto incompleto','Lista de restauraciones','Restauraciones con observación','Recuento de restauraciones','Selección de restauraciones','Comparación de restauraciones','Desglose de restauraciones','Periodo no iniciado','Consulta comercial','Desglose comercial','Comparación comercial','Presupuesto comercial','Cumplimiento comercial'].includes(r.titulo)||r.titulo==='SPV no encontrado'||r.titulo==='¿Qué identificador es?'||r.titulo==='Identifica el registro'||r.titulo==='Cliente sin restauraciones'||r.titulo.startsWith('Encontré ')&&r.opciones?.length||r.titulo==='Coincidencias del SPV'||r.titulo==='Operación · elegir restauración')window.AzoeRemote?.blockWrites?.();}
 function personalizarLocal(r){if(!trato?.nombre||r.opciones?.length||r.tipo==='error'||!/^Listo\.|^He mostrado |^Vamos a |^He cambiado |^De acuerdo/.test(r.mensaje||''))return r;if(localVariant++%3!==0)return r;return {...r,mensaje:trato.nombre+', '+r.mensaje.charAt(0).toLowerCase()+r.mensaje.slice(1)};}
 function intentoCliente(q){
   // Invalidate the old SPV before sending an explicit customer search, even on network failure.
   const n=q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^[¿¡]+/,'').trim();
   return /^(?:(?:busca(?:r|me)?|consulta(?:r|me)?|localiza(?:r|me)?|ubica(?:r|me)?|muestra(?:me)?|ver|quiero ver|dime) )?(?:el |la )?cliente(?: |$)/.test(n)||
     /^(?:(?:cuantas|cuantos|cantidad de|total de|muestra(?:me)?|busca(?:r|me)?|consulta(?:r|me)?|ver|quiero ver|dime) )?(?:las )?restauraciones(?: |$)/.test(n);
 }
 function intentoComercial(q){
  const n=q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^[¿¡]+/,'').trim();
  if(/^(?:registra|registrar|guarda|guardar|modifica|cambia|actualiza|elimina|borra|hoy vendi)\b/.test(n))return false;
  if(/^(?:y|ahora|entonces|tambien|solo)\b/.test(n)&&/\b(?:tipo [ab]|solo [ab]|ambos tipos|ventas?|marcaciones|presupuesto|cumplimiento|por (?:dia|semana|mes))\b/.test(n))return true;
  return /^(?:(?:compara(?:r|me)?|consulta(?:r|me)?|muestrame|dime|agrupa|desglosa|calcula) )?(?:(?:las?|los?|el) )?(?:(?:cuantas|cantidad de|total de|numero de) )?(?:marcaciones|ventas?|presupuestos?|cumplimiento|avance|cuanto (?:vendimos|vendi|se vendio|hemos vendido|facturamos)|como vamos|como voy|cual es el presupuesto)\b/.test(n)&&
   /\b(?:entre|desde|hasta|del? [0-9]+|ultimos|por (?:dia|semana|mes|estado|asesor)|compara\w*|contra|versus|vs|ano|anual|comercial|comerciales|(?:enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre) (?:de )?[0-9]{4}|de (?:hoy|ayer|anteayer|manana) al?)\b/.test(n);
 }
 function intentoConjunto(q){
   const n=q.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^[¿¡]+/,'').replace(/^(?:y|ahora|entonces) /,'').trim();
   return /^(?:selecciona(?:r)?|elige|usa|toma|considera)\s+(?:solo |el |la )?(?:pagina|conjunto|todos los resultados|todas las restauraciones del resultado)\b/.test(n)||
     /^(?:(?:ver|muestra(?:me)?|dame) )?(?:la )?seleccion\b/.test(n)||
     /^(?:(?:ver )?(?:pagina (?:siguiente|anterior)|(?:siguiente|anterior) pagina) de (?:la )?seleccion|cuantas quedaron|cuantos quedaron|(?:cuantas|cuantos) de (?:esas|ellas|la seleccion|las seleccionadas))\b/.test(n)||
     /^(?:exclu(?:ye|ir)|excepto|salvo|quita|retira|solo|solamente|inclu(?:ye|ir)|deja solo)\s+.*\b(?:spv|psv|seleccion|conjunto)\b/.test(n)||
     /^(?:lista(?:r|do)?(?: de)?|compara(?:r|me)?|agrupa|desglosa|cuantas|cuenta(?:me)?|muestrame(?: la lista de)?|mostrar|dame (?:la lista de|el total de))\s+(?:(?:mis|las|todas las) )?restauraciones\b/.test(n)||
     /^(?:(?:las|mis|todas las) )?restauraciones\b.*\b(?:entre|desde|hasta|ultimos [0-9]+ dias|por (?:estado|dia|semana|mes)|de (?:ayer|hoy|anteayer|manana) al?)\b/.test(n)||
     /^por (?:estado|dia|semana|mes)\b/.test(n);
 }
 function esAnotacion(q){return /^\s*(?:anota(?:r)?|(?:registra(?:r)?|agrega(?:r)?|a[nñ]ade(?:r)?)\s+(?:una |la )?anotaci[oó]n)(?:\s|[:;,]|$)/iu.test(q);}
 function intentoSpv(q){
   if(esAnotacion(q))return /^(?:anota(?:r)?|(?:registra(?:r)?|agrega(?:r)?|a[nñ]ade(?:r)?)\s+(?:una |la )?anotaci[oó]n)\s+(?:(?:en|al|a|para)\s+)?(?:el\s+)?(?:spv|psv)\s*\d{4,13}\b/iu.test(q.trim());
   // A reference inside the observation is not a newly selected SPV.
   if(/^(?:(?:ahora|entonces|luego|por favor)\s+)*(?:cambia(?:r|le|lo|la)?|actualiza(?:r)?|modifica(?:r)?|pasa(?:r|lo|la)?|mu[eé]velo|mu[eé]vela|c[aá]mbiale|c[aá]mbialo|c[aá]mbiala|p[aá]salo|p[aá]sala)\b/iu.test(q.trim())){
     q=q.split(/\s+con\s+(?:(?:la|el)\s+)?(?:observaci[oó]n(?:es)?|comentarios?)\s+/iu,1)[0];
   }
   return /\b(?:spv|psv)\s*\d{4,50}\b/i.test(q)||/^(?:ubica(?:r|me)?|localiza(?:r|me)?|busca(?:r|me)?|consulta(?:r|me)?)\s+(?:(?:el|la)\s+)?(?:\d{1,20}|(?:spv|psv|documento|c[eé]dula|identificaci[oó]n)\s+\d{1,20})\b/iu.test(q.trim())||/^\d{4,50}$/.test(q.trim())||/\b(?:restauraci[oó]n|estado)\s+(?:con |n[uú]mero )?\d{4,50}\b/i.test(q)||/^consultar restauraci[oó]n por spv$/i.test(q.trim());}
 function vista(v,conservar=false,recuperar=false){log.classList.add('ag-chat-replay');window.AzoeWorkspace?.reset();window.AzoeNavigation?.reset();if(conservar)window.AzoeRemote?.clearPending();else window.AzoeRemote?.reset(recuperar);tratoPrompt=false;fechaPendiente=false;date.value='';mostrarFecha(false);log.replaceChildren();mostrar(v.bienvenida,!v.historial.length,false);v.historial.forEach((t,i)=>{log.append(element('div','azoe-question-bubble',t.pregunta));mostrar(t.respuesta,i===v.historial.length-1,false);});scroll();requestAnimationFrame(()=>log.classList.remove('ag-chat-replay'));}
 async function request(url,options={}){
  if(!live())throw Error('reauth');
  const controller=typeof AbortController==='function'?new AbortController():null;currentRequest=controller;
  try{
   const resp=await fetch(url,{credentials:'same-origin',cache:'no-store',...options,...(controller?{signal:controller.signal}:{}),headers:{Accept:'application/json',...(options.headers||{})}});
   if(!live()||window.AuroraContinuity?.handleResponse?.(resp,root.dataset.base.replace(/\/$/,'')))throw Error('reauth');
   if(resp.status===401||resp.status===403){window.AuroraContinuity?.invalidate?.();invalidate();throw Error('reauth');}
   if(!resp.ok||resp.redirected||!resp.headers.get('content-type')?.includes('application/json'))throw Error();
   const value=await resp.json();if(!live())throw Error('reauth');return value;
  }finally{if(currentRequest===controller)currentRequest=null;}
 }

 function retirarRecuperacion(){if(!recoveryCard)return;recoveryCard.remove();recoveryCard=null;scroll();}
 document.addEventListener('aurora:recovery-resolved',retirarRecuperacion);
 function mostrarRecuperacion(){
   if(!live())return;retirarRecuperacion();const info=window.AuroraCore?.recoveryOffer?.();if(!info)return;
   const card=element('article','azoe-reply azoe-recovery');recoveryCard=card;card.append(element('strong','azoe-reply-title','¡Bienvenido de nuevo'+(trato?.nombre?', '+trato.nombre:'')+'!'),element('p','','Podemos recuperar '+info.open+' ventana(s) abierta(s) y '+info.minimized+' minimizada(s) de tu espacio anterior.'));
   const actions=element('div','azoe-choices');
   for(const [restore,label] of [[true,'Recuperar espacio de trabajo'],[false,'Comenzar de nuevo']]){
     const b=element('button','btn btn-outline-secondary azoe-recovery-action',label);b.type='button';b.onclick=async()=>{
       if(busy||!live())return;
       if(operando||selectionPending||fechaPendiente){card.append(element('p','','Termina o cancela la operación actual antes de recuperar el espacio.'));scroll();return;}
       lock(true);try{const r=await window.AuroraCore.decideRecovery(restore);if(!live())return;if(r.ok){retirarRecuperacion();}else if(!window.AuroraCore.recoveryOffer()){retirarRecuperacion();window.AuroraNotifications?.show('warning',r.message);}else{card.append(element('p','',r.message));}}finally{lock(false);scroll();if(!panel.hidden)input.focus({preventScroll:true});}
     };actions.append(b);
   }
   card.append(actions);log.append(card);scroll();
 }
 async function iniciar(){
  if(!live()||loaded)return;lock(true);status.textContent='Abriendo conversación…';
  try{const s=await request(root.dataset.endpoint);if(!live())return;csrf=s.csrf;header=s.csrfHeader;trato=s.trato||null;vista(s.conversacion,initialized,true);initialized=true;loaded=true;status.textContent='';mostrarRecuperacion();}
  catch(e){status.textContent='';mostrarError('Azoe · conexión','No se pudo iniciar Azoe. Comprueba tu sesión y vuelve a abrir el asistente.');}
  finally{lock(false);}
 }
 async function abrir(){if(!live())return;panel.hidden=false;window.AuroraScrollEdges?.refresh(log.parentElement);window.AuroraScrollEdges?.refresh(suggestions.parentElement);launch.setAttribute('aria-expanded','true');launch.classList.remove('glass-drop');void launch.offsetWidth;launch.classList.add('glass-drop');if(!busy&&!loaded){await iniciar();}if(!panel.hidden)input.focus({preventScroll:true});}
 function cerrar(){if(panel.hidden)return;const rect=panel.getBoundingClientRect();panel.hidden=true;window.AuroraBubble?.pop(document.body,rect,'1048');launch.setAttribute('aria-expanded','false');launch.focus({preventScroll:true});}
 launch.addEventListener('click',()=>panel.hidden?abrir():cerrar());$('azoe-close').addEventListener('click',cerrar);
 document.addEventListener('click',e=>{if(e.target.closest('[data-azoe-open]'))abrir();});
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();cerrar();}});
 $('azoe-date-toggle').addEventListener('click',()=>{if(live())mostrarFecha(dateRow.hidden);});
 function tratoReply(titulo,mensaje,opciones=[]){return {titulo,mensaje,tipo:'trato',datos:[],opciones:opciones.map((x,i)=>({numero:i+1,etiqueta:x[0],valor:x[1]})),sugerencias:[],enlaces:[],pedirFecha:false};}
 function preguntarTrato(){
   tratoPrompt=true;tratoOffered=true;
   mostrar(tratoReply('Personalicemos nuestras conversaciones','Antes de continuar, ¿cómo te gustaría que me refiriera a ti? Puedes escribir tu nombre o alias directamente.',[
     ['Usar mi nombre del sistema','Usar mi nombre del sistema'],['Escribir mi nombre o alias','Escribir mi nombre o alias'],['Preguntarme después','Preguntarme después']]));
 }
 function maybeTrato(r){
   if(!trato||trato.elegido||trato.diferido||tratoOffered||operando||fechaPendiente||selectionPending||r?.tipo==='error')return;
   preguntarTrato();
 }
 async function gestionarTrato(q){
   if(!live()||!trato)return false;
   if(operando||fechaPendiente||selectionPending){
     const explicit=window.AzoeTrato?.parse(q,false);
     if(!explicit)return false;
     log.append(element('div','azoe-question-bubble ag-motion-question',q));input.value='';
     mostrar(tratoReply('Terminemos primero','Resuelve o cancela la selección, fecha u operación pendiente. Después podemos cambiar tu nombre.'),false);
     return true;
   }
   const a=window.AzoeTrato?.parse(q,tratoPrompt);if(!a){tratoPrompt=false;return false;}
   log.querySelectorAll('.azoe-choice').forEach(b=>b.disabled=true);
   log.append(element('div','azoe-question-bubble ag-motion-question',q));input.value='';scroll();
   if(a.mode==='ask'||a.mode==='invalid'){
     tratoPrompt=true;tratoOffered=true;
     mostrar(tratoReply('¿Cómo te llamo?',a.mode==='invalid'?'Escribe un nombre o alias de hasta 60 caracteres.':'Escribe el nombre o alias que prefieras.',[['Usar mi nombre del sistema','Usar mi nombre del sistema'],['Preguntarme después','Preguntarme después']]));
     return true;
   }
   lock(true);status.textContent='Guardando tu preferencia…';
   try{
     const nuevoTrato=await request(root.dataset.endpoint+'/trato',{method:'POST',headers:{'Content-Type':'application/json',[header]:csrf},body:JSON.stringify({modo:a.mode,alias:a.alias||null})});
     if(!live())return true;trato=nuevoTrato;tratoPrompt=false;tratoOffered=true;
     mostrar(tratoReply(a.mode==='later'?'De acuerdo':'¡Perfecto'+(trato.nombre?', '+trato.nombre:'')+'!',a.mode==='later'?(trato.elegido?'Conservaré tu preferencia actual. ¿En qué seguimos?':'Te preguntaré la próxima vez que inicies sesión. ¿En qué seguimos?'):'Me referiré a ti de esa manera. Puedes cambiarlo cuando quieras; solo dime «llámame de otra forma».'));
   }catch(e){tratoPrompt=true;mostrarError('Azoe · preferencia','No pude confirmar tu elección. Comprueba la conexión y vuelve a intentarlo.');}
   finally{status.textContent='';lock(false);if(!panel.hidden)input.focus({preventScroll:true});}
   return true;
 }
 async function enviar(q){
  if(!live()||sending||busy||!loaded)return;sending=true;
  try{await procesarEnvio(q);}finally{sending=false;}
 }
 async function procesarEnvio(q){
  if(!live()||busy||!loaded)return;q=q.trim();if(!q)return;if(!operando&&/^(?:cierra|cerrar|oculta) (?:a )?azoe[.!]?$/i.test(q)){input.value='';cerrar();return;}
  if(await gestionarTrato(q)||!live())return;
  if(!serverPending&&!operando&&!fechaPendiente&&!esAnotacion(q)&&!intentoConjunto(q)&&!intentoComercial(q)&&window.AzoeRemote){
   lock(true);status.textContent='Comprobando ventanas…';
   let remote=null;try{remote=await window.AzoeRemote.handle(q,root.dataset.base);}finally{lock(false);status.textContent='';}
   if(!live())return;if(remote){log.querySelectorAll('.azoe-choice').forEach(b=>b.disabled=true);log.append(element('div','azoe-question-bubble ag-motion-question',q));input.value='';date.value='';mostrarFecha(false);mostrar(personalizarLocal(remote),true,true,"local");maybeTrato(remote);if(!panel.hidden)input.focus({preventScroll:true});return;}
  }
  const negocio=esAnotacion(q)||intentoConjunto(q)||intentoComercial(q)||(!window.AzoeNavigation?.explicitExport?.(q)&&/\b(?:export\w*|excel|xlsx|imprim\w*|spv|psv)\b/i.test(q))||intentoSpv(q)||(/\b\d{4}\b/.test(q)&&/\b(?:cambia\w*|fecha|producto|cliente)\b/i.test(q));
  const navigation=serverPending||operando||negocio?null:window.AzoeNavigation?.handle(q,root.dataset.base);
  if(navigation){window.AzoeWorkspace?.clearPending?.();window.AzoeRemote?.clearPending();}
  const local=serverPending||operando||negocio?null:(navigation||window.AzoeWorkspace?.handle(q));
  if(local){log.querySelectorAll('.azoe-choice').forEach(b=>b.disabled=true);log.append(element('div','azoe-question-bubble ag-motion-question',q));input.value='';date.value='';mostrarFecha(false);mostrar(personalizarLocal(local),true,true,"local");maybeTrato(local);status.textContent='';if(!panel.hidden)input.focus({preventScroll:true});if(navigation?.navegacion){
   lock(true);status.textContent='Abriendo apartado…';
   try{const message=await window.AzoeNavigation.dispatch(navigation,root.dataset.base);if(!live())return;mostrar({...navigation,mensaje:message,navegacion:null,destination:null},false,true,'local');}
   catch(e){mostrarError('Navegación de Asuras','No pude comprobar el resultado de la navegación.');}
   finally{status.textContent='';lock(false);}
  }return;}
  window.AzoeNavigation?.reset();window.AzoeWorkspace?.clearPending?.();window.AzoeRemote?.clearPending();
  lock(true);status.textContent='Consultando…';
  const fecha=date.value||null;
  log.querySelectorAll('.azoe-choice').forEach(b=>b.disabled=true);
  log.append(element('div','azoe-question-bubble ag-motion-question',(/^confirmar [a-f0-9]{32}$/.test(q)?'Confirmar operación':q)+(fecha?' · '+fecha:'')));scroll();input.value='';
  try{
   if(!operando&&(intentoSpv(q)||intentoCliente(q)||intentoConjunto(q)||intentoComercial(q)))window.AzoeRemote?.blockWrites?.();
   const ctx=window.AzoeRemote?.context?.();
   const affirmative=/^(?:sí|si|confirmo|confirmar|sí confirmo|si confirmo|de acuerdo)$/i.test(q);const body={pregunta:confirmToken&&affirmative?confirmToken:q,periodo:root.dataset.periodo||null,fecha,spvActivo:ctx?.record||null,contextoBloqueado:ctx?.writeBlocked===true};
   const r=await request(root.dataset.endpoint,{method:'POST',headers:{'Content-Type':'application/json',[header]:csrf},body:JSON.stringify(body)});
   if(!live())return;recordarRespuesta(r);mostrar(r);maybeTrato(r);if(['Lote actualizado','Estado actualizado','Marcaciones guardadas','Anotación registrada'].includes(r.titulo))document.dispatchEvent(new CustomEvent('aurora:data-changed',{detail:{source:'azoe',change:r.cambio||null}}));if(!r.pedirFecha){date.value='';mostrarFecha(false);}status.textContent='';
  }catch(e){status.textContent='';mostrarError('Azoe · no se pudo comprobar el resultado',operando||confirmToken?'Revisa el registro antes de repetir la operación. Cierra y vuelve a abrir Azoe para recuperar la conversación.':'Comprueba la conexión. Cierra y vuelve a abrir Azoe antes de continuar. Si solicitaste un cambio, verifica el registro antes de repetirlo.');loaded=false;}
  finally{lock(false);if(!panel.hidden&&!fechaPendiente)input.focus({preventScroll:true});}
 }
 form.addEventListener('submit',e=>{e.preventDefault();const q=input.value.trim();if(q)enviar(q);else if(fechaPendiente&&date.value)enviar('Consultar fecha');});
 clear.addEventListener('click',async()=>{if(!live()||busy||!loaded)return;lock(true);try{const v=await request(root.dataset.endpoint+'/limpiar',{method:'POST',headers:{[header]:csrf}});if(!live())return;window.AzoeWorkspace?.reset();fechaPendiente=false;date.value='';mostrarFecha(false);vista(v);mostrarRecuperacion();status.textContent='';}catch(e){status.textContent='';mostrarError('Azoe · conversación','No se pudo comprobar si se limpió la conversación. Cierra y vuelve a abrir Azoe antes de continuar.');loaded=false;}finally{lock(false);if(!panel.hidden)input.focus({preventScroll:true});}});
 live();
})();
