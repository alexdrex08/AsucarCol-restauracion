/* Explicit lifecycle adapters. Never run scripts embedded in downloaded HTML. */
(()=>{
'use strict';
const bound=new WeakSet();let pending=0;
const once=(el,fn)=>{if(!el||bound.has(el))return;bound.add(el);fn(el);};
const notice=(near,text)=>{let p=near.querySelector('.ag-business-notice');if(!p){p=document.createElement('p');p.className='alert alert-warning ag-business-notice';p.setAttribute('role','status');near.prepend(p);}p.textContent=text;};
const ask=(title,msg,yes='Confirmar')=>window.AuroraConfirm.ask(title,msg,{no:'Cancelar',yes});
const fmt=new Intl.NumberFormat('es-CO',{maximumFractionDigits:0});
function hidden(f,n,v){let x=f.querySelector('input[name="'+n+'"]');if(!x){x=document.createElement('input');x.type='hidden';x.name=n;f.append(x);}x.value=v==null?'':String(v);}
function marc(root){
 for(const input of root.querySelectorAll('input[name="valor"]'))once(input,x=>{
   x.addEventListener('blur',()=>{const raw=x.value.trim().replace(/^\$\s*/,'');if(/^\d+$|^\d{1,3}(\.\d{3})+$/.test(raw)){const n=Number(raw.replace(/\./g,''));if(Number.isSafeInteger(n))x.value='$ '+fmt.format(n);}});
   x.addEventListener('focus',()=>{const raw=x.value.trim().replace(/^\$\s*/,'');if(/^\d+$|^\d{1,3}(\.\d{3})+$/.test(raw))x.value=raw.replace(/\./g,'');});
 });
 for(const f of root.querySelectorAll('form[data-confirmacion]'))once(f,form=>{
   form.addEventListener('submit',async e=>{
     e.preventDefault();if(pending)return;pending++;
     const data=new FormData(form),tipo=form.dataset.confirmacion,button=form.querySelector('button[type="submit"]');if(button)button.disabled=true;
     try{
       const endpoint=new URL(form.action,location.href);endpoint.pathname=endpoint.pathname.replace(/\/(dia|presupuesto|asesor)$/,'/confirmacion');
       endpoint.search=new URLSearchParams({tipo,fecha:data.get(tipo==='presupuesto'?'inicio':'fecha'),codigo:data.get('codigo')||''}).toString();
       const response=await fetch(endpoint,{credentials:'same-origin',headers:{Accept:'application/json'},cache:'no-store'});
       if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw Error();
       const estado=await response.json();
       const detalle=(estado.detalle?estado.detalle+' ':'')+(tipo==='presupuesto'?'Nuevo presupuesto: '+data.get('valor'):tipo==='dia'?'Nuevas cantidades A: '+data.get('cantidadA')+', B: '+data.get('cantidadB'):'Marcaciones: '+data.get('marcaciones')+', facturas: '+data.get('facturas'));
       if((estado.id!=null||tipo==='presupuesto')&&!await ask(tipo==='presupuesto'?'Confirmar presupuesto':'Reemplazar registro',detalle))return;
       if([...data].some(([k,v])=>new FormData(form).get(k)!==v)||!form.isConnected){notice(form,'Cambió el formulario. Comprueba los datos nuevamente.');return;}
       // Preserve native POST/redirect and server-side version/CSRF validation.
       // The native beforeunload guard will warn if other windows/drafts would be lost.
       hidden(form,'idConfirmado',estado.id);hidden(form,'versionConfirmada',estado.version);hidden(form,'confirmado',tipo==='presupuesto'?'true':'false');
       document.dispatchEvent(new CustomEvent('aurora:confirmed-submit',{detail:{form}}));
       HTMLFormElement.prototype.submit.call(form);
     }catch(err){notice(form,'No se pudo comprobar el registro. Revisa la conexión y vuelve a intentar.');}
     finally{pending--;if(button)button.disabled=false;}
   });
 });
 const mes=root.querySelector('#periodo'),sem=root.querySelector('#semana');once(mes,m=>m.addEventListener('change',()=>{if(sem)sem.value='';}));
 for(const a of root.querySelectorAll('[data-glass-open]'))once(a,el=>el.addEventListener('click',()=>{const d=root.querySelector('#'+el.dataset.glassOpen);if(d)d.open=true;}));
 const a=root.querySelector('#cantidadA'),b=root.querySelector('#cantidadB'),out=root.querySelector('#marcacion-total-preview');
 const actualizar=()=>{if(!out)return;const x=Number(a?.value),y=Number(b?.value);out.textContent=Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<=1000000&&y<=1000000?'$ '+fmt.format(x*15000+y*27000):'—';};
 if(a&&b&&out){once(a,x=>x.addEventListener('input',actualizar));once(b,x=>x.addEventListener('input',actualizar));actualizar();}
 const form=root.querySelector('#marcacion-exportar'),tipo=form?.querySelector('#export-tipo');
 once(tipo,t=>{const update=()=>form.querySelectorAll('[data-export-tipos]').forEach(el=>{const active=el.dataset.exportTipos.split(' ').includes(t.value);el.classList.toggle('d-none',!active);el.querySelectorAll('input').forEach(i=>{i.disabled=!active;i.required=active;});});t.addEventListener('change',update);update();});
}
function restauraciones(root){once(root,()=>{
 const by=id=>root.querySelector('#'+id),rows=()=>[...root.querySelectorAll('#tablaRestauraciones tr[data-estado]')],checks=()=>[...root.querySelectorAll('.check-restauracion')];
 const page=inicializarPaginacionYBusqueda({root,tablaId:'tablaRestauraciones',paginacionId:'paginacion',inputId:'buscarRestauracion',filtrosSelect:[{id:'filtroEstado',attr:'estado'},{id:'filtroTipo',attr:'tipo'}],btnLimpiarId:'limpiarFiltros',inputsAdicional:['filtroFecha'],inputsLimpiar:['filtroFecha'],filasPorPagina:window.MC_CONFIG?.itemsPorPagina||5,filtroAdicional:f=>!by('filtroFecha')?.value||!f.dataset.fecha||f.dataset.fecha===by('filtroFecha').value});
 for(const [id,pred] of [['contadorProceso',e=>!['Entregado','Devuelto Taller','Finalizado'].includes(e)],['contadorEntregados',e=>e==='Entregado'],['contadorDevueltos',e=>e==='Devuelto Taller']])if(by(id))by(id).textContent=rows().filter(x=>pred(x.dataset.estado)).length;
 const count=()=>{if(by('contadorSeleccionadas'))by('contadorSeleccionadas').textContent=checks().filter(x=>x.checked).length+' seleccionadas';};
 by('checkAll')?.addEventListener('change',e=>{checks().forEach(c=>c.checked=e.target.checked);count();});checks().forEach(c=>c.addEventListener('change',count));
 const orden=rows();by('agruparPorGuia')?.addEventListener('change',e=>{const sorted=e.target.checked?[...orden].sort((a,b)=>(a.dataset.guia||'SIN_GUIA').localeCompare(b.dataset.guia||'SIN_GUIA')):orden;let prev=null;sorted.forEach((x,i)=>{const guia=x.dataset.guia||'SIN_GUIA';x.classList.toggle('guia-group-start',e.target.checked&&i>0&&guia!==prev);prev=guia;x.parentElement.append(x);});page.reiniciar();});
 root.querySelector('[data-ag-asignar-guia]')?.addEventListener('click',async()=>{
   if(pending)return;const ids=checks().filter(c=>c.checked).map(c=>Number(c.value)),numeroGuia=by('inputNumeroGuia')?.value.trim();if(!ids.length||!numeroGuia){notice(root,'Selecciona restauraciones e ingresa la guía.');return;}
   pending++;let ok=false;
   try{if(!await ask('Asignar guía','¿Asignar la guía '+numeroGuia+' a '+ids.length+' restauraciones seleccionadas?','Sí, asignar'))return;
     const base=document.getElementById('azoe-root')?.dataset.base?.replace(/\/$/,'')||'';
     const res=await window.AuroraShield.request(base+'/api/restauraciones/asignar-guia',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids,numeroGuia})});if(!res.ok||res.redirected)throw Error();ok=true;
   }catch(e){notice(root,'No se pudo comprobar la asignación. Revisa las guías antes de repetir.');}finally{pending--;}
   if(ok){document.dispatchEvent(new CustomEvent('aurora:data-changed',{detail:{source:'business',change:{modulo:'restauraciones',restauraciones:ids}}}));if(window.AuroraCore?.enabled)window.AuroraCore.refresh();else location.reload();}
 });
});}
function clientes(root){once(root,()=>{
 const by=id=>root.querySelector('#'+id);
 inicializarPaginacionYBusqueda({root,tablaId:'contenedorClientes',paginacionId:'paginacionClientes',inputId:'filtroBuscar',selectorItem:'.cliente-card',filasPorPagina:window.MC_CONFIG?.itemsPorPagina||5,filtroAdicional:tarjeta=>{const s=by('filtroBuscar')?.value.trim().toLowerCase()||'';return !s||(tarjeta.dataset.nombre||'').includes(s)||(tarjeta.dataset.identificacion||'').includes(s);}});
 root.querySelectorAll('[data-ag-delete-name]').forEach(b=>b.addEventListener('click',async()=>{if(pending)return;pending++;try{if(!await ask('Eliminar cliente','¿Eliminar a '+b.dataset.agDeleteName+'? Esta acción no se puede deshacer.','Eliminar'))return;
   const f=b.closest('form');if(f?.isConnected)HTMLFormElement.prototype.submit.call(f);
 }finally{pending--;}}));
});}
function mount(root){if(!root)return;if(root.dataset.agView==='marcaciones')marc(root);if(root.dataset.agView==='restauraciones')restauraciones(root);if(root.dataset.agView==='clientes')clientes(root);}
window.AuroraBusiness=Object.freeze({mount,busy:()=>pending>0});mount(document.querySelector('main[data-ag-view]'));
})();