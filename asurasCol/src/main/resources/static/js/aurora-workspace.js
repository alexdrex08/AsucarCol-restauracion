/* Aurora Workspace: moves the original DOM nodes, never clones or submits records. */
(() => {
 'use strict';
 const enabled=window.AG_WORKSPACE===true;
 const registry=new Map(),tracked=new Map();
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
 function diagnostics(){return {capacity:stats(),effects:window.AuroraGenie?.diagnostics?.()||null};}
 const rectOf=e=>e&&!e.hidden?e.getBoundingClientRect():null;
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e;};
 const btn=(label,text,fn)=>{const b=make('button','ag-window-button',text);b.type='button';b.title=label;b.setAttribute('aria-label',label);b.addEventListener('click',fn);return b;};
 const view=()=>{
   const v=window.visualViewport,top=(v?.offsetTop||0)+8,left=(v?.offsetLeft||0)+8;
   const width=Math.max(0,(v?.width||document.documentElement.clientWidth)-16),height=Math.max(0,(v?.height||innerHeight)-16);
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
 function dirty(){for(const [f,s] of tracked)if(f!==submittedForm&&f.isConnected&&f.method.toLowerCase()==='post'&&signature(f)!==s)return true;return false;}
 function emit(message){if(notice)notice.textContent=message;document.dispatchEvent(new CustomEvent('aurora:workspace-change'));}
 function state(){return [...registry.values()].map(x=>({id:x.id,title:x.title,aliases:x.aliases,state:x.state,maximized:!!x.maximized}));}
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
     restore.classList.add('ag-dock-icon');const glyph=make('span','ag-dock-glyph',symbols[item.id]||'□');glyph.setAttribute('aria-hidden','true');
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
   header.append(title,controls);header.tabIndex=0;header.setAttribute('aria-label','Barra de título. Alt y flechas para mover; Alt y Shift con flechas para cambiar tamaño.');
   const frame=make('div','ag-window-scroll-frame');frame.setAttribute('data-ag-scroll-edge','');frame.setAttribute('data-ag-hide-scrollbar','');const content=make('div','ag-window-content');content.setAttribute('data-ag-scroll','');content.tabIndex=0;content.setAttribute('aria-label','Contenido de '+item.title);frame.append(content);
   const grip=make('button','ag-window-grip','◢');grip.type='button';grip.title='Cambiar tamaño arrastrando o con flechas';grip.setAttribute('aria-label',grip.title);
   win.append(header,frame,grip);shell.append(win);
   item.win=win;item.frame=frame;item.content=content;item.header=header;item.grip=grip;
   item.wasOpen=item.node instanceof HTMLDetailsElement?item.node.open:null;
   item.placeholder.hidden=false;item.launch.hidden=true;content.append(item.node);item.node.classList.add('ag-window-detached');if(item.wasOpen!==null)item.node.open=true;
   track(item);window.AuroraScrollEdges?.mount(frame);
   win.addEventListener('pointerdown',()=>raise(item),{passive:true});win.addEventListener('focusin',()=>raise(item));
   const drag=(handle,resize)=>{let dragState=null;
     handle.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('button')&&e.target!==grip||mobile||item.maximized)return;e.preventDefault();item.motion?.cancel();raise(item);handle.setPointerCapture(e.pointerId);dragState={id:e.pointerId,x:e.clientX,y:e.clientY,rect:{...item.rect}};});
     handle.addEventListener('pointermove',e=>{if(!dragState||e.pointerId!==dragState.id)return;const dx=e.clientX-dragState.x,dy=e.clientY-dragState.y,r={...dragState.rect};if(resize){r.w+=dx;r.h+=dy;}else{r.x+=dx;r.y+=dy;}place(item,fit(r,view()));});
     const stop=e=>{if(dragState&&e.pointerId===dragState.id)dragState=null;};['pointerup','pointercancel','lostpointercapture'].forEach(ev=>handle.addEventListener(ev,stop));
   };drag(header,false);drag(grip,true);
   function keys(e){const vec={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!vec||!(e.target===grip||e.altKey&&e.target===header))return;e.preventDefault();const [dx,dy]=vec.map(v=>v*24);if(e.target===grip||e.shiftKey)resizeBy(item.id,dx,dy);else move(item.id,dx,dy);}
   header.addEventListener('keydown',keys);grip.addEventListener('keydown',keys);
 }
 function open(id,focus=true){clearIssue();const x=registry.get(id);if(!enabled||!x)return false;
   if(x.state==='open'){genie?.cancel(x.win);raise(x);if(focus)x.header.focus({preventScroll:true});return true;}
   const b=view(),small=b.w<620,plan=planOpen(state(),id,small);
   if(!plan.ok)return inform(plan.reason==='dock'?'El Dock está lleno (5 de 5). Restaura una ventana del Dock y ciérrala, o cierra la ventana abierta.':'Ya tienes 3 ventanas abiertas. Minimiza o cierra una antes de abrir otra.');
   const source=x.state==='minimized'?dockTarget(id):rectOf(x.launch);
   if(x.win){x.motion?.cancel();genie?.cancel(x.win);}
   // Restoring frees a dock slot before a mobile swap. No content is destroyed.
   if(plan.swap){if(x.state==='minimized')x.state='open';for(const other of registry.values())if(other.id!==id&&other.state==='open')minimize(other.id,false,true);}
   if(!x.win){mountWindow(x);const i=[...registry.values()].filter(v=>v.state==='open').length;const w=Math.min(720,b.w),h=Math.min(520,b.h);x.rect={x:b.x+Math.min(i*28,Math.max(0,b.w-w)),y:b.y+Math.min(i*28,Math.max(0,b.h-h)),w,h};}
   x.state='open';x.win.hidden=false;x.placeholder.querySelector('[data-ag-window-status]').textContent='Abierto en una ventana';raise(x);updateDock();layout();
   const target=rectOf(x.win);const previous=document.activeElement;transition(x,target,source,true,()=>{if(focus&&x.state==='open'&&(document.activeElement===previous||document.activeElement===document.body||!document.activeElement?.isConnected))x.header.focus({preventScroll:true});});
   if(focus&&!x.win.inert)x.header.focus({preventScroll:true});emit(x.title+' abierta.');return true;
 }
 function minimize(id,focus=true,batch=false){if(!batch)clearIssue();const x=registry.get(id);if(!x||x.state!=='open')return false;if(!canMinimize(state()))return batch?false:inform('El Dock está lleno (5 de 5). Restaura una ventana del Dock y ciérrala antes de minimizar otra.');x.motion?.cancel();genie?.cancel(x.win);const from=rectOf(x.win);x.state='minimized';x.placeholder.querySelector('[data-ag-window-status]').textContent='Minimizado en el dock';if(batch){x.win.hidden=true;return true;}updateDock();if(focus)focusDock(id);const target=dockTarget(id);transition(x,from,target,false,()=>{if(x.state==='minimized')x.win.hidden=true;});emit(x.title+' minimizada.');return true;}
 function closeWindow(id,focus=true,batch=false){if(!batch)clearIssue();const x=registry.get(id);if(!x||x.state==='static')return false;
   x.motion?.cancel();genie?.cancel(x.win);
   const from=rectOf(x.win);
   if(!batch&&from&&!reduced())window.AuroraBubble?.pop(shell,from,x.win.style.zIndex);
   window.AuroraScrollEdges?.destroy(x.frame);x.placeholder.after(x.node);x.node.classList.remove('ag-window-detached');if(x.wasOpen!==null)x.node.open=x.wasOpen;
   x.win.remove();x.win=null;x.state='static';x.maximized=false;x.placeholder.hidden=true;x.launch.hidden=false;
   if(!batch){updateDock();if(focus)x.launch.focus({preventScroll:true});emit(x.title+' devuelta a su apartado.');}return true;}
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
 function init(){if(!enabled)return;
   shell=make('div','ag-workspace-layer');dock=make('nav','ag-workspace-dock');dock.setAttribute('aria-label','Ventanas minimizadas');dock.hidden=true;notice=make('div','visually-hidden');notice.setAttribute('role','status');warning=make('div','ag-workspace-warning');warning.hidden=true;warning.setAttribute('aria-hidden','true');document.body.append(shell,dock,notice,warning);genie?.magnify(dock);
   for(const node of document.querySelectorAll('main [data-ag-window]')){const id=node.dataset.agWindow;if(!id||registry.has(id))continue;
     const title=node.dataset.agTitle||id,anchor=document.createComment('aurora:'+id),launch=btn('Abrir '+title+' como ventana','↗ Abrir ventana',()=>open(id)),placeholder=make('div','ag-window-placeholder');
     launch.classList.add('ag-window-launch');const label=make('span','',title+' · '),status=make('small','','Abierto en una ventana');status.dataset.agWindowStatus='';placeholder.append(label,status,btn('Mostrar '+title,'Mostrar',()=>open(id)),btn('Devolver '+title,'Volver al apartado',()=>{if(registry.get(id)?.state==='minimized'){open(id);return;}closeWindow(id);}));placeholder.hidden=true;
     node.before(anchor,launch,placeholder);track({node});registry.set(id,{id,title,aliases:(node.dataset.agAlias||'').split('|'),node,anchor,launch,placeholder,state:'static',win:null,order:0});
   }
   document.addEventListener('click',e=>{const a=e.target.closest('[data-glass-open]');if(!a)return;const x=[...registry.values()].find(v=>v.node.id===a.dataset.glassOpen);if(x&&x.state!=='static'){e.preventDefault();open(x.id);}});
   const schedule=()=>{for(const x of registry.values())x.motion?.cancel();genie?.cancelAll();window.AuroraBubble?.cancelAll();if(!resizeRaf)resizeRaf=requestAnimationFrame(()=>{resizeRaf=0;layout();});};
   window.addEventListener('resize',schedule,{passive:true});window.addEventListener('scroll',schedule,{passive:true});window.visualViewport?.addEventListener('resize',schedule,{passive:true});window.visualViewport?.addEventListener('scroll',schedule,{passive:true});
   document.addEventListener('submit',e=>{if(tracked.has(e.target)&&e.target.method.toLowerCase()==='post')queueMicrotask(()=>{if(!e.defaultPrevented)submittedForm=e.target;});});
   document.addEventListener('aurora:confirmed-submit',e=>{if(tracked.has(e.detail?.form))submittedForm=e.detail.form;});
   window.AuroraConfirm?.registerDirty(dirty);
   window.addEventListener('beforeunload',e=>{if(dirty()&&!window.AuroraConfirm?.leaving()){e.preventDefault();e.returnValue='';}setTimeout(()=>{submittedForm=null;},0);});
 }
 window.AuroraWorkspace=Object.freeze({enabled,state,open,minimize,close:closeWindow,maximize,center,move,resizeBy,all,fit,limits:stats,planOpen,capacity,canMinimize,lastIssue:()=>issue,diagnostics});
 init();
})();