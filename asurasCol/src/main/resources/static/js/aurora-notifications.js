/* Aurora Notifications: one document-level stack, no persisted messages. */
(()=>{
 'use strict';
 if(window.AuroraNotifications)return;
 const LIFE=5000,EXIT=280,MAX=4;
 const capacity=()=>Number.isFinite(window.innerHeight)&&window.innerHeight<600?2:MAX;
 const types={success:{title:'Correcto',glyph:'✓'},error:{title:'Error',glyph:'!'},warning:{title:'Advertencia',glyph:'!'},info:{title:'Información',glyph:'i'}};
 let host=null,timer=null,exiting=null,exitTimer=null,nextId=0,pausedAt=null,returnFocus=null;
 const visible=[],pending=[],seen=new WeakSet(),shifts=new WeakMap();
 const reduced=()=>window.matchMedia?.('(prefers-reduced-motion: reduce), (forced-colors: active)')?.matches||false;
 const now=()=>performance.now();
 function ensure(){
   if(host)return host;
   host=document.createElement('section');host.className='ag-notifications';host.setAttribute('aria-label','Notificaciones');
   host.addEventListener('pointerenter',pause);host.addEventListener('pointerleave',resumeIfFree);
   host.addEventListener('focusin',pause);host.addEventListener('focusout',()=>queueMicrotask(resumeIfFree));
   document.body.append(host);return host;
 }
 function pause(){if(pausedAt===null){pausedAt=now();clearTimeout(timer);timer=null;}}
 function resumeIfFree(){
   if(document.hidden||host?.matches(':hover')||host?.contains(document.activeElement))return;
   if(pausedAt!==null){for(const v of visible)v.due+=Math.max(0,now()-Math.max(pausedAt,v.shown));pausedAt=null;}
   schedule();
 }
 function schedule(){
   clearTimeout(timer);timer=null;
   if(!visible.length||exiting||pausedAt!==null||document.hidden)return;
   timer=setTimeout(()=>{timer=null;dismiss(visible[0]?.id,false);},Math.max(0,visible[0].due-now()));
 }
 function render(item){
   const layer=ensure(),first=!visible.length;
   const card=document.createElement('article');card.className='ag-notice ag-notice-'+item.type+(first?' ag-notice-drop':' ag-notice-fade');
   const icon=document.createElement('span');icon.className='ag-notice-icon';icon.textContent=types[item.type].glyph;icon.setAttribute('aria-hidden','true');
   const content=document.createElement('div');content.className='ag-notice-content';
   content.setAttribute('role',item.type==='error'||item.type==='warning'?'alert':'status');content.setAttribute('aria-atomic','true');
   const title=document.createElement('strong');title.textContent=types[item.type].title;
   const text=document.createElement('p');text.textContent=item.message;
   const close=document.createElement('button');close.type='button';close.className='ag-notice-close';close.textContent='×';close.setAttribute('aria-label','Cerrar notificación: '+types[item.type].title);
   close.addEventListener('click',()=>dismiss(item.id,true));
   card.append(icon,content,close);layer.append(card);content.append(title,text);
   const shown=now();visible.push({...item,node:card,close,shown,due:shown+LIFE});
 }
 function refill(){while(visible.length<capacity()&&pending.length)render(pending.shift());}
 function show(type,message){
   const value=String(message??'').trim();if(!value)return null;
   const item={id:++nextId,type:Object.prototype.hasOwnProperty.call(types,type)?type:'info',message:value};
   pending.push(item);refill();if(document.hidden)pause();schedule();return item.id;
 }
 function remove(item){
   const focus=item.node.contains(document.activeElement);
   const i=visible.indexOf(item);if(i<0)return;
   const following=visible.slice(i+1).map(v=>({node:v.node,top:v.node.getBoundingClientRect().top}));
   shifts.get(item.node)?.cancel();shifts.delete(item.node);
   visible.splice(i,1);item.node.remove();refill();
   if(!reduced())for(const v of following){
     const dy=v.top-v.node.getBoundingClientRect().top;
     shifts.get(v.node)?.cancel();
     if(dy){
       const animation=v.node.animate?.([{transform:'translateY('+dy+'px)'},{transform:'translateY(0)'}],{duration:220,easing:'ease-out'});
       if(animation)shifts.set(v.node,animation);
     }
   }
   if(focus){const next=visible[Math.min(i,visible.length-1)]?.close;const fallback=returnFocus?.isConnected?returnFocus:document.querySelector('main h1, main h2, h1, h2');
     if(next)next.focus({preventScroll:true});else if(fallback){if(!fallback.matches('button,a,input,select,textarea,[tabindex]'))fallback.setAttribute('tabindex','-1');fallback.focus({preventScroll:true});}
   }
   if(!visible.length){host?.remove();host=null;returnFocus=null;pausedAt=document.hidden?now():null;}
   else resumeIfFree();
   schedule();
 }
 function dismiss(id,manual=true){
   const item=visible.find(v=>v.id===id);
   if(!item){const i=pending.findIndex(v=>v.id===id);if(i>=0)pending.splice(i,1);return false;}
   if(exiting===item){if(!manual)return false;clearTimeout(exitTimer);exiting=null;}
   if(manual){
     if(!reduced())window.AuroraBubble?.pop(document.body,item.node.getBoundingClientRect(),'1091');
     remove(item);return true;
   }
   if(exiting||item!==visible[0])return false;
   clearTimeout(timer);timer=null;exiting=item;
   shifts.get(item.node)?.cancel();shifts.delete(item.node);
   item.node.classList.add('ag-notice-rise');
   const finish=()=>{if(exiting!==item)return;clearTimeout(exitTimer);exitTimer=null;exiting=null;remove(item);};
   if(reduced())finish();else exitTimer=setTimeout(finish,EXIT);
   return true;
 }
 function markers(root){return [...(root.matches?.('[data-ag-flash]')?[root]:[]),...root.querySelectorAll('[data-ag-flash]')];}
 function consume(root=document){
   for(const el of markers(root)){
     if(seen.has(el))continue;seen.add(el);
     const message=(el.querySelector('[data-ag-flash-text]')||el).textContent;
     el.remove();show(el.dataset.agFlash,message);
   }
   for(const el of root.querySelectorAll('[data-ag-flash-fallback]'))el.remove();
 }
 function strip(root){for(const el of markers(root))el.remove();for(const el of root.querySelectorAll('[data-ag-flash-fallback]'))el.remove();}
 // Known, non-sensitive operation codes only. No arbitrary message or business data is stored.
 const reloadMessages=Object.freeze({
   correoAgregado:'Correo agregado correctamente.',correoEliminado:'Correo eliminado.',
   telefonoAgregado:'Teléfono agregado correctamente.',telefonoEliminado:'Teléfono eliminado.',
   direccionAgregada:'Dirección agregada correctamente.',direccionEliminada:'Dirección eliminada.',
   productoAgregado:'Producto agregado al catálogo correctamente.',productoEliminado:'Producto removido del catálogo.'
 });
 const RELOAD='asuras.notice.reload.v1';
 function reloadContext(){
   const account=document.querySelector('meta[name="asuras-shell-account"]')?.content;
   const scope=document.querySelector('meta[name="asuras-continuity-scope"]')?.content;
   const path=window.location?.pathname;
   if(!account||!scope||!path||! /\/(?:clientes|proveedores)\/[1-9]\d*$/.test(path))return null;
   return {account,scope,path};
 }
 function reloadSuccess(code){
   if(!Object.prototype.hasOwnProperty.call(reloadMessages,code))return false;
   const context=reloadContext();
   try{if(!context)throw Error();window.sessionStorage.setItem(RELOAD,JSON.stringify({...context,code,created:Date.now()}));}
   catch(e){show('success',reloadMessages[code]);setTimeout(()=>window.location.reload(),5300);return true;}
   window.location.reload();return true;
 }
 function consumeReload(){
   try{
     const raw=window.sessionStorage.getItem(RELOAD);window.sessionStorage.removeItem(RELOAD);
     if(!raw)return;
     const saved=JSON.parse(raw),context=reloadContext(),age=Date.now()-saved.created;
     if(context&&saved.account===context.account&&saved.scope===context.scope&&saved.path===context.path&&Number.isFinite(age)&&age>=0&&age<30000&&Object.prototype.hasOwnProperty.call(reloadMessages,saved.code))show('success',reloadMessages[saved.code]);
   }catch(e){/* Storage is optional; never replay an unknown message. */}
 }
 function clear(){clearTimeout(timer);clearTimeout(exitTimer);timer=exitTimer=null;exiting=null;for(const item of visible)shifts.get(item.node)?.cancel();visible.length=pending.length=0;pausedAt=null;returnFocus=null;host?.remove();host=null;}
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else resumeIfFree();});
 document.addEventListener('focusin',e=>{if(!host?.contains(e.target))returnFocus=e.target;});
 window.addEventListener('pagehide',clear);
 window.addEventListener('resize',()=>{refill();schedule();});
 window.AuroraNotifications=Object.freeze({show,consume,strip,dismiss,clear,reloadSuccess,diagnostics:()=>({visible:visible.length,pending:pending.length,exiting:exiting?.id??null,paused:pausedAt!==null})});
 consume();consumeReload();
})();
