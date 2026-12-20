/* 6.3 P3 — persistent Home, reviewed widgets and gallery; no business writes. */
(()=>{
 'use strict';
 const launch=document.getElementById('ag-home-launch'),d=document.getElementById('ag-home-control');
 const P=window.AuroraLayoutPreferences,E=window.AuroraLayoutEditor,W=window.AuroraHomeWidgets,C=window.AuroraWidgetCatalog,R=window.AuroraWidgetReader,F=window.AuroraHomePhotos;
 if(!launch||!d||!P||!E||!W||!C||!R||!F||typeof d.showModal!=='function')return;
 const $=s=>d.querySelector(s),grid=$('[data-hws-grid]'),host=$('[data-hws-editor]'),gallery=$('[data-hws-gallery]'),
   options=$('[data-hws-options]'),add=$('[data-hws-add]'),toolbar=$('[data-hws-toolbar]'),bar=$('[data-hws-control]'),prev=$('[data-hws-prev]'),next=$('[data-hws-next]'),pageLabel=$('[data-hws-page]'),retry=$('[data-hws-retry]'),status=$('[data-hws-status]'),replace=$('[data-hws-replace]');
 if(!grid||!host||!gallery||!options||!add||!toolbar||!retry||!status)return;
 const identity=()=>window.AuroraContinuity?.isRevoked?.()?null:{
   scope:document.querySelector('meta[name="asuras-continuity-scope"]')?.content||'',
   account:document.querySelector('meta[name="asuras-shell-account"]')?.content||''};
 const motion=window.AuroraHomeMotion,panel=$('.hws-panel');
 const base=document.getElementById('azoe-root')?.dataset.base;
 if(typeof base!=='string')return;
 let entry=null,closing=false,lastReadAt=0,pickerUrl=null,blurFrame=0,blurMode='none',resizeObserver=null,exitTimer=null,galleryTimer=null,galleryClosing=false;
 const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
 const button=(title,fn,cls='')=>{const b=make('button',cls,title);b.type='button';b.addEventListener('click',fn);return b;};
 const say=message=>{status.textContent=message;};
 const live=e=>!!e&&entry===e&&d.open&&e.stamp===JSON.stringify(identity());
 const destination=path=>[...document.querySelectorAll('#sidebar-wrapper a[href],.asuras-glass-nav a[href]')].find(a=>
   a.origin===location.origin&&a.pathname===base.replace(/\/$/,'')+path&&!a.search&&!a.hash)?.href||null;
 const route=()=>destination('/marcaciones');
 const metricRoute=type=>type.startsWith('restauraciones-')?destination('/restauraciones'):route();
 const restorationLink=type=>{const href=destination('/restauraciones');return href&&type==='restauraciones-alertas'?href+'/alertas':href;};
 const authorized=type=>type===P.CUSTOM?!!window.AuroraGlobalSearch?.openSelector:type===W.PHOTO||!!(W.shortcut(type)?destination(W.shortcut(type).path):metricRoute(type));
 function customTarget(token){
   if(!P.validTarget(token))return null;
   const [kind,id,record,suffix]=token.split(':'),registry=window.AuroraNavigationRegistry,desc=registry?.describe(id);
   if(!desc)return null;
   const target=registry.resolve(id,kind==='record'?{id:record}:{},base);
   if(!target)return null;
   const parent=kind==='record'?(id==='restauracion-detalle'?'/restauraciones':'/clientes'):desc.path;
   const allowed=!!destination(parent);
   return {title:kind==='record'?(id==='restauracion-detalle'?'SPV · '+suffix:'Cliente · '+record):desc.label,path:allowed?target.path:null};
 }
 const customToken=(e,id)=>e?.shortcuts.get(id)||null;
 const shortcutDirty=e=>JSON.stringify([...e.shortcuts])!==JSON.stringify([...e.savedShortcuts]);
 // Canonical columns are logical: column zero is the rightmost quarter.
 function canonical(e){
   const p=(e.pendingCandidate||e.confirmed)?.placements||[];
   if(!e.confirmed||W.fitted(e.confirmed))return p;
   return W.order(p).map((v,i)=>({...v,x:i%8,y:Math.floor(i/8),w:1,h:1}));
 }
 function pagesFor(e,placements=canonical(e)){
   if(e.geometry.compact)return W.project(placements,e.geometry);
   if(e.confirmed&&!W.fitted(e.confirmed))return Array.from({length:Math.max(1,Math.ceil(placements.length/32))},(_,i)=>({columns:8,rows:4,placements:placements.slice(i*32,i*32+32).map(p=>({...p,y:p.y%4}))}));
   return W.project(placements,e.geometry);
 }
 function pageView(e,placements,selected,follow=false){
   const pages=pagesFor(e,placements);
   if(selected!==undefined&&(follow||selected!==e.lastSelected)){
     e.lastSelected=selected;
     const index=pages.findIndex(page=>page.placements.some(p=>p.instanceId===selected));
     if(index>=0)e.page=index;
   }
   e.page=Math.max(0,Math.min(e.page,pages.length-1));
   e.pageCount=pages.length;
   return {...pages[e.page],compact:e.geometry.compact};
 }
 function visiblePlacements(e){return pageView(e).placements;}
 function measure(e){
   const width=Math.min(panel?.clientWidth||panel?.getBoundingClientRect().width||window.innerWidth,window.visualViewport?.width||window.innerWidth);
   const height=Math.min(panel?.clientHeight||panel?.getBoundingClientRect().height||window.innerHeight,window.visualViewport?.height||window.innerHeight);
   if(width<=0||height<=0)return false;
   const touch=!!window.navigator?.maxTouchPoints&&!!window.matchMedia?.('(pointer: coarse)').matches;
   const gap=Math.max(6,Math.min(12,width*.012)),g=W.viewport(width,height,gap,touch);
   const key=JSON.stringify(g);if(key===e.geometryKey)return false;
   e.geometryKey=key;e.geometry=g;d.dataset.compact=String(g.compact);
   for(const [k,v] of Object.entries({'--hws-cols':g.columns,'--hws-rows':g.rows,'--hws-unit':g.unit+'px','--hws-gap':g.gap+'px'}))d.style.setProperty(k,String(v));
   return true;
 }
 function spatialUpdate(){
   if(!motion||!window.requestAnimationFrame||blurFrame||!d.open||d.dataset.closing==='true')return;
   blurFrame=window.requestAnimationFrame(()=>{
     blurFrame=0;if(!d.open||!entry||d.dataset.closing==='true')return;
     const bottom=bar?.getBoundingClientRect().bottom;if(Number.isFinite(bottom)&&bottom>0&&bottom<window.innerHeight-48)d.style.setProperty('--hws-panel-top',Math.ceil(bottom+8)+'px');
     const changed=measure(entry);
     if(changed){entry.editor?.cancelPointer?.();render(entry);controls(entry);}
     const state=entry.editor?.state();
     if(state?.gesture&&entry.geometry.compact)return;
     const view=state?.phase==='editing'?pageView(entry,state.candidate.placements):pageView(entry);
     const result=motion.spatial(d.dataset.stage==='loading'?[]:view.placements,view.columns);blurMode=result.mode;d.dataset.blur=result.mode;d.dataset.quarters=String(result.quarters);
   });
 }
 function resetSpatial(){
   if(blurFrame)window.cancelAnimationFrame?.(blurFrame);blurFrame=0;blurMode='none';d.dataset.blur='none';d.dataset.quarters='0';
   resizeObserver?.disconnect();resizeObserver=null;d.style.removeProperty('--hws-panel-top');for(const k of ['--hws-cols','--hws-rows','--hws-unit','--hws-gap'])d.style.removeProperty(k);
 }
 const favoritesDirty=e=>JSON.stringify(e.favorites)!==JSON.stringify(e.savedFavorites);
 function clearDraft(e){e.shortcuts=new Map(e.savedShortcuts);e.favorites=[...e.savedFavorites];for(const url of e.draftUrls.values())URL.revokeObjectURL(url);e.draftUrls.clear();e.pendingPhotos.clear();}
 function renderChart(model){
   const chart=model.chart,points=chart.points;
   if(!chart.preview&&!points.length)return null;
   const compact=chart.compact,timeline=chart.kind==='timeline',columns=timeline||compact;
   const node=make('span','hws-chart '+(columns?'hws-chart-columns':'hws-chart-categories')+(compact?' hws-chart-compact':'')+(chart.preview?' hws-chart-preview':''));
   node.setAttribute('role','img');
   const amount=p=>p.count===null?'Sin registro':chart.money?new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(p.count):String(p.count);
   const short=p=>p.count===null?'—':chart.money?'$'+new Intl.NumberFormat('es-CO',{notation:'compact',maximumFractionDigits:1}).format(p.count):String(p.count);
   const label=point=>timeline?point.label.slice(8,10)+'/'+point.label.slice(5,7):point.label;
   node.setAttribute('aria-label',chart.preview?'Vista previa del gráfico, sin datos':model.title+': '+points.map(p=>label(p)+', '+amount(p)).join('; '));
   // Preview geometry is a neutral skeleton, never a fabricated commercial series.
   if(chart.preview){
     for(let i=0;i<(timeline?7:4);i++){const skeleton=make('span','hws-chart-skeleton');skeleton.setAttribute('aria-hidden','true');node.append(skeleton);}
     return node;
   }
   const max=Math.max(1,...points.map(p=>p.count??0)),total=points.reduce((sum,p)=>sum+(p.count??0),0);
   for(const point of points){
     const item=make('span','hws-chart-item'),track=make('span','hws-chart-track'),bar=make('span','hws-chart-fill');
     if(point.count===null){track.dataset.missing='true';}else{const percent=(point.count/max)*100;bar.style.setProperty('--hws-chart-amount',percent+'%');track.append(bar);}
     if(columns){
       if(!compact||chart.money&&!timeline)item.append(make('span','hws-chart-count',short(point)));
       item.append(track);
       if(!compact||chart.money&&!timeline)item.append(make('span','hws-chart-label',label(point)));
     }else{
       const head=make('span','hws-chart-row-label');head.append(make('span','hws-chart-label',label(point)),make('span','hws-chart-count',short(point)+(chart.expanded&&total&&!chart.money?' · '+new Intl.NumberFormat('es-CO',{maximumFractionDigits:1}).format(point.count/total*100)+' %':'')));item.append(head,track);
     }
     item.setAttribute('aria-hidden','true');node.append(item);
   }
   return node;
 }
 function widget(p,data,preview=false,photoUrl=null,editing=false,columns=W.grid.columns){
   const model=W.info(p,data,{preview}),card=make(preview||editing?'span':'article','hws-widget');
   card.dataset.state=model.state;card.dataset.w=String(p.w);card.dataset.h=String(p.h);
   card.style.gridColumn=(columns-p.x-p.w+1)+' / span '+p.w;card.style.gridRow=(p.y+1)+' / span '+p.h;card.style.setProperty('--hws-col',String(columns-p.x-p.w+1));card.style.setProperty('--hws-row',String(p.y+1));card.style.setProperty('--hws-w',String(p.w));card.style.setProperty('--hws-h',String(p.h));
   if(p.sectionType===P.CUSTOM){
     card.className+=' hws-shortcut';
     const token=customToken(entry,p.instanceId),target=customTarget(token),title=target?.title||model.title;
     card.append(make('span','hws-shortcut-icon','↗'),make('span','hws-widget-title',title));
     if(!preview&&!editing&&target?.path){
       const a=make('a','hws-shortcut-link');a.href=target.path;a.setAttribute('aria-label','Abrir '+title);
       a.addEventListener('click',ev=>{if(!live(entry)||!customTarget(token)?.path){ev.preventDefault();render(entry);return;}forceClose();});card.append(a);
     }else if(!preview&&!editing)card.append(make('small','hws-detail','No disponible'));
     return card;
   }
   if(W.shortcut(p.sectionType)){
     card.className+=' hws-shortcut';
     const url=destination(W.shortcut(p.sectionType).path);
     card.append(make('span','hws-shortcut-icon',p.sectionType==='restauraciones-nueva-acceso'?'+':'↗'),make('span','hws-widget-title',model.title));
     if(!preview&&!editing&&url){const a=make('a','hws-shortcut-link');a.href=url;a.setAttribute('aria-label','Abrir '+model.title);a.addEventListener('click',()=>forceClose());card.append(a);}
     else if(!preview&&!url)card.append(make('small','hws-detail','No disponible'));
     return card;
   }
   if(p.sectionType===W.PHOTO){
     card.className+=' hws-photo';
     if(photoUrl&&!preview){const img=make('img','hws-photo-image');img.src=photoUrl;img.alt='Imagen personal';img.draggable=false;card.append(img);}
     else card.append(make('span','hws-photo-placeholder',preview?'▧  Imagen personal':'Imagen no disponible'));
     return card;
   }
   const title=make(preview||editing?'span':'h3','hws-widget-title',model.title),value=make('strong','hws-value',model.value);
   card.append(title);if(model.value!=='')card.append(value);
   if(model.chart){
     card.className+=' hws-chart-widget'+(model.chart.compact?' hws-chart-widget-compact':'');
     const visual=renderChart(model);if(visual)card.append(visual);
   }
   if(model.rows?.length){
     const list=make('span','hws-recent-list'),href=restorationLink(p.sectionType);
     for(const row of model.rows){
       const item=make(!preview&&!editing&&href?'a':'span','hws-recent-row');
       item.append(make('span','hws-recent-spv','•••• '+row.suffix),make('span','hws-recent-state',row.state));
       if(!preview&&!editing&&href){item.href=href+'/'+row.id;item.setAttribute('aria-label','Abrir restauración terminada en '+row.suffix+', '+row.state);item.addEventListener('click',()=>forceClose());}
       list.append(item);
     }
     card.append(list);
   }
   for(const detail of model.details)card.append(make('small','hws-detail',detail));
   if(model.progress!==null){const bar=make('progress','hws-progress');bar.max=100;bar.value=model.progress;bar.setAttribute('aria-label',p.sectionType==='restauraciones-finalizacion'?'Porcentaje de restauraciones finalizadas':'Cumplimiento visual, hasta 100 por ciento');card.append(bar);}
   if(!preview&&!editing&&p.sectionType!=='restauraciones-recientes'&&p.sectionType.startsWith('restauraciones-')&&restorationLink(p.sectionType)){
     const link=make('a','hws-shortcut-link');link.href=restorationLink(p.sectionType);link.setAttribute('aria-label',p.sectionType==='restauraciones-alertas'?'Abrir alertas de restauraciones':'Abrir restauraciones');link.addEventListener('click',()=>forceClose());card.append(link);
   }else if(!preview&&!editing&&p.sectionType!=='restauraciones-recientes'&&p.h>=2&&metricRoute(p.sectionType)){const link=make('a','hws-module-link',p.sectionType.startsWith('restauraciones-')?'Abrir Restauraciones':'Abrir Marcaciones');link.href=metricRoute(p.sectionType);link.addEventListener('click',()=>forceClose());card.append(link);}
   return card;
 }
 function render(e){
   if(!live(e)||d.dataset.closing==='true')return;
   const placements=e.editor?.state().phase==='editing'?pagesFor(e)[0].placements:visiblePlacements(e);
   grid.dataset.adapted=String(!!e.confirmed&&!W.fitted(e.confirmed));
   const ids=new Set(placements.map(p=>p.instanceId));
   for(const [id,record] of e.cards)if(!ids.has(id)){record.node.remove();e.cards.delete(id);}
   if(!placements.length){
     const message=e.confirmed?'Tu Home está vacío.':e.busy?'Cargando tu organización…':'Organización no disponible.';
     if(!e.empty){e.empty=make('div','hws-empty',message);grid.append(e.empty);}else e.empty.textContent=message;
   }else{
     e.empty?.remove();e.empty=null;
     const values=e.reader.state().values;
     for(const p of W.order(placements)){
       const data=metricRoute(p.sectionType)?values.find(v=>v.typeId===p.sectionType):null,url=e.pendingCandidate?e.draftUrls.get(p.instanceId)||e.photos.get(p.instanceId):e.photos.get(p.instanceId);
       const key=JSON.stringify([p.sectionType,p.w,p.h,data,url,authorized(p.sectionType),customToken(e,p.instanceId),customTarget(customToken(e,p.instanceId))?.path]);
       let record=e.cards.get(p.instanceId);
       if(!record||record.key!==key){
         const node=widget(p,data,false,url,false,e.geometry.columns);
         if(record){node.dataset.updated='true';record.node.remove();}
         grid.append(node);record={key,node};e.cards.set(p.instanceId,record);
       }
       const node=record.node;node.style.gridColumn=(e.geometry.columns-p.x-p.w+1)+' / span '+p.w;node.style.gridRow=(p.y+1)+' / span '+p.h;
       W.position(node,p,e.geometry);
     }
   }
   e.editor?.refresh();controls(e);spatialUpdate();
 }
 function controls(e){
   if(!live(e)||d.dataset.closing==='true')return;
   retry.hidden=e.ready||e.busy;retry.disabled=e.busy;
   const state=e.editor?.state(),editing=state?.phase==='editing';
   add.hidden=!editing;add.disabled=!!state?.gesture;
   const selected=editing&&state.candidate.placements.find(p=>p.instanceId===e.editor.selected());
   if(replace){replace.hidden=!selected||![W.PHOTO,P.CUSTOM].includes(selected.sectionType);replace.textContent=selected?.sectionType===P.CUSTOM?'Cambiar acceso':'Cambiar imagen';replace.disabled=!!state?.gesture;}
   const pages=e.pageCount||1;
   if(pageLabel){pageLabel.hidden=pages<=1;pageLabel.textContent=(e.page+1)+' / '+pages;pageLabel.setAttribute('aria-label','Página '+(e.page+1)+' de '+pages);}
   if(prev){prev.hidden=pages<=1;prev.disabled=e.page<=0||!!state?.gesture;prev.setAttribute('aria-label','Página anterior · '+(e.page+1)+' de '+pages);}
   if(next){next.hidden=pages<=1;next.disabled=e.page>=pages-1||!!state?.gesture;next.setAttribute('aria-label','Página siguiente · '+(e.page+1)+' de '+pages);}
   d.dataset.editing=String(!!editing);
 }
 function destroyEditor(e){e.editor?.destroy();e.editor=null;host.replaceChildren();}
 function editChange(e,editing,commit){
   if(!live(e))return;
   controls(e);
   if(!editing){e.lastSelected=null;if(commit)e.pendingCandidate=e.editor?.state().candidate||null;else clearDraft(e);render(e);}
   spatialUpdate();
   if(!editing&&gallery.open)closeGallery(true);
   if(!editing&&e.stale)queueRead(e);
 }
 function mountEditor(e){
   destroyEditor(e);
   if(!e.ready||e.busy||!e.confirmed||!W.fitted(e.confirmed))return;
   const mounted=E.mount({host,content:grid,surface:W.surface,grid:W.grid,candidate:e.confirmed,cellHeight:108,gap:12,
     allowRemove:true,quickRemove:true,animateReflow:true,direct:true,compact:true,toolbarHost:toolbar,reverseColumns:true,squareCells:true,positionCard:(node,p)=>W.position(node,p,e.geometry),geometry:()=>e.geometry,projection:(c,selected,follow)=>e.geometry.compact?pageView(e,c.placements,selected,follow):null,onRender:()=>{controls(e);spatialUpdate();},renderPreview:p=>{const value=metricRoute(p.sectionType)?e.reader.state().values.find(v=>v.typeId===p.sectionType):null;const url=e.draftUrls.get(p.instanceId)||e.photos.get(p.instanceId);return {key:JSON.stringify([p.w,p.h,value,url,customToken(e,p.instanceId)]),node:widget(p,value,false,url,true)};},summary:p=>({title:p.sectionType===P.CUSTOM?customTarget(customToken(e,p.instanceId))?.title||W.get(p.sectionType).title:W.get(p.sectionType).title,detail:W.descriptions[p.sectionType]}),
     onApply:c=>void save(e,c),onEditChange:(editing,commit)=>editChange(e,editing,commit)});
   if(mounted.ok)e.editor=mounted.value;
 }
 function finishEntry(e,force=false){
   if(!live(e)||d.dataset.closing==='true'||!e.initial||(!force&&(!e.ready||!e.initialPhotos||!e.initialMetrics)))return;
   e.initial=false;clearTimeout(e.bootTimer);e.bootTimer=null;d.dataset.stage='ready';panel?.removeAttribute?.('aria-busy');if(status.textContent==='Cargando Home…')say('');spatialUpdate();
 }
 function applySnapshot(e,snapshot,changedPhotos=null){
   e.savedShortcuts=new Map(P.shortcutsOf(snapshot).map(p=>[p.instanceId,p.target]));e.shortcuts=new Map(e.savedShortcuts);e.savedFavorites=P.favoritesOf(snapshot);e.favorites=[...e.savedFavorites];e.confirmed=snapshot.layouts['home-workspace']||W.empty(snapshot.revision);e.pendingCandidate=null;e.ready=true;if(changedPhotos===null)e.page=0;
   mountEditor(e);controls(e);render(e);void readPhotos(e,changedPhotos);
   if(!W.fitted(e.confirmed))say('La distribución guardada supera el espacio inicial. Se muestran en páginas de hasta 32 widgets, sin cambiar la organización guardada. Puedes restablecer tus organizaciones desde Inicio.');
 }
 async function readPhotos(e,changedPhotos=null){
   if(!live(e))return;
   const ids=(e.confirmed&&!W.fitted(e.confirmed)?visiblePlacements(e):e.confirmed?.placements||[]).filter(p=>p.sectionType===W.PHOTO).map(p=>p.instanceId);
   const task=e.photos.refresh(ids,changedPhotos);render(e);await task;if(live(e)){e.initialPhotos=true;render(e);finishEntry(e);}
 }
 function queueRead(e){
   if(!live(e))return;
   clearTimeout(e.readTimer);
   const generation=++e.readGen;
   e.reading=false;
   const types=[...new Set(e.confirmed?.placements.map(p=>p.sectionType).filter(t=>C.get(t)&&authorized(t))||[])];
   if(!types.length){e.reader.clear();e.initialMetrics=true;render(e);controls(e);finishEntry(e);return;}
   e.reading=true;e.stale=false;
   const delay=Math.max(0,850-(Date.now()-lastReadAt));
   e.readTimer=setTimeout(async()=>{
     if(!live(e))return;
     lastReadAt=Date.now();
     const task=e.reader.refresh(types,{retain:true});render(e);controls(e);
     await task;if(!live(e)){if(entry===e)forceClose();return;}if(generation!==e.readGen)return;
     // A replaced read cannot mark the current one complete.
     if(e.reader.state().values.some(v=>v.state==='loading'))return;
     e.reading=false;e.initialMetrics=true;render(e);controls(e);finishEntry(e);
   },delay);
   render(e);controls(e);
 }
 async function load(e){
   if(!live(e)||e.busy)return;
   e.busy=true;e.ready=false;e.pendingCandidate=null;clearDraft(e);e.photos.clear();destroyEditor(e);controls(e);say(e.initial?'Cargando Home…':'Cargando organización…');
   const result=await e.client.load();
   if(!live(e)){if(entry===e)forceClose();return;}
   e.busy=false;
   if(!result.ok){finishEntry(e,true);e.confirmed=null;e.reader.clear();say('No se pudo consultar tu organización. Pulsa Recargar para intentarlo nuevamente.');render(e);controls(e);return;}
   if(!e.initial)say('');applySnapshot(e,result.snapshot);queueRead(e);
 }
 async function save(e,candidate){
   if(!live(e)||!e.ready||e.busy||!W.fitted(candidate))return;
   const photoIds=new Set(candidate.placements.filter(p=>p.sectionType===W.PHOTO).map(p=>p.instanceId));
   const photos=new Map([...e.pendingPhotos].filter(([id])=>photoIds.has(id)));
   const favorites=favoritesDirty(e)?[...e.favorites]:undefined;
   const shortcuts=candidate.placements.filter(p=>p.sectionType===P.CUSTOM).map(p=>({instanceId:p.instanceId,target:customToken(e,p.instanceId)}));
   if(!photos.size&&favorites===undefined&&!shortcutDirty(e)&&JSON.stringify(candidate.placements)===JSON.stringify(e.confirmed.placements)){e.pendingCandidate=null;clearDraft(e);say('Sin cambios.');render(e);return;}
   e.busy=true;destroyEditor(e);controls(e);say('Guardando organización…');
   const result=await e.client.save(candidate,photos,favorites,shortcuts.length||e.savedShortcuts.size?shortcuts:undefined);
   if(!live(e)){if(entry===e)forceClose();return;}
   e.busy=false;e.pendingCandidate=null;clearDraft(e);
   if(!result.ok){if(result.code==='session-unverified'){forceClose();return;}e.ready=false;e.client.clear();say(result.code==='revision-conflict'?'Otra sesión cambió la organización. Recarga antes de editar.':result.code==='invalid-request'||result.code==='invalid-candidate'?'La imagen o distribución no cumple los límites. Recarga y prueba otra imagen JPEG/PNG (3 MB, hasta 4096 px y 12 megapíxeles).':'No se pudo confirmar el guardado. Recarga para verificar la distribución.');controls(e);render(e);retry.focus();return;}
   say('Organización guardada.');applySnapshot(e,result.snapshot,[...photos.keys()]);queueRead(e);
   document.dispatchEvent?.(new Event('aurora:layout-committed'));toolbar.querySelector('.ale-edit')?.focus();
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
     if(galleryClosing||!live(e)||!verified||!accept.checked||!F.validFile(chosen)||e.editor?.state().phase!=='editing')return;
     if(!e.pendingPhotos.has(placement.instanceId)&&e.pendingPhotos.size>=16){message.textContent='Guarda las imágenes preparadas antes de añadir más (máximo 16 por guardado).';return;}
     if(!existing){const result=e.editor.perform({kind:'add',placement});if(!result.ok){message.textContent='No se pudo colocar la imagen.';return;}}
     e.pendingPhotos.set(placement.instanceId,chosen);if(e.draftUrls.has(placement.instanceId))URL.revokeObjectURL(e.draftUrls.get(placement.instanceId));e.draftUrls.set(placement.instanceId,URL.createObjectURL(chosen));e.editor.refresh();closeGallery();say('Imagen preparada. Aplica los cambios para guardarla.');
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
 function closeGallery(immediate=false){
   if(!gallery.open||galleryClosing&&!immediate)return;
   if(galleryTimer){clearTimeout(galleryTimer);galleryTimer=null;}
   if(immediate||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){galleryClosing=false;gallery.close();return;}
   galleryClosing=true;gallery.dataset.closing='true';galleryTimer=setTimeout(()=>{galleryTimer=null;galleryClosing=false;if(gallery.open)gallery.close();},180);
 }
 function openGallery(){
   const e=entry;if(!live(e)||!e.editor||e.editor.state().phase!=='editing'||e.editor.state().gesture||gallery.open)return;
   buildGallery(e);gallery.dataset.closing='false';gallery.showModal();gallery.querySelector('[data-hws-gallery-close]')?.focus();
 }
 function availableCategories(e){return W.galleryCategories(e.favorites).map(c=>({...c,types:c.types.filter(authorized)})).filter(c=>c.types.length);}
 function buildGallery(e,categoryId=null,type=null){
   const depth=type?2:categoryId?1:0;
   const previousDepth=Number(options.dataset.depth||0);options.dataset.depth=String(depth);
   if(gallery.open&&depth!==previousDepth&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
     options.getAnimations?.().forEach(a=>a.cancel());options.animate?.([{opacity:.45,transform:'translateX('+(depth>previousDepth?22:-22)+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:210,easing:'cubic-bezier(.22,.8,.25,1)'});
   }
   clearPicker();options.replaceChildren();
   const categories=availableCategories(e);
   const category=categories.find(c=>c.id===categoryId);
   const accessible=()=>live(e)&&!galleryClosing&&e.editor?.state().phase==='editing';
   if(type&&category?.types.includes(type)){
     const descriptor=W.get(type);
     options.append(button('← '+category.title,()=>buildGallery(e,category.id),'hws-gallery-back'),make('h3','hws-gallery-title',descriptor.title),make('p','hws-description',W.descriptions[type]));
     if(P.favoriteTypes.includes(type)){
       const starred=()=>e.favorites.includes(type);
       const favorite=button(starred()?'Quitar de Favoritos':'Añadir a Favoritos',()=>{
         if(!accessible()||!authorized(type))return;
         const next=starred()?e.favorites.filter(t=>t!==type):[...e.favorites,type];
         if(!P.validFavorites(next))return;
         e.favorites=next;
         favorite.textContent=starred()?'Quitar de Favoritos':'Añadir a Favoritos';
         favorite.setAttribute('aria-pressed',String(starred()));
         if(category.id==='favoritos'&&!starred())buildGallery(e);
       },'hws-favorite-toggle');
       favorite.setAttribute('aria-pressed',String(starred()));options.append(favorite);
     }
     const choices=make('div','hws-size-grid');
     for(const size of descriptor.dimensionConstraints.allowedShapes){
       const p={sectionType:type,x:0,y:0,w:size.w,h:size.h};
       const tile=make('button','hws-preview-choice');tile.type='button';
       const visual=widget(p,null,true);visual.style.setProperty('--preview-w',String(size.w));visual.style.setProperty('--preview-h',String(size.h));
       tile.replaceChildren(visual,make('span','hws-size-label','Añadir · '+size.w+' × '+size.h));
       tile.setAttribute('aria-label','Añadir '+descriptor.title+', '+size.w+' por '+size.h);
       tile.addEventListener('click',()=>{
         if(!accessible()||!authorized(type))return;
         const id=W.instanceId(globalThis.crypto);if(!id){say('No se pudo crear una instancia segura.');closeGallery();return;}
         const spot=W.findSlot(e.editor.state().candidate,type,size.w,size.h,id);
         if(!spot){say('No hay espacio libre para ese tamaño. Mueve o quita un widget para continuar.');return;}
         if(type===W.PHOTO){photoPicker(e,spot);return;}
         if(type===P.CUSTOM){closeGallery(true);chooseShortcut(e,spot,false);return;}
         const result=e.editor.perform({kind:'add',placement:spot});
         if(result.ok){closeGallery();say('Widget añadido al borrador. Guarda para confirmar.');}else say('No se pudo colocar el widget.');
       });choices.append(tile);
     }
     options.append(choices);options.querySelector('.hws-gallery-back')?.focus();return;
   }
   if(category){
     options.append(button('← Categorías',()=>buildGallery(e),'hws-gallery-back'),make('h3','hws-gallery-title',category.title));
     const list=make('div','hws-gallery-list');
     for(const id of category.types)list.append(widgetChoice(e,category,id));
     options.append(list);options.querySelector('.hws-gallery-back')?.focus();return;
   }
   const search=make('input','hws-gallery-search');search.type='search';search.placeholder='Buscar widgets';search.setAttribute('aria-label','Buscar widgets');options.append(search);
   const list=make('div','hws-gallery-list');options.append(list);
   function filter(){
     list.replaceChildren();const term=search.value.trim().toLocaleLowerCase('es');
     for(const c of categories){
       if(!term){
         const choice=button('',()=>buildGallery(e,c.id),'hws-category-choice');
         choice.append(make('strong','',c.title),make('small','',c.types.length+' '+(c.types.length===1?'widget':'widgets')),make('span','hws-arrow','›'));list.append(choice);
       }else for(const id of c.types){if(c.id==='favoritos')continue;const text=(c.title+' '+W.get(id).title+' '+W.descriptions[id]).toLocaleLowerCase('es');if(text.includes(term))list.append(widgetChoice(e,c,id));}
     }
     if(!list.children.length)list.append(make('p','hws-description','No hay widgets que coincidan con la búsqueda.'));
   }
   search.addEventListener('input',filter);filter();
 }
 function widgetChoice(e,category,type){
   const choice=button('',()=>buildGallery(e,category.id,type),'hws-gallery-item');
   choice.append(make('strong','',W.get(type).title),make('small','',W.descriptions[type]),make('span','hws-arrow','›'));return choice;
 }
 function chooseShortcut(e,p,existing){
   if(!live(e)||e.editor?.state().phase!=='editing'||e.editor.state().gesture)return;
   const opened=window.AuroraGlobalSearch?.openSelector(d,token=>{
     if(!live(e)||e.editor?.state().phase!=='editing'||e.editor.state().gesture||!P.validTarget(token)||!customTarget(token)?.path)return;
     if(existing){if(!e.editor.state().candidate.placements.some(v=>v.instanceId===p.instanceId&&v.sectionType===P.CUSTOM))return;}
     else{const result=e.editor.perform({kind:'add',placement:p});if(!result.ok){say('No se pudo colocar el acceso.');return;}}
     e.shortcuts.set(p.instanceId,token);e.editor.refresh();say('Acceso listo. Guarda para confirmar.');
   });
   if(!opened)say('No se pudo abrir el selector de accesos.');
 }
 function replaceImage(){
   const e=entry;if(!live(e)||e.editor?.state().phase!=='editing'||e.editor.state().gesture)return;
   const p=e.editor.state().candidate.placements.find(p=>p.instanceId===e.editor.selected()&&[W.PHOTO,P.CUSTOM].includes(p.sectionType));
   if(p?.sectionType===P.CUSTOM){chooseShortcut(e,p,true);return;}
   if(!p){say('Selecciona primero un widget de imagen.');return;}
   gallery.dataset.closing='false';gallery.showModal();photoPicker(e,p,true);
 }
 function dispose(){
   window.AuroraGlobalSearch?.closeSelector();const e=entry;entry=null;document.documentElement?.classList.remove('hws-home-lock');if(!e)return;
   clearTimeout(e.readTimer);clearTimeout(e.bootTimer);clearInterval(e.autoTimer);e.reader.close();e.client.close();e.photos.close();clearDraft(e);clearPicker();destroyEditor(e);resetSpatial();
   if(gallery.open)closeGallery(true);options.replaceChildren();grid.replaceChildren();say('');
 }
 function forceClose(){if(exitTimer){clearTimeout(exitTimer);exitTimer=null;}if(d.open)d.close();dispose();d.dataset.closing='false';d.dataset.stage='idle';if(panel){panel.inert=false;panel.removeAttribute?.('aria-busy');}if(bar)bar.inert=false;launch.setAttribute('aria-expanded','false');closing=false;}
 async function close(){
   const e=entry;if(closing||!d.open)return;
   if(e?.busy&&e.client.state().status==='saving'){say('Espera a que termine el guardado.');return;}
   closing=true;
   try{
     if(e?.editor?.state().dirty||e?.pendingPhotos.size||(e&&(favoritesDirty(e)||shortcutDirty(e)))){
       const accepted=window.AuroraConfirm?.ask?await window.AuroraConfirm.ask('Cambios sin guardar','¿Cerrar Home sin guardar la distribución?'):window.confirm('¿Cerrar Home sin guardar la distribución?');
       if(!accepted||entry!==e)return;
     }
     if(motion&&panel&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){d.dataset.closing='true';panel.inert=true;if(bar)bar.inert=true;exitTimer=setTimeout(forceClose,motion.exitMs);return;}
     forceClose();
   }finally{if(!exitTimer)closing=false;}
 }
 function open(){
   if(closing)return;if(d.open){void close();return;}
   if(document.querySelector('dialog[open],.modal.show,[data-ag-news-active="true"]'))return;
   const id=identity();if(!id?.scope||!id?.account)return;
   let client,reader,photos;try{client=P.createClient({base,identity});reader=R.createReader({base,identity});photos=F.create({base,identity});}catch{return;}
   const e={stamp:JSON.stringify(id),client,reader,photos,pendingPhotos:new Map(),draftUrls:new Map(),shortcuts:new Map(),savedShortcuts:new Map(),favorites:[],savedFavorites:[],confirmed:null,pendingCandidate:null,editor:null,ready:false,busy:false,reading:false,stale:false,readGen:0,readTimer:null,autoTimer:null,page:0,pageCount:1,lastSelected:null,cards:new Map(),empty:null,geometry:W.viewport(window.innerWidth,window.innerHeight),geometryKey:'',initial:true,initialPhotos:false,initialMetrics:false,bootTimer:null};
   entry=e;document.documentElement?.classList.add('hws-home-lock');d.dataset.closing='false';d.dataset.blur='none';d.dataset.stage='loading';panel?.setAttribute('aria-busy','true');d.showModal();e.bootTimer=setTimeout(()=>finishEntry(e,true),1200);measure(e);launch.setAttribute('aria-expanded','true');
   if(window.ResizeObserver&&panel){resizeObserver=new window.ResizeObserver(spatialUpdate);resizeObserver.observe(panel);if(bar)resizeObserver.observe(bar);}
   controls(e);void load(e);render(e);e.autoTimer=setInterval(()=>autoRead(e),motion?.refreshMs||60000);
 }
 function placeLaunch(){
   const nav=document.querySelector('.asuras-glass-nav');const bottom=nav?.getBoundingClientRect().bottom;
   if(Number.isFinite(bottom)&&bottom>=0&&bottom<window.innerHeight-44)launch.style.setProperty('--hws-launch-top',Math.ceil(bottom+8)+'px');
   else launch.style.removeProperty('--hws-launch-top');
 }
 placeLaunch();window.addEventListener('resize',placeLaunch);window.visualViewport?.addEventListener('resize',placeLaunch);
 const nav=document.querySelector('.asuras-glass-nav');if(nav&&window.ResizeObserver){const ro=new window.ResizeObserver(placeLaunch);ro.observe(nav);}
 launch.addEventListener('click',open);
 add.addEventListener('click',openGallery);replace?.addEventListener('click',replaceImage);
 function autoRead(e){
   if(!live(e)||closing||document.hidden||!e.ready||e.busy||e.reading||e.editor?.state().phase==='editing')return;
   queueRead(e);
 }
 function page(delta){const e=entry;if(!live(e)||!e.confirmed||e.editor?.state().gesture)return;const index=e.page+delta;if(index<0||index>=e.pageCount)return;e.page=index;if(e.editor?.state().phase==='editing'){e.editor.refresh();controls(e);spatialUpdate();}else{render(e);controls(e);if(!W.fitted(e.confirmed))void readPhotos(e);}}
 prev?.addEventListener('click',()=>page(-1));next?.addEventListener('click',()=>page(1));
 let swipeStart=null;
 panel?.addEventListener('touchstart',ev=>{const t=ev.touches?.[0];swipeStart=entry?.geometry.compact&&ev.touches.length===1&&t&&!gallery.open&&!ev.target?.closest?.('.ale-card')?{x:t.clientX,y:t.clientY}:null;},{passive:true});
 panel?.addEventListener('touchend',ev=>{const start=swipeStart;swipeStart=null;const t=ev.changedTouches?.[0];if(!start||!t||!entry||entry.editor?.state().gesture)return;const dx=t.clientX-start.x,dy=t.clientY-start.y;if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5){gapPress=false;page(dx<0?1:-1);}},{passive:true});
 panel?.addEventListener('touchcancel',()=>{swipeStart=null;},{passive:true});
 document.addEventListener('visibilitychange',()=>{if(entry&&!document.hidden)autoRead(entry);});
 retry.addEventListener('click',()=>{if(entry)void load(entry);});
 d.querySelectorAll('[data-hws-close]').forEach(b=>b.addEventListener('click',close));
 gallery.querySelector('[data-hws-gallery-close]').addEventListener('click',()=>closeGallery());
 gallery.addEventListener('cancel',e=>{e.preventDefault();e.stopPropagation();closeGallery();});
 gallery.addEventListener('close',()=>{if(galleryTimer)clearTimeout(galleryTimer);galleryTimer=null;galleryClosing=false;gallery.dataset.closing='false';clearPicker();options.replaceChildren();if(d.open&&!add.hidden)add.focus();});
 d.addEventListener('wheel',ev=>{if(!gallery.open&&!ev.target?.closest?.('.ale-tools'))ev.preventDefault();},{passive:false});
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
 window.addEventListener('resize',spatialUpdate);window.visualViewport?.addEventListener('resize',spatialUpdate);panel?.addEventListener('scroll',spatialUpdate,{passive:true});
 panel?.addEventListener('animationend',spatialUpdate);
 const dirty=()=>!!entry?.editor?.state().dirty||!!entry?.pendingPhotos.size||!!(entry&&(favoritesDirty(entry)||shortcutDirty(entry)))||entry?.client.state().status==='saving';
 window.AuroraConfirm?.registerDirty(dirty);
 window.addEventListener('beforeunload',ev=>{if(dirty()&&!window.AuroraConfirm?.leaving()){ev.preventDefault();ev.returnValue='';}});
})();
