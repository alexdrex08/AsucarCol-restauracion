/* 6.3 P3 — persistent Home, reviewed widgets and gallery; no business writes. */
(()=>{
 'use strict';
 const launch=document.getElementById('ag-home-launch'),d=document.getElementById('ag-home-control');
 const P=window.AuroraLayoutPreferences,E=window.AuroraLayoutEditor,W=window.AuroraHomeWidgets,C=window.AuroraWidgetCatalog,R=window.AuroraWidgetReader,F=window.AuroraHomePhotos;
 if(!launch||!d||!P||!E||!W||!C||!R||!F||typeof d.showModal!=='function')return;
 const $=s=>d.querySelector(s),grid=$('[data-hws-grid]'),host=$('[data-hws-editor]'),gallery=$('[data-hws-gallery]'),
   options=$('[data-hws-options]'),add=$('[data-hws-add]'),toolbar=$('[data-hws-toolbar]'),bar=$('[data-hws-control]'),prev=$('[data-hws-prev]'),next=$('[data-hws-next]'),retry=$('[data-hws-retry]'),status=$('[data-hws-status]'),replace=$('[data-hws-replace]');
 if(!grid||!host||!gallery||!options||!add||!toolbar||!retry||!status)return;
 const identity=()=>window.AuroraContinuity?.isRevoked?.()?null:{
   scope:document.querySelector('meta[name="asuras-continuity-scope"]')?.content||'',
   account:document.querySelector('meta[name="asuras-shell-account"]')?.content||''};
 const motion=window.AuroraHomeMotion,panel=$('.hws-panel');
 const base=document.getElementById('azoe-root')?.dataset.base;
 if(typeof base!=='string')return;
 let entry=null,closing=false,lastReadAt=0,pickerUrl=null,blurFrame=0,blurMode='none',resizeObserver=null,exitTimer=null;
 const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const button=(title,fn,cls='')=>{const b=make('button',cls,title);b.type='button';b.addEventListener('click',fn);return b;};
 const say=message=>{status.textContent=message;};
 const live=e=>!!e&&entry===e&&d.open&&e.stamp===JSON.stringify(identity());
 const route=()=>[...document.querySelectorAll('#sidebar-wrapper a[href],.asuras-glass-nav a[href]')].find(a=>
   a.origin===location.origin&&a.pathname===base.replace(/\/$/,'')+'/marcaciones'&&!a.search&&!a.hash)?.href||null;
 // Canonical columns are logical: column zero is the rightmost quarter.
 function visiblePlacements(e){
   const p=e.confirmed?.placements||[];
   if(!e.confirmed||W.fitted(e.confirmed))return p;
   return W.order(p).slice(e.page*16,e.page*16+16).map((v,i)=>({...v,x:i%4,y:Math.floor(i/4),w:1,h:1}));
 }
 function spatialUpdate(){
   if(!motion||!window.requestAnimationFrame||blurFrame||!d.open)return;
   blurFrame=window.requestAnimationFrame(()=>{
     blurFrame=0;if(!d.open||!entry)return;
     const bottom=bar?.getBoundingClientRect().bottom;if(Number.isFinite(bottom)&&bottom>0&&bottom<window.innerHeight/2)d.style.setProperty('--hws-panel-top',Math.ceil(bottom+8)+'px');
     const state=entry.editor?.state();
     const placements=state?.phase==='editing'?state.candidate.placements:visiblePlacements(entry);
     const result=motion.spatial(placements);blurMode=result.mode;d.dataset.blur=result.mode;d.dataset.quarters=String(result.quarters);
   });
 }
 function resetSpatial(){
   if(blurFrame)window.cancelAnimationFrame?.(blurFrame);blurFrame=0;blurMode='none';d.dataset.blur='none';d.dataset.quarters='0';
   resizeObserver?.disconnect();resizeObserver=null;d.style.removeProperty('--hws-panel-top');
 }
 function clearDraft(e){for(const url of e.draftUrls.values())URL.revokeObjectURL(url);e.draftUrls.clear();e.pendingPhotos.clear();}
 function widget(p,data,preview=false,photoUrl=null,editing=false){
   const model=W.info(p,data,{preview}),card=make(preview||editing?'span':'article','hws-widget');
   card.dataset.state=model.state;card.dataset.w=String(p.w);card.dataset.h=String(p.h);
   card.style.gridColumn=(W.grid.columns-p.x-p.w+1)+' / span '+p.w;card.style.gridRow=(p.y+1)+' / span '+p.h;card.style.setProperty('--hws-col',String(W.grid.columns-p.x-p.w+1));card.style.setProperty('--hws-row',String(p.y+1));card.style.setProperty('--hws-w',String(p.w));card.style.setProperty('--hws-h',String(p.h));
   if(p.sectionType===W.PHOTO){
     card.className+=' hws-photo';
     if(photoUrl&&!preview){const img=make('img','hws-photo-image');img.src=photoUrl;img.alt='Imagen personal';img.draggable=false;card.append(img);}
     else card.append(make('span','hws-photo-placeholder',preview?'▧  Imagen personal':'Imagen no disponible'));
     return card;
   }
   const title=make(preview||editing?'span':'h3','hws-widget-title',model.title),value=make('strong','hws-value',model.value);
   card.append(title,value);
   for(const detail of model.details)card.append(make('small','hws-detail',detail));
   if(model.progress!==null){const bar=make('progress','hws-progress');bar.max=100;bar.value=model.progress;bar.setAttribute('aria-label','Cumplimiento visual, hasta 100 por ciento');card.append(bar);}
   if(!preview&&!editing&&p.h>=2&&route()){const link=make('a','hws-module-link','Abrir Marcaciones');link.href=route();link.addEventListener('click',()=>forceClose());card.append(link);}
   return card;
 }
 function render(e){
   if(!live(e))return;
   grid.replaceChildren();
   const placements=visiblePlacements(e);
   grid.dataset.adapted=String(!!e.confirmed&&!W.fitted(e.confirmed));
   if(!placements.length){const empty=make('div','hws-empty',e.confirmed?'Tu Home está vacío.':e.busy?'Cargando tu organización…':'Organización no disponible.');
     grid.append(empty);e.editor?.refresh();spatialUpdate();return;}
   const values=e.reader.state().values;
   for(const p of W.order(placements))grid.append(widget(p,route()?values.find(v=>v.typeId===p.sectionType):null,false,e.photos.get(p.instanceId)));
   e.editor?.refresh();spatialUpdate();
 }
 function controls(e){
   if(!live(e))return;
   retry.hidden=e.ready||e.busy;retry.disabled=e.busy;
   const state=e.editor?.state(),editing=state?.phase==='editing';
   add.hidden=!editing;add.disabled=!!state?.gesture;
   const selected=editing&&state.candidate.placements.find(p=>p.instanceId===e.editor.selected());
   if(replace){replace.hidden=!selected||selected.sectionType!==W.PHOTO;replace.disabled=!!state?.gesture;}
   const legacy=e.confirmed&&!W.fitted(e.confirmed),pages=Math.ceil((e.confirmed?.placements.length||0)/16);
   if(prev){prev.hidden=!legacy||pages<=1;prev.disabled=e.page<=0;}
   if(next){next.hidden=!legacy||pages<=1;next.disabled=e.page>=pages-1;}
   d.dataset.editing=String(!!editing);
 }
 function destroyEditor(e){e.editor?.destroy();e.editor=null;host.replaceChildren();}
 function editChange(e,editing,commit){
   if(!live(e))return;
   controls(e);
   if(!editing&&!commit)clearDraft(e);
   spatialUpdate();
   if(!editing&&gallery.open)gallery.close();
   if(!editing&&e.stale)queueRead(e);
 }
 function mountEditor(e){
   destroyEditor(e);
   if(!e.ready||e.busy||!e.confirmed||!W.fitted(e.confirmed))return;
   const mounted=E.mount({host,content:grid,surface:W.surface,grid:W.grid,candidate:e.confirmed,cellHeight:108,gap:12,
     allowRemove:true,animateReflow:true,direct:true,compact:true,toolbarHost:toolbar,reverseColumns:true,onRender:()=>{controls(e);spatialUpdate();},renderPreview:p=>{const value=route()?e.reader.state().values.find(v=>v.typeId===p.sectionType):null;const url=e.draftUrls.get(p.instanceId)||e.photos.get(p.instanceId);return {key:JSON.stringify([p.w,p.h,value,url]),node:widget(p,value,false,url,true)};},summary:p=>({title:W.get(p.sectionType).title,detail:W.descriptions[p.sectionType]}),
     onApply:c=>void save(e,c),onEditChange:(editing,commit)=>editChange(e,editing,commit)});
   if(mounted.ok)e.editor=mounted.value;
 }
 function applySnapshot(e,snapshot){
   e.confirmed=snapshot.layouts['home-workspace']||W.empty(snapshot.revision);e.ready=true;e.page=0;
   mountEditor(e);controls(e);render(e);void readPhotos(e);
   if(!W.fitted(e.confirmed))say('La distribución guardada supera el espacio inicial. Se muestran en páginas de hasta 16 widgets, sin cambiar la organización guardada. Puedes restablecer tus organizaciones desde Inicio.');
 }
 async function readPhotos(e){
   if(!live(e))return;
   const ids=visiblePlacements(e).filter(p=>p.sectionType===W.PHOTO).map(p=>p.instanceId);
   const task=e.photos.refresh(ids);render(e);await task;if(live(e))render(e);
 }
 function queueRead(e){
   if(!live(e))return;
   clearTimeout(e.readTimer);
   const generation=++e.readGen;
   e.reader.clear();e.reading=false;
   const types=route()?[...new Set(e.confirmed?.placements.map(p=>p.sectionType).filter(t=>C.get(t))||[])]:[];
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
   e.busy=true;e.ready=false;clearDraft(e);e.photos.clear();destroyEditor(e);controls(e);say('Cargando organización…');
   const result=await e.client.load();
   if(!live(e)){if(entry===e)forceClose();return;}
   e.busy=false;
   if(!result.ok){e.confirmed=null;e.reader.clear();say('No se pudo consultar tu organización. Pulsa Recargar para intentarlo nuevamente.');render(e);controls(e);return;}
   say('');applySnapshot(e,result.snapshot);queueRead(e);
 }
 async function save(e,candidate){
   if(!live(e)||!e.ready||e.busy||!W.fitted(candidate))return;
   const photoIds=new Set(candidate.placements.filter(p=>p.sectionType===W.PHOTO).map(p=>p.instanceId));
   const photos=new Map([...e.pendingPhotos].filter(([id])=>photoIds.has(id)));clearDraft(e);
   if(!photos.size&&JSON.stringify(candidate.placements)===JSON.stringify(e.confirmed.placements)){say('Sin cambios.');render(e);return;}
   e.busy=true;destroyEditor(e);controls(e);say('Guardando organización…');
   const result=await e.client.save(candidate,photos);
   if(!live(e)){if(entry===e)forceClose();return;}
   e.busy=false;
   if(!result.ok){if(result.code==='session-unverified'){forceClose();return;}e.ready=false;e.client.clear();say(result.code==='revision-conflict'?'Otra sesión cambió la organización. Recarga antes de editar.':result.code==='invalid-request'||result.code==='invalid-candidate'?'La imagen o distribución no cumple los límites. Recarga y prueba otra imagen JPEG/PNG (3 MB, hasta 4096 px y 12 megapíxeles).':'No se pudo confirmar el guardado. Recarga para verificar la distribución.');controls(e);render(e);retry.focus();return;}
   say('Organización guardada.');applySnapshot(e,result.snapshot);queueRead(e);toolbar.querySelector('.ale-edit')?.focus();
 }
 function clearPicker(){if(pickerUrl){URL.revokeObjectURL(pickerUrl);pickerUrl=null;}}
 function photoPicker(e,placement,existing=false){
   clearPicker();options.replaceChildren();
   const back=button('← Galería',()=>buildGallery(e));options.append(back,make('h3','',existing?'Cambiar imagen':'Añadir imagen personal'));
   const note=make('p','hws-description','JPEG o PNG, máximo 3 MB. La imagen se ajusta al widget con recorte centrado y solo se guarda al aplicar la organización. Selecciona una imagen propia o autorizada.');
   const input=make('input','hws-photo-input');input.type='file';input.accept='image/jpeg,image/png';input.setAttribute('aria-label','Seleccionar imagen personal');
   const frame=make('div','hws-photo-frame'),message=make('p','hws-description');
   frame.style.aspectRatio=placement.w+' / '+placement.h;
   let chosen=null,verified=false;
   const acknowledgement=make('label','hws-photo-consent'),accept=make('input','');accept.type='checkbox';
   acknowledgement.append(accept,make('span','','Confirmo que puedo usar esta imagen y que no contiene datos de terceros sin autorización.'));
   const confirm=button(existing?'Usar esta imagen':'Añadir widget',()=>{
     if(!live(e)||!verified||!accept.checked||!F.validFile(chosen)||e.editor?.state().phase!=='editing')return;
     if(!existing){const result=e.editor.perform({kind:'add',placement});if(!result.ok){message.textContent='No se pudo colocar la imagen.';return;}}
     e.pendingPhotos.set(placement.instanceId,chosen);if(e.draftUrls.has(placement.instanceId))URL.revokeObjectURL(e.draftUrls.get(placement.instanceId));e.draftUrls.set(placement.instanceId,URL.createObjectURL(chosen));e.editor.refresh();gallery.close();say('Imagen preparada. Aplica los cambios para guardarla.');
   });confirm.disabled=true;
   input.addEventListener('change',()=>{
     clearPicker();chosen=input.files?.[0];verified=false;confirm.disabled=true;frame.replaceChildren();message.textContent='';
     if(!F.validFile(chosen)){message.textContent='Elige un archivo JPEG o PNG de máximo 3 MB.';return;}
     const img=make('img','hws-photo-image');const url=URL.createObjectURL(chosen);pickerUrl=url;img.alt='Vista previa de tu imagen';
     img.addEventListener('load',()=>{if(pickerUrl!==url)return;verified=true;confirm.disabled=!accept.checked;});
     img.addEventListener('error',()=>{if(pickerUrl!==url)return;message.textContent='No se pudo leer esta imagen.';clearPicker();});
     img.src=url;frame.append(img);
   });
   accept.addEventListener('change',()=>{confirm.disabled=!verified||!accept.checked;});
   options.append(note,input,frame,message,acknowledgement,confirm);input.focus();
 }
 function openGallery(){
   const e=entry;if(!live(e)||!e.editor||e.editor.state().phase!=='editing'||e.editor.state().gesture||gallery.open)return;
   buildGallery(e);gallery.showModal();gallery.querySelector('[data-hws-gallery-close]')?.focus();
 }
 function buildGallery(e){
   clearPicker();options.replaceChildren();
   const search=make('input','hws-gallery-search');search.type='search';search.placeholder='Buscar widgets';search.setAttribute('aria-label','Buscar widgets');options.append(search);
   const filterable=[];
   for(const category of W.categories){
     if(category.id==='marcaciones'&&!route())continue;
     const section=make('section','hws-category'),heading=make('h3','',category.title),cards=make('div','hws-gallery-cards');
     section.append(heading,cards);
     for(const type of category.types){
       const descriptor=W.get(type),group=make('section','hws-gallery-item');
       group.append(make('h4','',descriptor.title),make('p','hws-description',W.descriptions[type]));
       for(const size of descriptor.dimensionConstraints.allowedShapes){
         const p={sectionType:type,x:0,y:0,w:size.w,h:size.h};
         const tile=make('button','hws-preview-choice');tile.type='button'; // preview has no data or links
         tile.replaceChildren(widget(p,null,true),make('span','hws-size-label','Añadir · '+size.w+' × '+size.h));
         tile.setAttribute('aria-label','Añadir '+descriptor.title+', '+size.w+' por '+size.h);
         tile.addEventListener('click',()=>{
           if(!live(e)||(type!==W.PHOTO&&!route())||!e.editor||e.editor.state().phase!=='editing')return;
           const id=W.instanceId(globalThis.crypto);
           if(!id){say('No se pudo crear una instancia segura.');gallery.close();return;}
           const spot=W.findSlot(e.editor.state().candidate,type,size.w,size.h,id);
           if(!spot){say('No hay espacio libre para ese tamaño. Mueve o quita un widget para continuar.');gallery.close();return;}
           if(type===W.PHOTO){photoPicker(e,spot);return;}
           const result=e.editor.perform({kind:'add',placement:spot});
           if(result.ok){gallery.close();say('Widget añadido al borrador. Guarda para confirmar.');}
           else{gallery.close();say('No se pudo colocar el widget.');}
         });group.append(tile);
       }
       cards.append(group);filterable.push({group,section,text:(category.title+' '+descriptor.title+' '+W.descriptions[type]).toLocaleLowerCase('es')});
     }options.append(section);
   }
   search.addEventListener('input',()=>{
     const term=search.value.trim().toLocaleLowerCase('es');
     for(const row of filterable)row.group.hidden=!row.text.includes(term);
     for(const section of new Set(filterable.map(row=>row.section)))section.hidden=!filterable.some(row=>row.section===section&&!row.group.hidden);
   });
 }
 function replaceImage(){
   const e=entry;if(!live(e)||e.editor?.state().phase!=='editing'||e.editor.state().gesture)return;
   const p=e.editor.state().candidate.placements.find(p=>p.instanceId===e.editor.selected()&&p.sectionType===W.PHOTO);
   if(!p){say('Selecciona primero un widget de imagen.');return;}
   gallery.showModal();photoPicker(e,p,true);
 }
 function dispose(){
   const e=entry;entry=null;if(!e)return;
   clearTimeout(e.readTimer);clearInterval(e.autoTimer);e.reader.close();e.client.close();e.photos.close();clearDraft(e);clearPicker();destroyEditor(e);resetSpatial();
   if(gallery.open)gallery.close();options.replaceChildren();grid.replaceChildren();say('');
 }
 function forceClose(){if(exitTimer){clearTimeout(exitTimer);exitTimer=null;}d.dataset.closing='false';if(panel)panel.inert=false;if(bar)bar.inert=false;dispose();if(d.open)d.close();launch.setAttribute('aria-expanded','false');closing=false;}
 async function close(){
   const e=entry;if(closing||!d.open)return;
   if(e?.busy&&e.client.state().status==='saving'){say('Espera a que termine el guardado.');return;}
   closing=true;
   try{
     if(e?.editor?.state().dirty||e?.pendingPhotos.size){
       const accepted=window.AuroraConfirm?.ask?await window.AuroraConfirm.ask('Cambios sin guardar','¿Cerrar Home sin guardar la distribución?'):window.confirm('¿Cerrar Home sin guardar la distribución?');
       if(!accepted||entry!==e)return;
     }
     if(motion&&panel&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){d.dataset.closing='true';panel.inert=true;if(bar)bar.inert=true;exitTimer=setTimeout(forceClose,motion.exitMs);return;}
     forceClose();
   }finally{if(!exitTimer)closing=false;}
 }
 function open(){
   if(closing)return;if(d.open){void close();return;}
   if(document.querySelector('dialog[open],.modal.show'))return;
   const id=identity();if(!id?.scope||!id?.account)return;
   let client,reader,photos;try{client=P.createClient({base,identity});reader=R.createReader({base,identity});photos=F.create({base,identity});}catch{return;}
   const e={stamp:JSON.stringify(id),client,reader,photos,pendingPhotos:new Map(),draftUrls:new Map(),confirmed:null,editor:null,ready:false,busy:false,reading:false,stale:false,readGen:0,readTimer:null,autoTimer:null,page:0};
   entry=e;d.dataset.closing='false';d.dataset.blur='none';d.showModal();launch.setAttribute('aria-expanded','true');
   if(window.ResizeObserver&&panel){resizeObserver=new window.ResizeObserver(spatialUpdate);resizeObserver.observe(panel);resizeObserver.observe(grid);resizeObserver.observe(host);if(bar)resizeObserver.observe(bar);}
   controls(e);void load(e);render(e);e.autoTimer=setInterval(()=>autoRead(e),motion?.refreshMs||60000);
 }
 launch.addEventListener('click',open);
 add.addEventListener('click',openGallery);replace?.addEventListener('click',replaceImage);
 function autoRead(e){
   if(!live(e)||closing||document.hidden||!e.ready||e.busy||e.reading||e.editor?.state().phase==='editing')return;
   queueRead(e);
 }
 function page(delta){const e=entry;if(!live(e)||!e.confirmed||W.fitted(e.confirmed))return;const index=e.page+delta;if(index<0||index>=Math.ceil(e.confirmed.placements.length/16))return;e.page=index;controls(e);render(e);void readPhotos(e);}
 prev?.addEventListener('click',()=>page(-1));next?.addEventListener('click',()=>page(1));
 document.addEventListener('visibilitychange',()=>{if(entry&&!document.hidden)autoRead(entry);});
 retry.addEventListener('click',()=>{if(entry)void load(entry);});
 d.querySelectorAll('[data-hws-close]').forEach(b=>b.addEventListener('click',close));
 gallery.querySelector('[data-hws-gallery-close]').addEventListener('click',()=>gallery.close());
 gallery.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();gallery.close();});
 gallery.addEventListener('close',()=>{clearPicker();options.replaceChildren();if(d.open&&!add.hidden)add.focus();});
 d.addEventListener('cancel',e=>{if(e.defaultPrevented)return;e.preventDefault();void close();});
 const isGap=t=>t===d||t===grid||t===panel||t===host||t?.className==='ale-board'||t?.className==='aurora-layout-editor';
 let gapPress=false;
 d.addEventListener('pointerdown',e=>{gapPress=isGap(e.target);},true);
 d.addEventListener('pointercancel',()=>{gapPress=false;},true);
 d.addEventListener('click',e=>{const fromGap=gapPress;gapPress=false;if(gallery.open||entry?.editor?.state().gesture)return;
   if(fromGap&&isGap(e.target))void close();
 });
 d.addEventListener('close',()=>{if(d.open)return;dispose();launch.setAttribute('aria-expanded','false');launch.focus({preventScroll:true});});
 document.addEventListener('aurora:data-changed',()=>{const e=entry;if(!live(e))return;e.reader.markStale();e.stale=true;render(e);if(e.editor?.state().phase!=='editing')queueRead(e);});
 document.addEventListener('aurora:layout-session-revoked',forceClose);
 window.addEventListener('pagehide',forceClose);
 window.addEventListener('resize',spatialUpdate);panel?.addEventListener('scroll',spatialUpdate,{passive:true});
 panel?.addEventListener('animationend',spatialUpdate);
 const dirty=()=>!!entry?.editor?.state().dirty||!!entry?.pendingPhotos.size||entry?.client.state().status==='saving';
 window.AuroraConfirm?.registerDirty(dirty);
 window.addEventListener('beforeunload',ev=>{if(dirty()&&!window.AuroraConfirm?.leaving()){ev.preventDefault();ev.returnValue='';}});
})();
