/* 6.3 P3 — persistent Home, reviewed widgets and gallery; no business writes. */
(()=>{
 'use strict';
 const launch=document.getElementById('ag-home-launch'),d=document.getElementById('ag-home-control');
 const P=window.AuroraLayoutPreferences,E=window.AuroraLayoutEditor,W=window.AuroraHomeWidgets,C=window.AuroraWidgetCatalog,R=window.AuroraWidgetReader;
 if(!launch||!d||!P||!E||!W||!C||!R||typeof d.showModal!=='function')return;
 const $=s=>d.querySelector(s),grid=$('[data-hws-grid]'),host=$('[data-hws-editor]'),gallery=$('[data-hws-gallery]'),
   options=$('[data-hws-options]'),add=$('[data-hws-add]'),refresh=$('[data-hws-refresh]'),retry=$('[data-hws-retry]'),status=$('[data-hws-status]');
 if(!grid||!host||!gallery||!options||!add||!refresh||!retry||!status)return;
 const identity=()=>window.AuroraContinuity?.isRevoked?.()?null:{
   scope:document.querySelector('meta[name="asuras-continuity-scope"]')?.content||'',
   account:document.querySelector('meta[name="asuras-shell-account"]')?.content||''};
 const base=document.getElementById('azoe-root')?.dataset.base;
 if(typeof base!=='string')return;
 let entry=null,closing=false,lastReadAt=0;
 const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const button=(title,fn,cls='')=>{const b=make('button',cls,title);b.type='button';b.addEventListener('click',fn);return b;};
 const say=message=>{status.textContent=message;};
 const live=e=>!!e&&entry===e&&d.open&&e.stamp===JSON.stringify(identity());
 const route=()=>[...document.querySelectorAll('#sidebar-wrapper a[href],.asuras-glass-nav a[href]')].find(a=>
   a.origin===location.origin&&a.pathname===base.replace(/\/$/,'')+'/marcaciones'&&!a.search&&!a.hash)?.href||null;
 function widget(p,data,preview=false){
   const model=W.info(p,data,{preview}),card=make(preview?'span':'article','hws-widget');
   card.dataset.state=model.state;card.dataset.w=String(p.w);card.dataset.h=String(p.h);
   card.style.gridColumn=(p.x+1)+' / span '+p.w;card.style.gridRow=(p.y+1)+' / span '+p.h;
   const title=make(preview?'span':'h3','hws-widget-title',model.title),value=make('strong','hws-value',model.value);
   card.append(title,value);
   for(const detail of model.details)card.append(make('small','hws-detail',detail));
   if(model.progress!==null){const bar=make('progress','hws-progress');bar.max=100;bar.value=model.progress;bar.setAttribute('aria-label','Cumplimiento visual, hasta 100 por ciento');card.append(bar);}
   if(!preview&&p.h>=2&&route()){const link=make('a','hws-module-link','Abrir Marcaciones');link.href=route();link.addEventListener('click',()=>forceClose());card.append(link);}
   return card;
 }
 function render(e){
   if(!live(e))return;
   grid.replaceChildren();
   const placements=e.confirmed?.placements||[];
   grid.dataset.adapted=String(!!e.confirmed&&!W.fitted(e.confirmed));
   if(!placements.length){const empty=make('div','hws-empty',e.confirmed?'Tu Home está vacío.':e.busy?'Cargando tu organización…':'Organización no disponible.');
     if(e.confirmed&&e.editor)empty.append(button('Añadir widgets',()=>{e.editor.open();openGallery();}));grid.append(empty);return;}
   const values=e.reader.state().values;
   for(const p of W.order(placements))grid.append(widget(p,route()?values.find(v=>v.typeId===p.sectionType):null));
 }
 function controls(e){
   if(!live(e))return;
   retry.hidden=e.ready||e.busy;retry.disabled=e.busy;refresh.hidden=!e.ready||!e.confirmed?.placements.length;
   refresh.disabled=e.reading||e.busy;const editing=e.editor?.state().phase==='editing';
   add.hidden=!editing;add.disabled=!!e.editor?.state().gesture;
   d.dataset.editing=String(!!editing);
 }
 function destroyEditor(e){e.editor?.destroy();e.editor=null;host.replaceChildren();}
 function editChange(e,editing){
   if(!live(e))return;
   controls(e);
   if(!editing&&gallery.open)gallery.close();
   if(!editing&&e.stale)queueRead(e);
 }
 function mountEditor(e){
   destroyEditor(e);
   if(!e.ready||e.busy||!e.confirmed||!W.fitted(e.confirmed))return;
   const mounted=E.mount({host,content:grid,surface:W.surface,grid:W.grid,candidate:e.confirmed,cellHeight:86,
     allowRemove:true,animateReflow:true,summary:p=>({title:C.get(p.sectionType).title,detail:W.descriptions[p.sectionType]}),
     onApply:c=>void save(e,c),onEditChange:editing=>editChange(e,editing)});
   if(mounted.ok)e.editor=mounted.value;
 }
 function applySnapshot(e,snapshot){
   e.confirmed=snapshot.layouts['home-workspace']||W.empty(snapshot.revision);e.ready=true;
   mountEditor(e);controls(e);render(e);
   if(!W.fitted(e.confirmed))say('La distribución guardada supera el espacio inicial. Se muestran todos los widgets en lista. Puedes restablecer tus organizaciones desde Inicio.');
 }
 function queueRead(e){
   if(!live(e))return;
   clearTimeout(e.readTimer);
   const generation=++e.readGen;
   e.reader.clear();e.reading=false;
   const types=route()?[...new Set(e.confirmed?.placements.map(p=>p.sectionType)||[])]:[];
   if(!types.length){render(e);controls(e);return;}
   e.reading=true;e.stale=false;
   const delay=Math.max(0,850-(Date.now()-lastReadAt));
   e.readTimer=setTimeout(async()=>{
     if(!live(e))return;
     lastReadAt=Date.now();
     const task=e.reader.refresh(types);render(e);controls(e);
     await task;if(!live(e)){if(entry===e)forceClose();return;}if(generation!==e.readGen)return;
     // A replaced read cannot mark the current one complete.
     if(e.reader.state().values.some(v=>v.state==='loading'))return;
     e.reading=false;render(e);controls(e);
   },delay);
   render(e);controls(e);
 }
 async function load(e){
   if(!live(e)||e.busy)return;
   e.busy=true;e.ready=false;destroyEditor(e);controls(e);say('Cargando organización…');
   const result=await e.client.load();
   if(!live(e)){if(entry===e)forceClose();return;}
   e.busy=false;
   if(!result.ok){e.confirmed=null;e.reader.clear();say('No se pudo consultar tu organización. Pulsa Recargar para intentarlo nuevamente.');render(e);controls(e);return;}
   say('');applySnapshot(e,result.snapshot);queueRead(e);
 }
 async function save(e,candidate){
   if(!live(e)||!e.ready||e.busy||!W.fitted(candidate))return;
   if(JSON.stringify(candidate.placements)===JSON.stringify(e.confirmed.placements)){say('Sin cambios.');render(e);return;}
   e.busy=true;destroyEditor(e);controls(e);say('Guardando organización…');
   const result=await e.client.save(candidate);
   if(!live(e)){if(entry===e)forceClose();return;}
   e.busy=false;
   if(!result.ok){if(result.code==='session-unverified'){forceClose();return;}e.ready=false;e.client.clear();say(result.code==='revision-conflict'?'Otra sesión cambió la organización. Recarga antes de editar.':'No se pudo confirmar el guardado. Recarga para verificar la distribución.');controls(e);render(e);retry.focus();return;}
   say('Organización guardada.');applySnapshot(e,result.snapshot);queueRead(e);host.querySelector('.ale-edit')?.focus();
 }
 function openGallery(){
   const e=entry;if(!live(e)||!e.editor||e.editor.state().phase!=='editing'||e.editor.state().gesture||gallery.open)return;
   options.replaceChildren();
   if(!route()){options.append(make('p','','No hay categorías de widgets disponibles para esta cuenta.'));}
   else for(const category of W.categories){
     const section=make('section','hws-category'),heading=make('h3','',category.title),cards=make('div','hws-gallery-cards');
     section.append(heading,cards);
     for(const type of category.types){
       const descriptor=C.get(type),group=make('section','hws-gallery-item');
       group.append(make('h4','',descriptor.title),make('p','hws-description',W.descriptions[type]));
       for(const size of descriptor.dimensionConstraints.allowedShapes){
         const p={sectionType:type,x:0,y:0,w:size.w,h:size.h};
         const tile=make('button','hws-preview-choice');tile.type='button'; // preview has no data or links
         tile.replaceChildren(widget(p,null,true),make('span','hws-size-label','Añadir · '+size.w+' × '+size.h));
         tile.setAttribute('aria-label','Añadir '+descriptor.title+', '+size.w+' por '+size.h);
         tile.addEventListener('click',()=>{
           if(!live(e)||!route()||!e.editor||e.editor.state().phase!=='editing')return;
           const id=W.instanceId(globalThis.crypto);
           if(!id){say('No se pudo crear una instancia segura.');gallery.close();return;}
           const spot=W.findSlot(e.editor.state().candidate,type,size.w,size.h,id);
           if(!spot){say('No hay espacio libre para ese tamaño. Mueve o quita un widget para continuar.');gallery.close();return;}
           const result=e.editor.perform({kind:'add',placement:spot});
           if(result.ok){gallery.close();say('Widget añadido al borrador. Guarda para confirmar.');}
           else{gallery.close();say('No se pudo colocar el widget.');}
         });group.append(tile);
       }
       cards.append(group);
     }options.append(section);
   }
   gallery.showModal();gallery.querySelector('[data-hws-gallery-close]')?.focus();
 }
 function dispose(){
   const e=entry;entry=null;if(!e)return;
   clearTimeout(e.readTimer);e.reader.close();e.client.close();destroyEditor(e);
   if(gallery.open)gallery.close();options.replaceChildren();grid.replaceChildren();say('');
 }
 function forceClose(){dispose();if(d.open)d.close();launch.setAttribute('aria-expanded','false');}
 async function close(){
   const e=entry;if(closing||!d.open)return;
   if(e?.busy&&e.client.state().status==='saving'){say('Espera a que termine el guardado.');return;}
   closing=true;
   try{
     if(e?.editor?.state().dirty){
       const accepted=window.AuroraConfirm?.ask?await window.AuroraConfirm.ask('Cambios sin guardar','¿Cerrar Home sin guardar la distribución?'):window.confirm('¿Cerrar Home sin guardar la distribución?');
       if(!accepted||entry!==e)return;
     }
     forceClose();
   }finally{closing=false;}
 }
 function open(){
   if(closing)return;if(d.open){void close();return;}
   if(document.querySelector('dialog[open],.modal.show'))return;
   const id=identity();if(!id?.scope||!id?.account)return;
   let client,reader;try{client=P.createClient({base,identity});reader=R.createReader({base,identity});}catch{return;}
   const e={stamp:JSON.stringify(id),client,reader,confirmed:null,editor:null,ready:false,busy:false,reading:false,stale:false,readGen:0,readTimer:null};
   entry=e;d.showModal();launch.setAttribute('aria-expanded','true');controls(e);void load(e);render(e);
 }
 launch.addEventListener('click',open);
 add.addEventListener('click',openGallery);
 refresh.addEventListener('click',()=>{if(entry)queueRead(entry);});
 retry.addEventListener('click',()=>{if(entry)void load(entry);});
 d.querySelectorAll('[data-hws-close]').forEach(b=>b.addEventListener('click',close));
 gallery.querySelector('[data-hws-gallery-close]').addEventListener('click',()=>gallery.close());
 gallery.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();gallery.close();});
 gallery.addEventListener('close',()=>{if(d.open&&!add.hidden)add.focus();});
 d.addEventListener('cancel',e=>{if(e.defaultPrevented)return;e.preventDefault();void close();});
 d.addEventListener('click',e=>{if(gallery.open||entry?.editor?.state().phase==='editing')return;
   if(e.target===d||e.target===grid)void close();
 });
 d.addEventListener('close',()=>{if(d.open)return;dispose();launch.setAttribute('aria-expanded','false');launch.focus({preventScroll:true});});
 document.addEventListener('aurora:data-changed',()=>{const e=entry;if(!live(e))return;e.reader.markStale();e.stale=true;render(e);if(e.editor?.state().phase!=='editing')queueRead(e);});
 document.addEventListener('aurora:layout-session-revoked',forceClose);
 window.addEventListener('pagehide',forceClose);
 const dirty=()=>!!entry?.editor?.state().dirty||entry?.client.state().status==='saving';
 window.AuroraConfirm?.registerDirty(dirty);
 window.addEventListener('beforeunload',ev=>{if(dirty()&&!window.AuroraConfirm?.leaving()){ev.preventDefault();ev.returnValue='';}});
})();
