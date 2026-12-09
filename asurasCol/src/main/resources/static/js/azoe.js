(() => {
 const root=document.getElementById('azoe-root');if(!root)return;
 const $=id=>document.getElementById(id),panel=$('azoe-panel'),launch=$('azoe-launch'),log=$('azoe-log'),form=$('azoe-form'),input=$('azoe-question'),date=$('azoe-date'),dateRow=$('azoe-date-row'),status=$('azoe-status'),suggestions=$('azoe-suggestions');
 let csrf=null,header='X-CSRF-TOKEN',initialized=false,loaded=false,busy=false,fechaPendiente=false,operando=false,confirmToken=null;
 const element=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el;};
 const scroll=()=>{log.scrollTop=log.scrollHeight;window.AuroraScrollEdges?.refresh(log.parentElement);};
 const clear=$('azoe-clear'),submit=form.querySelector('[type="submit"]');
 const lock=x=>{busy=x;submit.disabled=x;clear.disabled=x;log.setAttribute('aria-busy',String(x));};
 function mostrarFecha(open){dateRow.hidden=!open;$('azoe-date-toggle').setAttribute('aria-expanded',String(open));if(open)date.focus({preventScroll:true});}
 function sugerir(list){suggestions.replaceChildren();suggestions.scrollLeft=0;for(const q of list||[]){const b=element('button','azoe-chip',q);b.type='button';b.onclick=()=>enviar(q);suggestions.append(b);}window.AuroraScrollEdges?.refresh(suggestions.parentElement);}
 function mostrar(r,activo=true,animar=true){
  const box=element('article','azoe-reply'+(r.tipo==='error'?' azoe-reply-error':'')+(animar?' ag-motion-message':''));box.append(element('strong','azoe-reply-title',r.titulo),element('p','',r.mensaje));
  if(r.datos?.length){
   const dl=element('dl','azoe-data'),rows=element('div','azoe-result-list');
   for(const d of r.datos){
    if((r.titulo==='Lista de restauraciones'||r.titulo==='Restauraciones con observación')&&/^SPV [0-9]{4,50}$/.test(d.etiqueta)){
      const row=element('div','azoe-result-row'),b=element('button','azoe-result-spv',d.etiqueta);
      b.type='button';b.onclick=()=>enviar(d.etiqueta.slice(4));
      row.append(b,element('small','',d.valor));rows.append(row);
    }else dl.append(element('dt','',d.etiqueta),element('dd','',d.valor));
   }
   if(dl.childElementCount)box.append(dl);if(rows.childElementCount)box.append(rows);
  }
  if(r.opciones?.length){const observaciones=r.titulo.startsWith('Operación · observaciones')||r.titulo==='Operación · elegir SPV para observación';const opts=element('div','azoe-choices'+(observaciones?' azoe-observation-choices':''));for(const o of r.opciones){const b=element('button','azoe-choice',observaciones?o.etiqueta:o.numero+'. '+o.etiqueta);b.type='button';b.disabled=!activo;b.onclick=()=>enviar(o.valor);opts.append(b);}box.append(opts);}
  if(r.enlaces?.length){const links=element('div','azoe-links');for(const e of r.enlaces){if(!/^\/(?:restauraciones|clientes)\/\d+(?:\/gestion)?$|^\/marcaciones$|^\/exportaciones\/xlsx\?modulo=(?:restauraciones|clientes|marcaciones)(?:&(?:columnas|estado|fisico|spv|desde|hasta)=[A-Za-z0-9%,_-]+)+$/.test(e.ruta))continue;const a=element('a','',e.texto);a.href=root.dataset.base.replace(/\/$/,'')+e.ruta;links.append(a);}box.append(links);}
  log.append(box);
  if(activo){operando=r.titulo.startsWith('Operación ·');confirmToken=r.opciones?.find(o=>/^confirmar [a-f0-9]{32}$/.test(o.valor))?.valor||null;fechaPendiente=!!r.pedirFecha;sugerir(r.sugerencias);if(fechaPendiente)mostrarFecha(true);}
  scroll();
 }
 function mostrarError(titulo,mensaje){mostrar({titulo,mensaje,tipo:'error',datos:[],opciones:[],sugerencias:[],enlaces:[],pedirFecha:false},false);}
 function recordarRespuesta(r){const m=String(r.titulo||'').match(/^Restauración ([0-9]{10,13})$/);if(m&&r.datos?.some(d=>d.etiqueta==='SPV'&&String(d.valor)===m[1]))window.AzoeRemote?.rememberRecord(m[1]);}
 function vista(v,conservar=false){log.classList.add('ag-chat-replay');window.AzoeWorkspace?.reset();window.AzoeNavigation?.reset();if(conservar)window.AzoeRemote?.clearPending();else window.AzoeRemote?.reset();fechaPendiente=false;date.value='';mostrarFecha(false);log.replaceChildren();mostrar(v.bienvenida,!v.historial.length,false);v.historial.forEach((t,i)=>{log.append(element('div','azoe-question-bubble',t.pregunta));mostrar(t.respuesta,i===v.historial.length-1,false);});scroll();requestAnimationFrame(()=>log.classList.remove('ag-chat-replay'));}
 async function request(url,options={}){
  const resp=await fetch(url,{credentials:'same-origin',cache:'no-store',...options,headers:{Accept:'application/json',...(options.headers||{})}});
  if(!resp.ok||!resp.headers.get('content-type')?.includes('application/json'))throw Error();
  return resp.json();
 }
 async function iniciar(){
  if(loaded)return;lock(true);status.textContent='Abriendo conversación…';
  try{const s=await request(root.dataset.endpoint);csrf=s.csrf;header=s.csrfHeader;vista(s.conversacion,initialized);initialized=true;loaded=true;status.textContent='';}
  catch(e){status.textContent='';mostrarError('Azoe · conexión','No se pudo iniciar Azoe. Comprueba tu sesión y vuelve a abrir el asistente.');}
  finally{lock(false);}
 }
 async function abrir(){panel.hidden=false;window.AuroraScrollEdges?.refresh(log.parentElement);window.AuroraScrollEdges?.refresh(suggestions.parentElement);launch.setAttribute('aria-expanded','true');launch.classList.remove('glass-drop');void launch.offsetWidth;launch.classList.add('glass-drop');if(!busy&&!loaded){await iniciar();}if(!panel.hidden)input.focus({preventScroll:true});}
 function cerrar(){if(panel.hidden)return;const rect=panel.getBoundingClientRect();panel.hidden=true;window.AuroraBubble?.pop(document.body,rect,'1048');launch.setAttribute('aria-expanded','false');launch.focus({preventScroll:true});}
 launch.addEventListener('click',()=>panel.hidden?abrir():cerrar());$('azoe-close').addEventListener('click',cerrar);
 document.addEventListener('click',e=>{if(e.target.closest('[data-azoe-open]'))abrir();});
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();cerrar();}});
 $('azoe-date-toggle').addEventListener('click',()=>mostrarFecha(dateRow.hidden));
 async function enviar(q){
  if(busy||!loaded)return;q=q.trim();if(!q)return;if(!operando&&/^(?:cierra|cerrar|oculta) (?:a )?azoe[.!]?$/i.test(q)){input.value='';cerrar();return;}
  if(!operando&&!fechaPendiente&&window.AzoeRemote){
   lock(true);status.textContent='Comprobando ventanas…';
   let remote=null;try{remote=await window.AzoeRemote.handle(q,root.dataset.base);}finally{lock(false);status.textContent='';}
   if(remote){log.querySelectorAll('.azoe-choice').forEach(b=>b.disabled=true);log.append(element('div','azoe-question-bubble ag-motion-question',q));input.value='';date.value='';mostrarFecha(false);mostrar(remote);if(!panel.hidden)input.focus({preventScroll:true});return;}
  }
  const negocio=/\b(?:export\w*|excel|xlsx|imprim\w*|spv)\b/i.test(q)||(/\b\d{4}\b/.test(q)&&/\b(?:cambia\w*|fecha|producto|cliente)\b/i.test(q));
  const navigation=operando||negocio?null:window.AzoeNavigation?.handle(q,root.dataset.base);
  if(navigation){window.AzoeWorkspace?.clearPending?.();window.AzoeRemote?.clearPending();}
  const local=operando||negocio?null:(navigation||window.AzoeWorkspace?.handle(q));
  if(local){log.querySelectorAll('.azoe-choice').forEach(b=>b.disabled=true);log.append(element('div','azoe-question-bubble ag-motion-question',q));input.value='';date.value='';mostrarFecha(false);mostrar(local);status.textContent='';if(!panel.hidden)input.focus({preventScroll:true});if(navigation?.navegacion)navigation.navegacion.click();return;}
  lock(true);status.textContent='Consultando…';
  const fecha=date.value||null;
  log.querySelectorAll('.azoe-choice').forEach(b=>b.disabled=true);
  log.append(element('div','azoe-question-bubble ag-motion-question',(/^confirmar [a-f0-9]{32}$/.test(q)?'Confirmar operación':q)+(fecha?' · '+fecha:'')));scroll();input.value='';
  try{
   const affirmative=/^(?:sí|si|confirmo|confirmar|sí confirmo|si confirmo|de acuerdo)$/i.test(q);const body={pregunta:confirmToken&&affirmative?confirmToken:q,periodo:root.dataset.periodo||null,fecha};
   const r=await request(root.dataset.endpoint,{method:'POST',headers:{'Content-Type':'application/json',[header]:csrf},body:JSON.stringify(body)});
   recordarRespuesta(r);mostrar(r);if(['Lote actualizado','Estado actualizado','Marcaciones guardadas'].includes(r.titulo))document.dispatchEvent(new CustomEvent('aurora:data-changed',{detail:{source:'azoe'}}));if(!r.pedirFecha){date.value='';mostrarFecha(false);}status.textContent='';
  }catch(e){status.textContent='';mostrarError('Azoe · no se pudo comprobar el resultado',operando||confirmToken?'Revisa el registro antes de repetir la operación. Cierra y vuelve a abrir Azoe para recuperar la conversación.':'Comprueba la conexión. Cierra y vuelve a abrir Azoe antes de continuar. Si solicitaste un cambio, verifica el registro antes de repetirlo.');loaded=false;}
  finally{lock(false);if(!panel.hidden&&!fechaPendiente)input.focus({preventScroll:true});}
 }
 form.addEventListener('submit',e=>{e.preventDefault();const q=input.value.trim();if(q)enviar(q);else if(fechaPendiente&&date.value)enviar('Consultar fecha');});
 clear.addEventListener('click',async()=>{if(busy||!loaded)return;lock(true);try{const v=await request(root.dataset.endpoint+'/limpiar',{method:'POST',headers:{[header]:csrf}});window.AzoeWorkspace?.reset();fechaPendiente=false;date.value='';mostrarFecha(false);vista(v);status.textContent='';}catch(e){status.textContent='';mostrarError('Azoe · conversación','No se pudo comprobar si se limpió la conversación. Cierra y vuelve a abrir Azoe antes de continuar.');loaded=false;}finally{lock(false);if(!panel.hidden)input.focus({preventScroll:true});}});
})();