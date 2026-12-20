/* Aurora Global Search: guarded local destinations and explicit record queries; floating glass presentation. */
(()=>{
 'use strict';
 const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 function search(destinations,term,limit=10){
   const q=norm(String(term??'').slice(0,100));if(!q)return destinations.slice(0,limit);
   const words=q.split(' ');
   return destinations.map((d,i)=>{
     const all=[norm(d.label),...d.aliases.map(norm)];
     return {d,i,rank:all.includes(q)?0:all.some(s=>s.startsWith(q))?1:words.every(w=>all.some(s=>s.includes(w)))?2:3};
   }).filter(x=>x.rank<3).sort((a,b)=>a.rank-b.rank||a.i-b.i).slice(0,limit).map(x=>x.d);
 }
 function entries(registry,base,origin,anchors,homeControl){
   const links=Array.from(anchors);
   return registry.menuDestinations({base,origin,anchors:links,homeControl}).flatMap(d=>{
     const resolved=registry.resolve(d.id,{},base);
     const control=d.strategy==='surface'?homeControl:links.find(a=>a.dataset.agDestination===d.id&&a.origin===origin&&a.pathname===resolved.path&&!a.search&&!a.hash&&!a.username&&!a.password&&!a.hasAttribute('download')&&(!a.target||a.target==='_self'));
     return control?[{...d,control}]:[];
   });
 }
 function recordInput(kind,raw){
   const q=String(raw??'').trim();
   if(q.length>80)return null;
   if(kind==='spv')return /^[0-9]{4,50}$/.test(q)?q:null;
   if(kind==='documento')return /^[A-Za-z0-9][A-Za-z0-9.-]{2,39}$/.test(q)?q:null;
   if(kind==='nombre')return /^[\p{L}\p{M}][\p{L}\p{M} .’'\-]{2,79}$/u.test(q)&&(q.match(/\p{L}/gu)||[]).length>=3?q:null;
   return null;
 }
 function recordResult(registry,base,kind,item){
   const dest=kind==='spv'?'restauracion-detalle':'cliente-detalle';
   if(!item||item.destinationId!==dest||typeof item.id!=='string'||typeof item.label!=='string'||typeof item.detail!=='string')return null;
   const resolved=registry.resolve(dest,{id:item.id},base);
   return resolved?{path:resolved.path,label:item.label,detail:item.detail}:null;
 }
 function shortcutToken(kind,item){
   if(kind==='destinos')return typeof item?.id==='string'&&item.id!=='home-workspace'&&item.strategy!=='surface'?'nav:'+item.id:null;
   if(typeof item?.id!=='string'||!(/^[1-9][0-9]{0,18}$/).test(item.id))return null;
   if(kind==='spv'&&item.destinationId==='restauracion-detalle'&&typeof item.label==='string'&&/^[0-9]{4,50}$/.test(item.label))return 'record:restauracion-detalle:'+item.id+':'+item.label.slice(-4);
   if(['nombre','documento'].includes(kind)&&item.destinationId==='cliente-detalle')return 'record:cliente-detalle:'+item.id;
   return null;
 }
 let selectorOpen=null,selectorClose=null;
 window.AuroraGlobalSearch=Object.freeze({search,entries,recordInput,recordResult,shortcutToken,openSelector:(home,choose)=>selectorOpen?.(home,choose)===true,closeSelector:()=>selectorClose?.()});
 if(typeof document==='undefined')return;
 function init(){
   const launch=document.getElementById('ag-search-launch'),registry=window.AuroraNavigationRegistry;
   if(!launch||!registry||document.getElementById('ag-global-search'))return;
   const d=document.createElement('dialog');if(typeof d.showModal!=='function')return;
   d.id='ag-global-search';d.setAttribute('aria-labelledby','ag-search-title');
   const heading=document.createElement('div');heading.className='ag-search-heading';
   const h=document.createElement('h2');h.id='ag-search-title';h.textContent='Buscar en Asuras';
   const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Cerrar búsqueda');heading.append(h);
   const label=document.createElement('label');label.htmlFor='ag-search-input';label.textContent='Buscar destinos y funciones';
   const input=document.createElement('input');input.id='ag-search-input';input.type='search';input.maxLength=100;input.autocomplete='off';input.placeholder='Ej. marcaciones, perfil, reportes';
   const status=document.createElement('p');status.setAttribute('role','status');status.setAttribute('aria-atomic','true');
   const list=document.createElement('div');list.dataset.agSearchResults='';list.setAttribute('role','group');list.setAttribute('aria-label','Resultados de búsqueda');
   const modeLabel=document.createElement('label');modeLabel.htmlFor='ag-search-kind';modeLabel.textContent='Tipo de búsqueda';
   const mode=document.createElement('select');mode.id='ag-search-kind';
   for(const [value,text] of [['destinos','Apartados y funciones'],['spv','SPV'],['documento','Documento exacto'],['nombre','Nombre del cliente']]){
     const opt=document.createElement('option');opt.value=value;opt.textContent=text;mode.append(opt);
   }
   const submit=document.createElement('button');submit.type='button';submit.textContent='Buscar registros';submit.hidden=true;
   const controls=document.createElement('div');controls.className='ag-search-controls';
   const row=document.createElement('div');row.className='ag-search-input-row';
   const glyph=document.createElement('i');glyph.className='fa-solid fa-magnifying-glass';glyph.setAttribute('aria-hidden','true');
   row.append(glyph,input,close);
   label.className='ag-search-sr-label';
   const options=document.createElement('div');options.className='ag-search-options';
   options.append(modeLabel,mode,submit);
   controls.append(heading,label,row,options);
   d.append(controls,status,list);document.body.append(d);
   const base=launch.dataset.base||'/';
   const available=()=>entries(registry,base,location.origin,document.querySelectorAll('.asuras-glass-nav a[data-ag-destination],#sidebar-wrapper a[data-ag-destination]'),document.getElementById('ag-home-launch'));
   let revoked=false;
   const sessionRevoked=()=>revoked||!!window.AuroraContinuity?.isRevoked?.();
   const blocked=()=>sessionRevoked()||!!document.querySelector('.modal.show,.modal[aria-modal="true"],dialog[open],[data-ag-news-active="true"]')||!!window.AuroraBusiness?.busy?.();
   let selector=null,prior=null,request=null,generation=0,closing=false,closeTimer=0,entryTimer=0;
   const reduced=()=>!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
   function clearMotion(){
     clearTimeout(closeTimer);clearTimeout(entryTimer);closeTimer=entryTimer=0;
     closing=false;controls.inert=false;list.inert=false;
     d.classList.remove('ag-search-closing','ag-search-entering');
   }
   function enterMotion(){
     clearMotion();
     if(reduced())return;
     d.classList.add('ag-search-entering');
     entryTimer=setTimeout(()=>{entryTimer=0;d.classList.remove('ag-search-entering');},400);
   }
   function requestClose(){
     if(!d.open||closing)return;
     abort(); // Invalidate pending results before the first exit frame.
     if(reduced()){hide();return;}
     closing=true;controls.inert=true;list.inert=true;
     clearTimeout(entryTimer);entryTimer=0;d.classList.remove('ag-search-entering');
     d.classList.add('ag-search-closing');
     input.blur(); // Let the system keyboard retract; the native dialog still blocks the page.
     closeTimer=setTimeout(()=>{if(closing&&d.open)hide();},210);
   }
   const scope=()=>document.querySelector('meta[name="asuras-continuity-scope"]')?.content||'';
   const account=()=>document.querySelector('meta[name="asuras-shell-account"]')?.content||'';
   function abort(){generation++;request?.abort();request=null;submit.disabled=false;}
   function resetMode(){mode.value='destinos';submit.hidden=true;label.textContent='Buscar destinos y funciones';input.placeholder='Ej. marcaciones, perfil, reportes';}
   async function records(){
     if(!d.open||closing)return;
     if(sessionRevoked()){hide(false);return;}
     const kind=mode.value,q=recordInput(kind,input.value),stamp=scope(),owner=account();
     abort();list.replaceChildren();
     if(!q){status.textContent='Revisa el tipo y el formato de búsqueda.';return;}
     if(!stamp||!owner||!window.AuroraShield?.request){status.textContent='No se pudo verificar la sesión.';return;}
     const current=++generation,controller=new AbortController();request=controller;submit.disabled=true;
     status.textContent='Buscando registros…';
     const live=()=>d.open&&!closing&&generation===current&&!sessionRevoked()&&!controller.signal.aborted&&scope()===stamp&&account()===owner;
     try{
       const url=base.replace(/\/$/,'')+'/api/aurora/search';
       const res=await window.AuroraShield.request(url,{method:'POST',body:new URLSearchParams({kind,query:q,scope:stamp}),signal:controller.signal,headers:{Accept:'application/json'}});
       if(!live())return;
       if(!res.ok){status.textContent=res.status===429?'Espera un momento antes de consultar nuevamente.':res.status===403||res.status===401?'No se pudo verificar el acceso.':'No se pudo completar la consulta.';return;}
       if(!(res.headers.get('content-type')||'').includes('application/json'))throw Error('invalid response');
       const payload=await res.json();if(!live())return;
       if(!Array.isArray(payload.results)||payload.results.length>10||typeof payload.truncated!=='boolean')throw Error('invalid result');
       const results=payload.results.map(item=>recordResult(registry,base,kind,item));
       if(results.some(x=>!x))throw Error('invalid result');
       status.textContent=results.length?(results.length+' coincidencias'+(payload.truncated?' (hay más; precisa la búsqueda).':'.')):'No se encontraron registros.';
       for(const [i,result] of results.entries()){
         if(selector){
           const token=shortcutToken(kind,payload.results[i]);
           if(!token)continue;
           const pick=document.createElement('button');pick.type='button';pick.className='ag-search-result';pick.textContent=result.label;
           const detail=document.createElement('small');detail.textContent=result.detail+' · Añadir';pick.append(detail);
           pick.addEventListener('click',()=>{if(live())select(token);});list.append(pick);continue;
         }
         const a=document.createElement('a');a.href=result.path;a.textContent=result.label;
         const detail=document.createElement('small');detail.textContent=result.detail;a.append(detail);a.classList.add('ag-search-result');
         a.addEventListener('click',e=>{
           if(!live()||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.button!==0){e.preventDefault();return;}
           // Leave link connected until normal AuroraConfirm/Core handlers have processed the event.
           hide(false,true);launch.focus({preventScroll:true});
         });
         list.append(a);
       }
     }catch(e){if(live())status.textContent='No se pudo completar la consulta. Comprueba la sesión o la conexión.';}
     finally{if(generation===current){request=null;submit.disabled=false;}}
   }
   function hide(restore=true,keepLinks=false){
     if(!d.open)return;
     const focus=prior?.isConnected?prior:launch;prior=null;selector=null;delete d.dataset.selector;h.textContent="Buscar en Asuras";clearMotion();d.close();
     abort();launch.setAttribute('aria-expanded','false');input.value='';resetMode();if(!keepLinks)list.replaceChildren();else queueMicrotask(()=>{if(!d.open)list.replaceChildren();});status.textContent='';
     if(restore)focus.focus({preventScroll:true});
   }
   function render(){
     if(closing)return;
     if(sessionRevoked()){hide(false);return;}
     const renderedScope=scope(),renderedAccount=account();
     abort();const q=input.value;list.replaceChildren();
     if(mode.value!=='destinos'){status.textContent=q?'Pulsa Buscar registros para realizar la consulta.':'Ingresa el dato que deseas buscar.';return;}
     const results=search(available().filter(r=>!selector||shortcutToken("destinos",r)),q);
     status.textContent=results.length?results.length+' destinos disponibles':(/\d/.test(q)?'Selecciona SPV o Documento. Si es una fecha, utiliza los filtros del módulo correspondiente.':'No se encontraron destinos.');
     for(const result of results){
       const button=document.createElement('button');button.type='button';button.textContent=result.label+(selector?" · Añadir":"");button.classList.add('ag-search-result');
       button.addEventListener('click',()=>{
         if(!d.open||closing)return;
         if(sessionRevoked()||renderedScope!==scope()||renderedAccount!==account()){hide(false);return;}
         const fresh=available().find(x=>x.id===result.id);if(!fresh||!fresh.control.isConnected){render();return;}
         if(selector){select(shortcutToken("destinos",fresh));return;}
         hide(false);launch.focus({preventScroll:true});
         // Original server-rendered control: AuroraConfirm and Core retain ownership.
         fresh.control.click();
       });list.append(button);
     }
   }
   function select(token){
     const selection=selector;
     if(!selection||!token||closing||sessionRevoked()||!selection.home.open||selection.scope!==scope()||selection.account!==account())return;
     hide();selection.choose(token);
   }
   selectorOpen=(home,choose)=>{
     if(sessionRevoked()||d.open||home?.id!=='ag-home-control'||!home.open||typeof choose!=='function'||!scope()||!account()||window.AuroraBusiness?.busy?.()||[...document.querySelectorAll('dialog[open],.modal.show,.modal[aria-modal="true"],[data-ag-news-active="true"]')].some(el=>el!==home))return false;
     selector={home,choose,scope:scope(),account:account()};d.dataset.selector='true';h.textContent='Elegir acceso';
     if(open(true))return true;selector=null;delete d.dataset.selector;h.textContent='Buscar en Asuras';return false;
   };
   selectorClose=()=>{if(selector)hide(false);};
   function open(forSelector=false){
     if(sessionRevoked()||d.open||(!forSelector&&blocked()))return false;
     prior=document.activeElement;input.value='';resetMode();render();
     try{enterMotion();d.showModal();launch.setAttribute('aria-expanded','true');input.focus({preventScroll:true});return true;}
     catch(e){clearMotion();prior=null;return false;}
   }
   launch.hidden=false;launch.addEventListener('click',()=>open());close.addEventListener('click',requestClose);
   input.addEventListener('input',render);
   mode.addEventListener('change',()=>{
     submit.hidden=mode.value==='destinos';
     label.textContent=({destinos:'Buscar destinos y funciones',spv:'SPV completo o últimos cuatro dígitos',documento:'Documento exacto',nombre:'Nombre (mínimo tres letras)'})[mode.value];
     input.placeholder=mode.value==='destinos'?'Ej. marcaciones, perfil, reportes':'Ingresa el dato';
     render();input.focus();
   });
   submit.addEventListener('click',records);
   d.addEventListener('cancel',e=>{e.preventDefault();requestClose()});
   d.addEventListener('click',e=>{
     if(e.target===d||e.target===list||e.target===controls)requestClose();
   });
   d.addEventListener('close',()=>{
     // A native/external close must not retain a pending request or a timer.
     if(d.open||prior===null)return;
     selector=null;delete d.dataset.selector;h.textContent="Buscar en Asuras";
     const focus=prior.isConnected?prior:launch;prior=null;clearMotion();abort();
     launch.setAttribute('aria-expanded','false');input.value='';resetMode();list.replaceChildren();status.textContent='';
     focus.focus({preventScroll:true});
   });
   d.addEventListener('keydown',e=>{
     if(closing){e.preventDefault();return;}
     if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
     if(e.key==='Enter'&&e.target===input&&mode.value!=='destinos'){e.preventDefault();if(!submit.disabled)records();return;}
     const items=[...list.querySelectorAll('button,a[href]')];if(!items.length)return;
     const i=items.indexOf(document.activeElement);
     if(e.target!==input&&!items.includes(e.target))return; // Preserve native control behavior.
     if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();items[i<0?(e.key==='ArrowDown'?0:items.length-1):(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();}
     else if(e.key==='Enter'&&e.target===input){e.preventDefault();items[0].click();}
   });
   document.addEventListener('keydown',e=>{
     if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'){
       if(blocked())return;e.preventDefault();open();
     }
   });
   document.addEventListener('show.bs.modal',()=>hide(false));
   document.addEventListener('aurora:layout-session-revoked',()=>{revoked=true;hide(false);});
   window.addEventListener('pagehide',()=>hide(false));
   window.addEventListener('pageshow',e=>{if(e.persisted)hide(false);});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();

