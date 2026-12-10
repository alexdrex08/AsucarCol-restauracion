/* Aurora Workspace: moves the original DOM nodes, never clones or submits records. */
(() => {
 'use strict';
 const enabled=window.AG_WORKSPACE===true;
 const registry=new Map(),tracked=new Map(),owners=new Map();
 let currentOwner=null;
 const MAX_ORIGINS=8;
 let shell,dock,notice,topOrder=0,mobile=false,resizeRaf=0,submittedForm=null;
 const genie=window.AuroraGenie;
 const dockButtons=new Map();
 const LIMITS=Object.freeze({desktop:3,mobile:1,dock:5});
 let issue='',warning,warningTimer=0;
 function capacity(items,small){return {open:items.filter(x=>x.state==='open').length,minimized:items.filter(x=>x.state==='minimized').length,openMax:small?LIMITS.mobile:LIMITS.desktop,dockMax:LIMITS.dock,mobile:small};}
 function planOpen(items,id,small){const x=items.find(v=>v.id===id),c=capacity(items,small);if(!x)return {ok:false,reason:'unknown'};if(x.state==='open'||c.open<c.openMax)return {ok:true};if(!small)return {ok:false,reason:'open'};if(c.minimized-(x.state==='minimized'?1:0)+c.open>c.dockMax)return {ok:false,reason:'dock'};return {ok:true,swap:true};}
 function canMinimize(items){return capacity(items,false).minimized<LIMITS.dock;}
 function stats(){return capacity(state(),enabled&&!!shell?view().w<620:false);}
 function inform(message){issue=message;if(warning){warning.textContent=message;warning.hidden=false;clearTimeout(warningTimer);warningTimer=setTimeout(()=>{warning.hidden=true;},6500);}emit(message);return false;}
 function clearIssue(){issue='';if(warning)warning.hidden=true;}
 function diagnostics(){return {capacity:stats(),origins:owners.size,retained:[...owners.values()].filter(retained).length,trackedForms:tracked.size,effects:window.AuroraGenie?.diagnostics?.()||null};}
 const rectOf=e=>e&&!e.hidden?e.getBoundingClientRect():null;
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
 const btn=(label,text,fn)=>{const b=make('button','ag-window-button',text);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.addEventListener('click',fn);return b;};
 function safeBounds(v,insets,gap=8){
   const left=v.left+Math.max(gap,insets.left||0),top=v.top+Math.max(gap,insets.top||0);
   const right=v.left+v.width-Math.max(gap,insets.right||0),bottom=v.top+v.height-Math.max(gap,insets.bottom||0);
   return {left,top,width:Math.max(0,right-left),height:Math.max(0,bottom-top)};
 }
 function safeInsets(){
   if(typeof getComputedStyle!=='function')return {};
   const css=getComputedStyle(document.documentElement);
   return Object.fromEntries(['top','right','bottom','left'].map(k=>[k,Math.max(0,parseFloat(css.getPropertyValue?.('--ag-safe-'+k))||0)]));
 }
 const view=()=>{
   const v=window.visualViewport;
   const {top,left,width,height}=safeBounds({top:v?.offsetTop||0,left:v?.offsetLeft||0,width:v?.width||document.documentElement.clientWidth,height:v?.height||innerHeight},safeInsets());
   const nav=document.querySelector('.asuras-glass-nav')?.getBoundingClientRect();
   const y=nav&&nav.bottom>top&&nav.bottom<top+height-180?nav.bottom+8:top;
   const bottom=top+height-(dock&&!dock.hidden?Math.min(Math.max(0,height-100),dock.getBoundingClientRect().height+12):0);
   return {x:left,y,w:width,h:Math.max(0,bottom-y)};
 };
 function fit(rect,b){
   const w=Math.min(b.w,Math.max(Math.min(300,b.w),rect.w)),h=Math.min(b.h,Math.max(Math.min(190,b.h),rect.h));
   return {w,h,x:Math.max(b.x,Math.min(rect.x,b.x+b.w-w)),y:Math.max(b.y,Math.min(rect.y,b.y+b.h-h))};
 }
 const signature=f=>JSON.stringify([...new FormData(f)].filter(([k])=>!['_csrf','idConfirmado','versionConfirmada','confirmado'].includes(k)).map(([k,v])=>[k,typeof v==='string'?v:[v.name,v.size,v.lastModified]]));
 function track(item){for(const f of item.node.querySelectorAll('form'))if(!tracked.has(f))tracked.set(f,signature(f));}
 function dirtyForm(f){return f!==submittedForm&&tracked.has(f)&&f.method.toLowerCase()==='post'&&signature(f)!==tracked.get(f);}
 function dirtyItem(x){return [...x.node.querySelectorAll('form')].some(dirtyForm);}
 function dirty(){return [...tracked.keys()].some(dirtyForm);}
 function hasWork(){return dirty()||[...registry.values()].some(x=>x.state!=='static');}
 function retained(owner){return [...registry.values()].some(x=>x.owner===owner&&(x.state!=='static'||dirtyItem(x)));}
 function untrack(x){for(const f of x.node.querySelectorAll('form'))tracked.delete(f);}
 function unregister(x){untrack(x);registry.delete(x.id);}
 function prune(){for(const [key,owner] of owners){if(owner===currentOwner||retained(owner))continue;for(const x of [...registry.values()])if(x.owner===owner)unregister(x);owners.delete(key);}}
 function keyOf(url){return url.pathname+url.search;}
 function windowId(owner,kind){const m=owner.key.match(/\/(?:restauraciones|clientes)\/(\d+)$/);return m?owner.key.includes('/restauraciones/')?'rest-'+m[1]+':'+kind:'cliente-'+m[1]+':'+kind:kind;}
 function canSwitch(key){if(!enabled)return true;prune();if(owners.has(key))return true;const keep=[...owners.values()].filter(retained);
   if(keep.length>=MAX_ORIGINS)return false;
   // Marcaciones uses fixed IDs and period-specific forms. Do not create another live period.
   if(/\/marcaciones(?:\?|$)/.test(key)&&keep.some(o=>/\/marcaciones(?:\?|$)/.test(o.key)))return false;
   return true;
 }
 function hasOrigin(key){return owners.has(key);}
 function originFor(key){if(!/\/marcaciones$/.test(key))return key;return currentOwner?.key.startsWith(key+'?')?currentOwner.key:owners.has(key)?key:[...owners.values()].find(o=>o.key.startsWith(key+'?')&&retained(o))?.key||key;}
 function findSection(key,kind){return [...registry.values()].find(x=>x.owner.key===key&&x.kind===kind);}
 function sectionState(key,kind){const x=findSection(key,kind);return x?{id:x.id,title:x.title,state:x.state,stale:!!x.stale}:null;}
 function canRebind(view,key){if(!enabled)return true;const owner=owners.get(key);if(!owner)return true;
   const incoming=[...view.querySelectorAll('[data-ag-window]')];
   return [...registry.values()].filter(x=>x.owner===owner&&(x.state!=='static'||dirtyItem(x))).every(x=>incoming.filter(n=>n.dataset.agWindow===x.kind).length===1);
 }
 function disposeEffects(node){window.AuroraLifecycle?.dispose(node);}
 function mountEffects(node){window.AuroraLifecycle?.mount(node);}
 function affectedOrigin(key,change){
   if(!change)return true;
   if(change.modulo==='marcaciones')return /\/marcaciones(?:\?|$)/.test(key);
   if(change.modulo==='restauraciones'){const m=key.match(/\/restauraciones\/([1-9]\d*)$/);return !!m&&Array.isArray(change.restauraciones)&&change.restauraciones.some(id=>String(id)===m[1]);}
   return false;
 }
 function markStale(event){const change=event?.detail?.change;for(const x of registry.values())if(affectedOrigin(x.owner.key,change)){x.stale=true;updateOrigin(x);}}
 function syncOrigins(change){return [...new Set([...registry.values()].filter(x=>x.state!=='static'&&affectedOrigin(x.owner.key,change)).map(x=>x.owner.key))];}
 function refreshOrigin(key,root){
   const owner=owners.get(key);if(!owner||!root)return {updated:0,deferred:0};
   const incoming=[...root.querySelectorAll('[data-ag-window]')],items=[...registry.values()].filter(x=>x.owner===owner);
   if(items.some(x=>incoming.filter(n=>n.dataset.agWindow===x.kind).length!==1))return {updated:0,deferred:items.length};
   window.AuroraBusiness?.mount(root);
   let updated=0,deferred=0;
   for(const x of items){
     const fresh=incoming.find(n=>n.dataset.agWindow===x.kind);
     const focused=x.node.contains(document.activeElement);
     if(dirtyItem(x)||focused&&x.node.querySelector('form')||window.AuroraBusiness?.busy?.()){x.stale=true;updateOrigin(x);deferred++;continue;}
     const pos=x.content?.scrollTop||0,left=x.content?.scrollLeft||0,wasOpen=x.node instanceof HTMLDetailsElement?x.node.open:null;
     disposeEffects(x.node);untrack(x);
     if(x.win)fresh.classList.add('ag-window-detached');
     if(fresh instanceof HTMLDetailsElement)fresh.open=x.win?true:!!wasOpen;
     x.node.replaceWith(fresh);x.node=fresh;track(x);
     if(x.win||owner===currentOwner)mountEffects(fresh);
     if(x.content){x.content.scrollTop=pos;x.content.scrollLeft=left;window.AuroraScrollEdges?.refresh(x.frame);}
     if(focused&&x.win)x.content.focus({preventScroll:true});
     x.stale=false;updateOrigin(x);updated++;
   }
   emit(deferred?'Hay ventanas con datos pendientes; se conservaron los formularios activos.':'Datos de Workspace actualizados.');
   return {updated,deferred};
 }
 function updateOrigin(x){if(!x.originLabel)return;x.originLabel.textContent=x.stale?'Datos pendientes de actualizar · '+x.owner.label:'Origen: '+x.owner.label;}
 function suspend(view){if(!enabled)return;const owner=currentOwner;if(!owner||owner.root!==view)return;currentOwner=null;prune();}
 function mountView(root,key=location.pathname+location.search){
   if(!enabled||!root)return;
   let owner=owners.get(key);if(!owner){owner={key,root,label:root.dataset.agLabel||root.dataset.agView||'Apartado'};owners.set(key,owner);}
   const incoming=[...root.querySelectorAll('[data-ag-window]')];
   if(owner.root!==root){
     for(const x of [...registry.values()].filter(v=>v.owner===owner)){
       const fresh=incoming.find(n=>n.dataset.agWindow===x.kind);
       if(x.state==='static'&&!dirtyItem(x)){unregister(x);continue;}
       if(!fresh)throw Error('Missing persistent section');
       // Rebind the original window/form to the new server-rendered anchor.
       const keepForm=x.node.querySelector('form')!==null;
       fresh.before(x.anchor,x.launch,x.placeholder);
       if(x.state==='static'){fresh.replaceWith(x.node);}
       else if(!keepForm){
         const scroll=x.content.scrollTop;disposeEffects(x.node);untrack(x);
         x.node.classList.remove('ag-window-detached');x.node.replaceWith(fresh);x.node=fresh;
         fresh.classList.add('ag-window-detached');if(fresh instanceof HTMLDetailsElement)fresh.open=true;
         mountEffects(fresh);x.content.scrollTop=scroll;x.stale=false;updateOrigin(x);
       }else{fresh.remove();x.stale=true;updateOrigin(x);}
       track(x);
     }
     owner.root=root;
   }
   currentOwner=owner;
   for(const node of root.querySelectorAll('[data-ag-window]'))register(node,owner);
   prune();emit('Workspace disponible.');
 }
 function openOrigin(key,kind,root=null,quiet=false){
   if(!enabled||!shell)return {ok:false,message:'Activa Aurora Workspace primero.'};
   const existing=findSection(key,kind);
   if(existing){const ok=open(existing.id,false,quiet);return {ok,id:existing.id,title:existing.title,message:ok?'':issue};}
   if(!root||owners.has(key)||!canSwitch(key))return {ok:false,message:'El apartado no está disponible o hay otro periodo de Marcaciones abierto.'};
   const sections=[...root.querySelectorAll('[data-ag-window]')];
   if(sections.filter(n=>n.dataset.agWindow===kind).length!==1||new Set(sections.map(n=>n.dataset.agWindow)).size!==sections.length)return {ok:false,message:'La sección no está disponible para esta cuenta.'};
   // Capacity is checked BEFORE registering a detached view.
   const owner={key,root,label:root.dataset.agLabel||root.dataset.agView||'Apartado'};
   const id=windowId(owner,kind),plan=planOpen([...state(),{id,state:'static'}],id,view().w<620);
   if(!plan.ok)return {ok:false,message:'No hay espacio disponible; minimiza o cierra una ventana.'};
   try{
     window.AuroraBusiness?.mount(root);
     owners.set(key,owner);for(const n of sections)register(n,owner);
     const x=findSection(key,kind);if(!x)throw Error('section collision');
     const ok=open(x.id,false,quiet);if(!ok){prune();return {ok:false,message:issue||'No se pudo abrir.'};}
     mountEffects(x.node);return {ok:true,id:x.id,title:x.title};
   }catch(e){prune();return {ok:false,message:'No se pudo preparar la ventana. Abre el módulo e inténtalo nuevamente.'};}
 }
 function snapshot(){return [...registry.values()].filter(x=>x.state!=='static').map(x=>({origin:x.owner.key,kind:x.kind,state:x.state,rect:x.maximized?(x.savedRect||x.desktopRect||x.rect):(x.desktopRect||x.rect),maximized:!!x.maximized,order:x.order}));}
 function recoverGeometry(id,entry){const x=registry.get(id);if(!x||x.state!=='open')return false;const b=view(),r=window.AuroraContinuity?.rect(entry.rect);if(r){if(b.w<620)x.desktopRect={...r};else x.rect=fit(r,b);x.savedRect={...r};}x.maximized=entry.maximized===true&&b.w>=620;layout();if(entry.state==='minimized'){if(!minimize(id,false,true))return false;updateDock();}emit('Ventana recuperada.');return true;}
 function invalidate(){for(const x of [...registry.values()]){x.motion?.cancel();if(x.win){genie?.cancel(x.win);window.AuroraScrollEdges?.destroy(x.frame);disposeEffects(x.node);x.win.remove();}untrack(x);}registry.clear();owners.clear();tracked.clear();currentOwner=null;updateDock();}

 function emit(message){if(notice)notice.textContent=message;document.dispatchEvent(new CustomEvent('aurora:workspace-change'));}
 function state(){return [...registry.values()].filter(x=>x.owner===currentOwner||x.state!=='static'||dirtyItem(x)).map(x=>({id:x.id,title:x.title,aliases:x.aliases,state:x.state,maximized:!!x.maximized,origin:x.owner.key,remote:x.owner!==currentOwner,stale:!!x.stale}));}
 function place(item,rect){item.rect=rect;Object.assign(item.win.style,{left:rect.x+'px',top:rect.y+'px',width:rect.w+'px',height:rect.h+'px'});window.AuroraScrollEdges?.refresh(item.frame);}
 function raise(item){if(!item.win)return;item.order=++topOrder;const visible=[...registry.values()].filter(x=>x.win).sort((a,b)=>a.order-b.order);visible.forEach((x,i)=>{x.win.style.zIndex=String(i+1);});}
 function animate(el,frames,duration=180){if(!reduced()&&el.animate)el.animate(frames,{duration,easing:'cubic-bezier(.2,.75,.25,1)'});}
 function layout(){const b=view();const wasMobile=mobile;mobile=b.w<620;shell?.classList.toggle('ag-workspace-mobile',mobile);if(mobile&&!wasMobile)for(const x of registry.values())if(x.state==='open'&&!x.maximized)x.desktopRect={...x.rect};if(!mobile&&wasMobile)for(const x of registry.values())if(x.state==='open'&&x.desktopRect&&!x.maximized){x.rect=x.desktopRect;x.desktopRect=null;}const open=[...registry.values()].filter(x=>x.state==='open').sort((a,b)=>b.order-a.order);
   if(mobile&&open.length>1){let returned=0;for(const x of open.slice(1)){if(canMinimize(state()))minimize(x.id,false,true);else{closeWindow(x.id,false,true);returned++;}}updateDock();if(returned)inform('Pantalla pequeña: '+returned+' apartado(s) volvieron a su lugar porque el Dock está lleno. Sus formularios se conservan.');else emit('Pantalla pequeña: las demás ventanas se minimizaron.');}
   for(const x of registry.values())if(x.state==='open')place(x,(mobile||x.maximized)?{x:b.x,y:b.y,w:b.w,h:b.h}:fit(x.rect,b));
 }
 function updateDock(){if(!dock)return;const oldDock=rectOf(dock);
   for(const [id,b] of dockButtons)if(registry.get(id)?.state!=='minimized'){b.parentElement.remove();dockButtons.delete(id);}
   const symbols={cumplimiento:'%',registro:'＋',presupuesto:'$',estadisticas:'▥',historial:'◷',asesores:'♙',exportaciones:'⇩','informacion-restauracion':'ⓘ',guias:'≡','historial-restauracion':'◷','restauraciones-cliente':'▤',correos:'@',telefonos:'☎',direcciones:'⌖'};
   for(const item of registry.values())if(item.state==='minimized'&&!dockButtons.has(item.id)){
     const group=make('div','ag-dock-item'),restore=btn('Restaurar '+item.title,'',()=>open(item.id));
     restore.classList.add('ag-dock-icon');const glyph=make('span','ag-dock-glyph',symbols[item.kind]||'□');glyph.setAttribute('aria-hidden','true');
     restore.append(glyph,make('span','ag-dock-label',item.title));group.append(restore);dock.append(group);dockButtons.set(item.id,restore);
   }
   dock.hidden=!dock.childElementCount;if(dock.hidden&&oldDock)window.AuroraBubble?.pop(document.body,oldDock,'1041');layoutDockOnly();
 }
 function focusDock(id){const b=dockButtons.get(id);b?.scrollIntoView({block:'nearest',inline:'nearest'});b?.focus({preventScroll:true});}
 function dockTarget(id){const b=rectOf(dockButtons.get(id)),d=rectOf(dock);if(!b||!d)return null;const left=Math.max(b.left,d.left),right=Math.min(b.right,d.right);return right-left>8?{left,top:b.top,width:right-left,height:b.height}:null;}
 function transition(item,from,target,reverse,done){if(genie&&from&&target){genie.play(item.win,from,target,reverse,done);return;}done();}
 function layoutDockOnly(){const b=view();for(const x of registry.values())if(x.state==='open')place(x,(mobile||x.maximized)?{x:b.x,y:b.y,w:b.w,h:b.h}:fit(x.rect,b));}
 function mountWindow(item){
   const win=make('section','ag-workspace-window');win.setAttribute('role','dialog');win.setAttribute('aria-modal','false');win.setAttribute('aria-labelledby','ag-win-title-'+item.id);
   const header=make('header','ag-window-header'),title=make('h2','ag-window-title',item.title);title.id='ag-win-title-'+item.id;
   const controls=make('div','ag-window-controls');
   controls.append(btn('Centrar ventana','◎',()=>center(item.id)),btn('Minimizar '+item.title,'−',()=>minimize(item.id)),btn('Maximizar o restaurar tamaño','□',()=>maximize(item.id)),btn('Cerrar y devolver '+item.title,'×',()=>closeWindow(item.id)));
   const origin=make('a','ag-window-origin');origin.href=item.owner.key;origin.title='Volver al origen y consultar datos actuales';origin.dataset.agRefreshOrigin='';item.originLabel=origin;updateOrigin(item);const heading=make('div','ag-window-heading');heading.append(title,origin);header.append(heading,controls);header.tabIndex=0;header.setAttribute('aria-label','Barra de título. Alt y flechas para mover; Alt y Shift con flechas para cambiar tamaño.');
   const frame=make('div','ag-window-scroll-frame');frame.setAttribute('data-ag-scroll-edge','');frame.setAttribute('data-ag-hide-scrollbar','');const content=make('div','ag-window-content');content.setAttribute('data-ag-scroll','');content.tabIndex=0;content.setAttribute('aria-label','Contenido de '+item.title);frame.append(content);
   const grip=make('button','ag-window-grip','◢');grip.type='button';grip.title='Cambiar tamaño arrastrando o con flechas';grip.setAttribute('aria-label',grip.title);
   win.append(header,frame,grip);shell.append(win);
   item.win=win;item.frame=frame;item.content=content;item.header=header;item.grip=grip;
   item.wasOpen=item.node instanceof HTMLDetailsElement?item.node.open:null;
   item.placeholder.hidden=false;item.launch.hidden=true;content.append(item.node);item.node.classList.add('ag-window-detached');if(item.wasOpen!==null)item.node.open=true;
   track(item);mountEffects(item.node);window.AuroraScrollEdges?.mount(frame);
   win.addEventListener('pointerdown',()=>raise(item),{passive:true});win.addEventListener('focusin',()=>raise(item));
   const drag=(handle,resize)=>{let dragState=null;
     handle.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('a,button')&&e.target!==grip||mobile||item.maximized)return;e.preventDefault();item.motion?.cancel();raise(item);handle.setPointerCapture(e.pointerId);dragState={id:e.pointerId,x:e.clientX,y:e.clientY,rect:{...item.rect}};});
     handle.addEventListener('pointermove',e=>{if(!dragState||e.pointerId!==dragState.id)return;const dx=e.clientX-dragState.x,dy=e.clientY-dragState.y,r={...dragState.rect};if(resize){r.w+=dx;r.h+=dy;}else{r.x+=dx;r.y+=dy;}place(item,fit(r,view()));});
     const stop=e=>{if(dragState&&e.pointerId===dragState.id)dragState=null;};['pointerup','pointercancel','lostpointercapture'].forEach(ev=>handle.addEventListener(ev,stop));
   };drag(header,false);drag(grip,true);
   function keys(e){const vec={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!vec||!(e.target===grip||e.altKey&&e.target===header))return;e.preventDefault();const [dx,dy]=vec.map(v=>v*24);if(e.target===grip||e.shiftKey)resizeBy(item.id,dx,dy);else move(item.id,dx,dy);}
   header.addEventListener('keydown',keys);grip.addEventListener('keydown',keys);
 }
 function open(id,focus=true,quiet=false){clearIssue();const x=registry.get(id);if(!enabled||!x)return false;
   if(x.state==='open'){genie?.cancel(x.win);raise(x);if(focus)x.header.focus({preventScroll:true});return true;}
   const b=view(),small=b.w<620,plan=planOpen([...registry.values()],id,small);
   if(!plan.ok)return inform(plan.reason==='dock'?'El Dock está lleno (5 de 5). Restaura una ventana del Dock y ciérrala, o cierra la ventana abierta.':'Ya tienes 3 ventanas abiertas. Minimiza o cierra una antes de abrir otra.');
   const remoteBirth=x.state==='static'&&x.owner!==currentOwner;
   const source=x.state==='minimized'?dockTarget(id):x.launch.isConnected?rectOf(x.launch):null;
   if(x.win){x.motion?.cancel();genie?.cancel(x.win);}
   // Restoring frees a dock slot before a mobile swap. No content is destroyed.
   if(plan.swap){if(x.state==='minimized')x.state='open';for(const other of registry.values())if(other.id!==id&&other.state==='open')minimize(other.id,false,true);}
   if(!x.win){mountWindow(x);const i=[...registry.values()].filter(v=>v.state==='open').length;const w=Math.min(720,b.w),h=Math.min(520,b.h);x.rect={x:b.x+Math.min(i*28,Math.max(0,b.w-w)),y:b.y+Math.min(i*28,Math.max(0,b.h-h)),w,h};}
   x.state='open';x.win.hidden=false;x.placeholder.querySelector('[data-ag-window-status]').textContent='Abierto en una ventana';raise(x);updateDock();layout();
   const target=rectOf(x.win);const previous=document.activeElement;
   const done=()=>{if(focus&&x.state==='open'&&(document.activeElement===previous||document.activeElement===document.body||!document.activeElement?.isConnected))x.header.focus({preventScroll:true});};
   if(remoteBirth){
     if(!quiet)x.motion=window.AuroraMotion?.bubbleIn(x.win,reduced())||null;
     done();
   }else if(quiet)done();
   else transition(x,target,source,true,done);
   if(focus&&!x.win.inert)x.header.focus({preventScroll:true});emit(x.title+' abierta.');return true;
 }
 function minimize(id,focus=true,batch=false){if(!batch)clearIssue();const x=registry.get(id);if(!x||x.state!=='open')return false;if(!canMinimize(state()))return batch?false:inform('El Dock está lleno (5 de 5). Restaura una ventana del Dock y ciérrala antes de minimizar otra.');x.motion?.cancel();genie?.cancel(x.win);const from=rectOf(x.win);x.state='minimized';x.placeholder.querySelector('[data-ag-window-status]').textContent='Minimizado en el dock';if(batch){x.win.hidden=true;return true;}updateDock();if(focus)focusDock(id);const target=dockTarget(id);transition(x,from,target,false,()=>{if(x.state==='minimized')x.win.hidden=true;});emit(x.title+' minimizada.');return true;}
 function closeWindow(id,focus=true,batch=false){if(!batch)clearIssue();const x=registry.get(id);if(!x||x.state==='static')return false;
   x.motion?.cancel();genie?.cancel(x.win);
   const from=rectOf(x.win);
   if(!batch&&from&&!reduced())window.AuroraBubble?.pop(shell,from,x.win.style.zIndex);
   window.AuroraScrollEdges?.destroy(x.frame);x.placeholder.after(x.node);x.node.classList.remove('ag-window-detached');if(x.wasOpen!==null)x.node.open=x.wasOpen;
   x.win.remove();x.win=null;x.originLabel=null;x.state='static';x.maximized=false;x.placeholder.hidden=true;x.launch.hidden=false;
   if(!batch){updateDock();if(focus&&x.launch.isConnected)x.launch.focus({preventScroll:true});emit(x.title+(x.owner===currentOwner?' devuelta a su apartado.':dirtyItem(x)?' devuelta a su origen; borrador conservado.':' cerrada.'));}prune();return true;}
 function motionRect(x,from){if(!from||reduced()||!x.win?.animate)return;const to=rectOf(x.win);if(!to||!to.width||!to.height)return;x.motion?.cancel();x.motion=x.win.animate([{transformOrigin:'top left',transform:`translate(${from.left-to.left}px,${from.top-to.top}px) scale(${from.width/to.width},${from.height/to.height})`},{transformOrigin:'top left',transform:'none'}],{duration:300,easing:'cubic-bezier(.2,.8,.2,1)'});const finish=window.AuroraGenie?.measure?.('geometry');if(finish)x.motion.finished.then(finish,finish);}
 function maximize(id){clearIssue();const x=registry.get(id);if(!x||x.state!=='open')return false;if(mobile)return false;genie?.cancel(x.win);const from=rectOf(x.win);x.motion?.cancel();
   if(!x.maximized){x.savedRect={...x.rect};x.maximized=true;}else{x.maximized=false;x.rect=x.savedRect||x.rect;}layout();motionRect(x,from);return true;}
 function move(id,dx,dy){clearIssue();const x=registry.get(id);if(!x||x.state!=='open'||mobile||x.maximized)return false;x.motion?.cancel();genie?.cancel(x.win);place(x,fit({...x.rect,x:x.rect.x+dx,y:x.rect.y+dy},view()));return true;}
 function resizeBy(id,dw,dh){clearIssue();const x=registry.get(id);if(!x||x.state!=='open'||mobile||x.maximized)return false;genie?.cancel(x.win);place(x,fit({...x.rect,w:x.rect.w+dw,h:x.rect.h+dh},view()));return true;}
 function center(id){clearIssue();const x=registry.get(id);if(!x||x.state!=='open'||mobile||x.maximized)return false;genie?.cancel(x.win);const from=rectOf(x.win);x.motion?.cancel();const b=view();place(x,fit({...x.rect,x:b.x+(b.w-x.rect.w)/2,y:b.y+(b.h-x.rect.h)/2},b));motionRect(x,from);return true;}
 function all(action){clearIssue();let count=0;const affected=[];const before=stats();
   for(const x of registry.values()){
     if(action==='close'&&x.state==='open'&&closeWindow(x.id,false,false))count++;
     else if(action==='close'&&x.state==='minimized'&&closeWindow(x.id,false,true))count++;
     if(action==='minimize'&&x.state==='open'&&canMinimize(state())){genie?.cancel(x.win);const from=rectOf(x.win);if(minimize(x.id,false,true)){affected.push({x,from});count++;}}
     if(action==='restore'&&x.state==='minimized'){if(stats().open>=stats().openMax)break;if(open(x.id,false))count++;}
   }
   updateDock();affected.slice(0,3).forEach(({x,from})=>{const target=dockTarget(x.id);if(!from||!target||reduced())return;x.win.hidden=false;transition(x,from,target,false,()=>{if(x.state==='minimized')x.win.hidden=true;});});
   if(action==='minimize'&&count<before.open)inform('Dock lleno: '+count+' minimizada(s); '+(before.open-count)+' siguen abiertas.');else if(action==='restore'&&count<before.minimized)inform('Límite de ventanas abiertas: '+count+' restaurada(s); '+(before.minimized-count)+' siguen en el Dock.');else emit('Workspace actualizado.');return count;
 }
 function register(node,owner){const kind=node.dataset.agWindow,id=windowId(owner,kind);if(!kind||registry.has(id))return;
     const title=(node.dataset.agTitle||kind)+(owner.label&&/\/(?:restauraciones|clientes)\/\d+$/.test(owner.key)?' · '+owner.label:''),anchor=document.createComment('aurora:'+id),launch=btn('Abrir '+title+' como ventana','↗ Abrir ventana',()=>open(id)),placeholder=make('div','ag-window-placeholder');
     launch.classList.add('ag-window-launch');const label=make('span','',title+' · '),status=make('small','','Abierto en una ventana');status.dataset.agWindowStatus='';placeholder.append(label,status,btn('Mostrar '+title,'Mostrar',()=>open(id)),btn('Devolver '+title,'Volver al apartado',()=>{if(registry.get(id)?.state==='minimized'){open(id);return;}closeWindow(id);}));placeholder.hidden=true;
     node.before(anchor,launch,placeholder);track({node});registry.set(id,{id,kind,owner,title,aliases:[kind,...(node.dataset.agAlias||'').split('|')],node,anchor,launch,placeholder,state:'static',win:null,order:0,stale:false});
 }
 function init(){if(!enabled)return;
   shell=make('div','ag-workspace-layer');dock=make('nav','ag-workspace-dock');dock.setAttribute('aria-label','Ventanas minimizadas');dock.hidden=true;notice=make('div','visually-hidden');notice.setAttribute('role','status');warning=make('div','ag-workspace-warning');warning.hidden=true;warning.setAttribute('aria-hidden','true');document.body.append(shell,dock,notice,warning);genie?.magnify(dock);
   mountView(document.querySelector('main'));
   document.addEventListener('click',e=>{const a=e.target.closest('[data-glass-open]');if(!a)return;const source=[...registry.values()].find(v=>v.node.contains(a));const owner=source?.owner||currentOwner;const x=[...registry.values()].find(v=>v.owner===owner&&v.node.id===a.dataset.glassOpen);if(!x)return;if(x.state!=='static'||x.owner!==currentOwner){e.preventDefault();open(x.id);}else if(x.node instanceof HTMLDetailsElement)x.node.open=true;});
   const schedule=()=>{for(const x of registry.values())x.motion?.cancel();genie?.cancelAll();window.AuroraBubble?.cancelAll();if(!resizeRaf)resizeRaf=requestAnimationFrame(()=>{resizeRaf=0;layout();});};
   window.addEventListener('resize',schedule,{passive:true});window.addEventListener('scroll',schedule,{passive:true});window.visualViewport?.addEventListener('resize',schedule,{passive:true});window.visualViewport?.addEventListener('scroll',schedule,{passive:true});
   document.addEventListener('submit',e=>{if(tracked.has(e.target)&&e.target.method.toLowerCase()==='post')queueMicrotask(()=>{if(!e.defaultPrevented)submittedForm=e.target;});});
   document.addEventListener('aurora:confirmed-submit',e=>{if(tracked.has(e.detail?.form))submittedForm=e.detail.form;});
   window.AuroraConfirm?.registerDirty(dirty);document.addEventListener('aurora:data-changed',markStale);
   window.addEventListener('beforeunload',e=>{if(hasWork()&&!window.AuroraConfirm?.leaving()){e.preventDefault();e.returnValue='';}setTimeout(()=>{submittedForm=null;},0);});
 }
 window.AuroraWorkspace=Object.freeze({safeBounds,enabled,state,affectedOrigin,syncOrigins,refreshOrigin,open,minimize,close:closeWindow,maximize,center,move,resizeBy,all,fit,limits:stats,planOpen,capacity,canMinimize,lastIssue:()=>issue,diagnostics,mountView,suspend,canSwitch,canRebind,hasWork,hasOrigin,originFor,sectionState,openOrigin,markStale,invalidate,keyOf,windowId,snapshot,recoverGeometry});
 init();
})();