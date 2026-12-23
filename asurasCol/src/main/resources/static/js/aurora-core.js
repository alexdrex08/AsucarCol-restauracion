/* Aurora Core 4.2: opt-in, same-origin GET navigation. Never execute fetched scripts.
 * Only explicitly migrated views can enter/leave the persistent shell.
 * Everything else retains the original browser navigation and security checks.
 */
(()=>{
 'use strict';
 const legacyRoutes=Object.freeze({'/principal':'inicio','/dashboard':'dashboard','/reportes/principal':'reportes','/reportes/general':'reportes-general','/nosotros':'nosotros','/marcaciones':'marcaciones','/restauraciones':'restauraciones','/clientes':'clientes','/exportaciones':'exportaciones'});
 function legacyRoute(url,base,origin){
   if(url.origin!==origin||url.hash||url.username||url.password)return null;
   if(base&& !url.pathname.startsWith(base+'/'))return null;
   const p=url.pathname.slice(base.length);
   if(url.search){const q=new URLSearchParams(url.search);
     if(p==='/marcaciones'){if([...q.keys()].some(k=>!['periodo','semana'].includes(k))||q.getAll('periodo').length>1||q.getAll('semana').length>1||q.has('periodo')&&!/^20\d\d-(?:0[1-9]|1[0-2])$|^2100-(?:0[1-9]|1[0-2])$/.test(q.get('periodo'))||q.has('semana')&&!/^[1-6]?$/.test(q.get('semana')))return null;}
     else if(p==='/exportaciones'){if([...q.keys()].some(k=>k!=='modulo')||q.getAll('modulo').length!==1||!['restauraciones','clientes','marcaciones'].includes(q.get('modulo')))return null;}
     else return null;
   }
   if(/^\/restauraciones\/[1-9]\d*$/.test(p))return 'restauracion-detalle';
   return Object.prototype.hasOwnProperty.call(legacyRoutes,p)?legacyRoutes[p]:null;
 }
 const candidateRegistry=window.AuroraNavigationRegistry;
 const registry=candidateRegistry?.version===1&&typeof candidateRegistry.classify==='function'&&typeof candidateRegistry.resolve==='function'&&candidateRegistry.partialRoutes?candidateRegistry:null;
 const routes=registry?registry.partialRoutes:legacyRoutes;
 const routeSource=registry?'registry-v1':'legacy';
 function route(url,base,origin){
   // Compatibility is only for a missing/incompatible registry, never for a rejected URL.
   if(!registry)return legacyRoute(url,base,origin);
   const target=registry.classify(url,base,origin);
   return target?.strategy==='partial'?target.view:null;
 }
 const api={route,routes,routeSource,enabled:false};
 if(typeof document==='undefined'){window.AuroraCore=Object.freeze(api);return;}
 const root=document.getElementById('azoe-root'),account=()=>document.querySelector('meta[name="asuras-shell-account"]')?.content||'';
 const initial=document.querySelector('#page-content-wrapper > main[data-ag-view]');
 if(!root||!account()||!initial||!window.fetch||!window.DOMParser||!window.history?.pushState){window.AuroraCore=Object.freeze(api);return;}
 const base=(root.dataset.base||'/').replace(/\/$/,'');
 const origin=location.origin,marker='asuras-core-4.2';
 const identify=u=>route(u,base,origin);
 if(identify(new URL(location.href))!==initial.dataset.agView){window.AuroraCore=Object.freeze(api);return;}
 let current=initial,activeUrl=location.href,sequence=0,controller=null,loading=false,scheduled=0,lastScrollSave=0;
 let counters={partial:0,fallback:0,failed:0,aborted:0};
 let lastReason='',remoteEpoch=0,remoteRequest=null,remoteCount=0,remoteRevoked=false,syncEpoch=0,syncRequest=null;
 const syncQueue=new Set();
 function revoke(expired=false){if(remoteRevoked)return;remoteRevoked=true;stop();window.AuroraNotifications?.clear();syncEpoch++;syncRequest?.abort();syncQueue.clear();if(expired)continuity?.expire(recovering?undefined:ws?.snapshot?.());window.AzoeRemote?.reset();if(!expired&&!continuity?.isRevoked?.()){if(continuity?.invalidate)continuity.invalidate();else continuity?.clear();}remoteEpoch++;remoteRequest?.abort();ws?.invalidate?.();}
 let historyIndex=0,rollbackHref=null;
 function restoreHistory(target){if(Number.isInteger(target?.agIndex)&&target.agIndex!==historyIndex&&typeof history.go==='function'){rollbackHref=activeUrl;history.go(historyIndex-target.agIndex);}else{history.replaceState({agCore:marker,agIndex:historyIndex,scrollX:window.scrollX,scrollY:window.scrollY},'',activeUrl);}}
 const status=document.createElement('div');status.className='ag-core-status visually-hidden';status.setAttribute('role','status');status.setAttribute('aria-live','polite');document.body.append(status);
 const bar=document.createElement('div');bar.className='ag-core-progress';bar.hidden=true;bar.setAttribute('aria-hidden','true');document.body.append(bar);
 const report=(s)=>{status.textContent=s;};
 const busy=v=>{loading=v;bar.hidden=!v;current?.setAttribute('aria-busy',String(v));};
 const ws=window.AuroraWorkspace;
 const persistent=typeof ws?.mountView==='function';
 const key=url=>url.pathname+url.search;
 const allowed=()=>!document.querySelector('.modal.show,dialog[open]:not(#ag-sidebar-dialog),[data-ag-news-active="true"]')&&!window.AuroraBusiness?.busy?.()&&(persistent||!ws?.state()?.some(x=>x.state!=='static')&&!window.AuroraConfirm?.hasDirty?.());
 const canSwitch=url=>!persistent||ws.canSwitch(key(url));
 function blocked(message,reason='blocked'){lastReason=reason;report(message);const n=document.createElement('div');n.className='alert alert-warning ag-core-error';n.setAttribute('role','alert');n.textContent=message;current.querySelector('.ag-core-error')?.remove();current.prepend(n);return false;}
 const signature=doc=>Array.from(doc.querySelectorAll('.asuras-glass-nav a[href],#sidebar-wrapper a[href]')).map(a=>a.getAttribute('href')).join('\n');
 const identity=account(),menuSignature=signature(document),continuity=window.AuroraContinuity,loginScope=continuity?.scope();
 const sameSession=doc=>!loginScope||doc.querySelector('meta[name="asuras-continuity-scope"]')?.content===loginScope;
 let recovering=false,recoveryCancelled=false,logoutPending=false,newSessionRecovery=false,offerNode=null;
 function expireSession(url){if(remoteRevoked)return;revoke(true);location.assign(url);}
 function expiredResponse(res){const url=continuity?.loginUrl?.(res,base);if(!url)return false;expireSession(url);return true;}
 function cancelRecovery(){if(recovering){recoveryCancelled=true;remoteRequest?.abort();}}
 function syncMenu(doc){
   for(const selector of ['.asuras-glass-nav a[href]','#sidebar-wrapper a[href]']){
     const old=Array.from(document.querySelectorAll(selector)),fresh=Array.from(doc.querySelectorAll(selector));
     old.forEach((a,i)=>{
       const b=fresh[i];if(!b)return;
       for(const cls of ['active','active-dad'])a.classList.toggle(cls,b.classList.contains(cls));
       const icons=a.querySelectorAll('i'),other=b.querySelectorAll('i');icons.forEach((ic,j)=>ic.classList.toggle('active',!!other[j]?.classList.contains('active')));
       if(!a.getAttribute('href').startsWith('#')&&a.pathname===location.pathname&&!a.search&&!a.hash)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
     });
   }
   document.querySelectorAll('#sidebar-wrapper a[data-bs-toggle="collapse"][aria-controls]').forEach(a=>{
     const id=a.getAttribute('aria-controls'),el=document.getElementById(id),fresh=doc.getElementById(id);
     if(el&&fresh){const show=fresh.classList.contains('show');el.classList.toggle('show',show);a.setAttribute('aria-expanded',String(show));a.classList.toggle('collapsed',!show);}
   });
 }
 function dispose(view){
   window.AuroraLifecycle?.dispose(view,{view:true});
   document.dispatchEvent(new CustomEvent('aurora:view-unmount',{detail:{view}}));
 }
 function mount(view){
   window.AuroraLifecycle?.mount(view,{view:true});
   window.AuroraNotifications?.consume(view);
   document.dispatchEvent(new CustomEvent('aurora:view-mount',{detail:{view}}));
 }
 function safeMain(doc,id){
   const items=doc.querySelectorAll('#page-content-wrapper > main[data-ag-view]');
   if(items.length!==1||items[0].dataset.agView!==id)return null;
   const view=items[0];
   if(view.querySelector('script,iframe,object,embed,base,link,style,meta,template,svg use'))return null;
   if(!['marcaciones','clientes','exportaciones'].includes(id)&&view.querySelector('form'))return null;
   if(!['marcaciones','restauracion-detalle'].includes(id)&&view.querySelector('[data-ag-window]'))return null;
   for(const form of view.querySelectorAll('form')){
     const target=new URL(form.getAttribute('action')||'',origin+base+'/');
     const method=(form.getAttribute('method')||'get').toLowerCase();
     const p=target.pathname.slice(base.length);
     if(target.origin!==origin||!target.pathname.startsWith(base+'/')||target.search||target.hash||!(method==='get'&&['/marcaciones','/marcaciones/exportar','/exportaciones/xlsx'].includes(p)||method==='post'&&(/^\/marcaciones\/(?:dia|presupuesto|asesor)$/.test(p)||id==='clientes'&&/^\/clientes\/[1-9]\d*\/eliminar$/.test(p))))return null;
   }
   for(const el of [view,...view.querySelectorAll('*')]){
     for(const a of el.attributes){if(/^on/i.test(a.name)||a.name.toLowerCase()==='srcdoc'||/^(?:href|src|action|formaction|xlink:href)$/i.test(a.name)&&/^\s*(?:javascript|data|vbscript):/i.test(a.value))return null;}
   }
   return view;
 }
 function imported(view,url){
   const fresh=document.importNode(view,true);
   for(const el of fresh.querySelectorAll('[href],[src],[action]'))for(const attr of ['href','src','action']){
     const v=el.getAttribute(attr);if(v&&!v.startsWith('#'))el.setAttribute(attr,new URL(v,url.href).href);
   }
   return fresh;
 }
 async function openRemote(path,kind,fromRecovery=false){
   if(!fromRecovery)cancelRecovery();
   if(remoteRevoked)return {ok:false,message:'La sesión cambió. Recarga Asuras antes de continuar.'};
   if(!ws?.enabled||typeof ws.openOrigin!=='function')return {ok:false,message:'Aurora Workspace está desactivado.'};
   let url;try{url=new URL(path,origin);}catch(e){return {ok:false,message:'Ruta no válida.'};}
   const id=identify(url),kinds=id==='marcaciones'?['cumplimiento','registro','presupuesto','estadisticas','historial','asesores','exportaciones']:id==='restauracion-detalle'?['informacion-restauracion','guias','historial-restauracion']:[];
   if(!kinds.includes(kind))return {ok:false,message:'Apartado no compatible con apertura remota.'};
   if(!allowed())return {ok:false,message:'Termina el diálogo o la operación actual antes de abrir otra ventana.'};
   if(id==='marcaciones'&&!url.search)url=new URL(ws.originFor(key(url)),origin);
   const ownerKey=key(url);
   if(ws.sectionState(ownerKey,kind)){if(ws.sectionState(ownerKey,kind).stale&&ws.refreshOrigin&&!recovering)await refreshRemoteOrigin(ownerKey);if(remoteRevoked)return {ok:false,message:'La sesión cambió.'};return ws.openOrigin(ownerKey,kind,null,fromRecovery);}
   if(!ws.canSwitch(ownerKey))return {ok:false,message:'No hay espacio o hay otro periodo de Marcaciones abierto.'};
   remoteRequest?.abort();const req=new AbortController();remoteRequest=req;const epoch=remoteEpoch,finish=window.AuroraPerformance?.start('remote-open');
   try{
     const res=await fetch(url.href,{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'follow',signal:req.signal,headers:{Accept:'text/html'}});
     if(req.signal.aborted||epoch!==remoteEpoch)return {ok:false,message:'Solicitud cancelada.'};
     if(expiredResponse(res))return {ok:false,message:'Vuelve a iniciar sesión.'};
     if(newSessionRecovery&&fromRecovery&&res.status===403&&!res.redirected)return {ok:false,message:'Apartado no autorizado.'};
     if(res.redirected||res.status===401||res.status===403){revoke();return {ok:false,message:'La sesión o los permisos cambiaron. Vuelve a iniciar sesión antes de continuar.'};}
     if(!res.ok||res.url!==url.href||!res.headers.get('content-type')?.includes('text/html'))return {ok:false,message:'No se pudo consultar el apartado. La vista actual se conserva.'};
     const html=await res.text();if(req.signal.aborted||epoch!==remoteEpoch)return {ok:false,message:'Solicitud cancelada.'};
     const doc=new DOMParser().parseFromString(html,'text/html');
     if(doc.querySelector('meta[name="asuras-shell-account"]')?.content!==identity||!sameSession(doc)||signature(doc)!==menuSignature){revoke();return {ok:false,message:'Cambió la identidad o el menú de permisos. Recarga Asuras antes de continuar.'};}
     const main=safeMain(doc,id);if(!main||!allowed()||!ws.canSwitch(ownerKey))return {ok:false,message:'El apartado no es compatible en este momento.'};
     // A user may have navigated to the origin while this GET was pending.
     const remote=imported(main,url);window.AuroraNotifications?.strip(remote);
     const result=ws.sectionState(ownerKey,kind)?ws.openOrigin(ownerKey,kind,null,fromRecovery):ws.openOrigin(ownerKey,kind,remote,fromRecovery);
     if(result.ok)remoteCount++;return result;
   }catch(e){return {ok:false,message:req.signal.aborted?'Solicitud cancelada.':'No pude cargar la ventana. Revisa la conexión.'};}
   finally{finish?.();if(remoteRequest===req)remoteRequest=null;}
 }
 function saveScroll(){
   if(history.state?.agCore!==marker||location.href!==activeUrl)return;
   try{history.replaceState({...history.state,scrollX:window.scrollX,scrollY:window.scrollY},'',activeUrl);lastScrollSave=Date.now();}catch(e){/* Safari may rate-limit history writes; navigation remains available. */}
 }
 function stop(){sequence++;if(controller){controller.abort();controller=null;counters.aborted++;}busy(false);}
 function full(url,pop,reason='legacy-route'){lastReason=reason;counters.fallback++;stop();if(pop)location.replace(url.href);else location.assign(url.href);}
 function focusView(view){
   const heading=view.querySelector('h1,h2')||view;
   if(!heading.hasAttribute('tabindex'))heading.setAttribute('tabindex','-1');
   // Do not steal focus from an open assistant; announce the change instead.
   if(document.getElementById('azoe-panel')?.hidden!==false)heading.focus({preventScroll:true});
 }
 async function navigate(url,{pop=false,restore=null,force=false,outcome=null}={}){
   const done=(ok,status,reason)=>{if(outcome)Object.assign(outcome,{status,reason});return ok;};
   cancelRecovery();
   if(window.AuroraDrafts?.dirty?.()||window.AuroraOperationalLayout?.dirty?.()){
     if(!await window.AuroraConfirm.ask('Cambios sin guardar','Hay cambios sin guardar. ¿Deseas salir?')){if(pop)restoreHistory(restore);return done(false,'cancelled','dirty-form');}
     // Full navigation retains native beforeunload as a last resort; partial views are not committed while dirty.
     window.AuroraConfirm.leaveTo(url.href,pop);return done(false,'delegated','dirty-form-full-load');
   }
   if(remoteRevoked){full(url,pop,'session-changed');return done(false,'delegated','session-changed');}
   const id=identify(url);if(!id){full(url,pop);return done(false,'delegated','legacy-route');}
   if(!allowed()||!canSwitch(url)){if(pop)restoreHistory(restore);blocked('Cierra el diálogo o las ventanas del otro periodo antes de continuar. Los borradores se conservan.');return done(false,'blocked','workspace-or-dialog');}
   if(!force&&!pop&&url.href===activeUrl){stop();return done(true,'completed','already-current');}
   if(!pop)saveScroll();
   stop();const seq=sequence;const request=new AbortController();let committing=false;controller=request;const finish=window.AuroraPerformance?.start('navigation');busy(true);report('Cargando apartado…');
   try{
     const response=await fetch(url.href,{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'follow',signal:request.signal,headers:{Accept:'text/html'}});
     if(seq!==sequence)return done(false,'cancelled','superseded');
     if(expiredResponse(response))return done(false,'session-expired','login-required');
     if(response.redirected||response.status===401||response.status===403){revoke();full(url,pop,'authorization-or-redirect');return done(false,'delegated','authorization-or-redirect');}
     if(response.url!==url.href||!response.ok||!response.headers.get('content-type')?.includes('text/html')){if(ws?.hasWork?.()){if(pop)restoreHistory(restore);blocked('No se pudo abrir el apartado; tus ventanas se conservan.','invalid-response');return done(false,'blocked','invalid-response');}full(url,pop,'invalid-response');return done(false,'delegated','invalid-response');}
     const html=await response.text();if(seq!==sequence)return done(false,'cancelled','superseded');
     const doc=new DOMParser().parseFromString(html,'text/html');
     const next=safeMain(doc,id);
     if(doc.querySelector('meta[name="asuras-shell-account"]')?.content!==identity||!sameSession(doc)){revoke();full(url,pop,'account-changed');return done(false,'delegated','account-changed');}
     if(signature(doc)!==menuSignature){revoke();full(url,pop,'menu-permissions-changed');return done(false,'delegated','menu-permissions-changed');}
     if(!next||!allowed()||!canSwitch(url)||persistent&&!ws.canRebind(next,key(url))){if(ws?.hasWork?.()){if(pop)restoreHistory(restore);blocked('El apartado no es compatible con las ventanas actuales. Cierra las ventanas o conserva tus borradores en su origen.','incompatible-view');return done(false,'blocked','incompatible-view');}full(url,pop,'incompatible-view');return done(false,'delegated','incompatible-view');}
     const fresh=imported(next,url);
     const incomingPeriod=doc.getElementById('azoe-root')?.dataset.periodo;
     committing=true;
     if(!pop&&url.href!==activeUrl){history.pushState({agCore:marker,agIndex:historyIndex+1,scrollX:0,scrollY:0},'',url.href);historyIndex++;}else if(pop&&Number.isInteger(restore?.agIndex))historyIndex=restore.agIndex;
     activeUrl=url.href;
     dispose(current);ws?.suspend?.(current);current.replaceWith(fresh);current=fresh;ws?.mountView?.(fresh,key(url));window.AuroraDrafts?.mount?.();
     if(incomingPeriod==null)delete root.dataset.periodo;else root.dataset.periodo=incomingPeriod;
     document.title=doc.title;syncMenu(doc);mount(fresh);renderOffer();counters.partial++;lastReason='';
     window.scrollTo(restore?.scrollX||0,restore?.scrollY||0);focusView(fresh);
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches)fresh.animate?.([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});
     report('Apartado cargado.');return done(true,'completed','view-mounted');
   }catch(err){
     if(seq!==sequence||request.signal.aborted)return done(false,'cancelled','superseded');
     counters.failed++;lastReason=committing?'mount-failed':'request-failed';
     if(!committing&&pop&&ws?.hasWork?.()){restoreHistory(restore);blocked('No se pudo cargar el apartado. Las ventanas se conservan.','request-failed');return done(false,'blocked','request-failed');}
     // On history traversal the URL is already changed, so restore consistency via normal load.
     if(committing||pop||location.href!==activeUrl){full(url,committing||pop,lastReason);return done(false,'delegated',lastReason);}
     report('No se pudo cargar el apartado. Intenta nuevamente.');
     const alert=document.createElement('div');alert.className='alert alert-warning ag-core-error';alert.setAttribute('role','alert');alert.textContent='No se pudo cargar el apartado. La página actual se conserva. ';
     const link=document.createElement('a');link.href=url.href;link.dataset.agFullNavigation='';link.textContent='Abrir con recarga normal';alert.append(link);current.querySelector('.ag-core-error')?.remove();current.prepend(alert);
     return done(false,'error','request-failed');
   }finally{finish?.();if(seq===sequence){controller=null;busy(false);}}
 }

 // Typed requests for future consumers. Full-page and overlay destinations remain
 // delegated to their existing guarded UI entry points; no synthetic clicks here.
 async function navigateDestination(id,parameters={}){
   const result=(status,reason)=>Object.freeze({destinationId:typeof id==='string'?id:null,status,reason});
   if(!registry)return result('unavailable','registry-missing');
   if(remoteRevoked)return result('session-expired','session-changed');
   const target=registry.resolve(id,parameters,base);
   if(!target)return result('invalid','invalid-destination');
   if(target.strategy!=='partial')return result('requires-dispatch',target.strategy);
   const url=new URL(target.path,origin);
   if(url.origin!==origin||identify(url)!==target.view)return result('invalid','invalid-route');
   if(!allowed()||!canSwitch(url))return result('blocked','workspace-or-dialog');
   const outcome={status:'error',reason:'unexpected-result'};
   try{await navigate(url,{outcome});return result(outcome.status,outcome.reason);}
   catch(e){return result('error','navigation-exception');}
 }
 try{historyIndex=Number.isInteger(history.state?.agIndex)?history.state.agIndex:0;history.replaceState({...history.state,agCore:marker,agIndex:historyIndex,scrollX:window.scrollX,scrollY:window.scrollY},'',location.href);history.scrollRestoration='manual';}catch(e){bar.remove();status.remove();window.AuroraCore=Object.freeze(api);return;}
 document.addEventListener('click',e=>{
   if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   const a=e.target.closest('a[href]');if(!a)return;
   if(a.hasAttribute('download')||a.hasAttribute('data-bs-toggle')||a.target&&a.target!=='_self')return;
   const url=new URL(a.href,location.href);
   if(a.dataset.agFullNavigation!==undefined||!identify(url)||!persistent&&!allowed()){if(url.origin===origin&&url.href!==location.href)stop();return;}
   e.preventDefault();window.AuroraSidebar?.close();
   const toggle=document.querySelector('.asuras-glass-nav .navbar-toggler[aria-expanded="true"]'),collapse=document.getElementById('navbarSupportedContent');
   if(toggle&&collapse)window.bootstrap?.Collapse?.getOrCreateInstance(collapse,{toggle:false})?.hide();
   document.querySelectorAll('.asuras-glass-nav [data-bs-toggle="dropdown"].show').forEach(el=>window.bootstrap?.Dropdown?.getInstance(el)?.hide());
   navigate(url,{force:a.dataset.agRefreshOrigin!==undefined});
 });
 document.addEventListener('submit',e=>{const f=e.target;if(e.defaultPrevented||f.method?.toLowerCase()!=='get'||!f.closest?.('main[data-ag-view="marcaciones"]')||!f.action)return;const u=new URL(f.action,location.href);if(!u.pathname.endsWith('/marcaciones'))return;u.search=new URLSearchParams(new FormData(f)).toString();if(!identify(u))return;e.preventDefault();navigate(u,{force:true});});
 window.addEventListener('scroll',()=>{if(!scheduled)scheduled=setTimeout(()=>{scheduled=0;saveScroll();},Math.max(0,750-(Date.now()-lastScrollSave)));},{passive:true});
 window.addEventListener('popstate',e=>{if(rollbackHref===location.href){rollbackHref=null;return;}rollbackHref=null;const url=new URL(location.href);if(e.state?.agCore!==marker||!identify(url)){full(url,true);return;}navigate(url,{pop:true,restore:e.state});});
 async function refreshRemoteOrigin(path,epoch=syncEpoch){
   if(remoteRevoked||!ws?.refreshOrigin||!ws.hasOrigin?.(path))return false;
   let url;try{url=new URL(path,origin);}catch(e){return false;}
   const id=identify(url);if(key(url)!==path||!['restauracion-detalle','marcaciones'].includes(id))return false;
   if(!allowed())return false;
   const req=new AbortController();syncRequest?.abort();syncRequest=req;const remoteAtStart=remoteEpoch,finish=window.AuroraPerformance?.start('live-sync');
   const live=()=>!req.signal.aborted&&epoch===syncEpoch&&remoteAtStart===remoteEpoch&&!remoteRevoked;
   try{
     const res=await fetch(url.href,{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'follow',signal:req.signal,headers:{Accept:'text/html'}});
     if(!live())return false;
     if(expiredResponse(res))return false;
     if(res.redirected||res.status===401||res.status===403){revoke();return false;}
     if(!res.ok||res.url!==url.href||!res.headers.get('content-type')?.includes('text/html'))return false;
     const html=await res.text();if(!live())return false;
     const doc=new DOMParser().parseFromString(html,'text/html');
     if(doc.querySelector('meta[name="asuras-shell-account"]')?.content!==identity||!sameSession(doc)||signature(doc)!==menuSignature){revoke();return false;}
     const main=safeMain(doc,id);if(!main||!allowed()||!ws.hasOrigin(path))return false;
     const remote=imported(main,url);window.AuroraNotifications?.strip(remote);
     const result=ws.refreshOrigin(path,remote);
     return result.updated>0&&result.deferred===0;
   }catch(e){return false;}finally{finish?.();if(syncRequest===req)syncRequest=null;}
 }
 async function liveSync(change){
   if(remoteRevoked)return;
   const origins=ws?.syncOrigins?.(change)||[];
   for(const path of origins)syncQueue.add(path);
   const epoch=++syncEpoch;syncRequest?.abort();
   let updated=0,failed=0;
   const active=key(new URL(activeUrl)),viewId=current.dataset.agView;
   // Preserve filters, selections and in-progress native forms on the active page.
   const selected=()=>!!current.querySelector('.check-restauracion:checked, #checkAll:checked');
   if(!syncQueue.has(active)&&allowed()&&!loading&&!selected()&&!window.AuroraConfirm?.hasDirty?.()&&
      (!change||change.modulo==='marcaciones'&&['marcaciones','dashboard','inicio'].includes(viewId)||change.modulo==='restauraciones'&&(['restauraciones','dashboard','inicio'].includes(viewId)||ws?.affectedOrigin?.(active,change)))){
     if(!(viewId==='marcaciones'||viewId==='restauracion-detalle')||!ws?.hasOrigin?.(active)){
       // Existing active-view refresh path; it remains independent of remote windows.
       void navigate(new URL(activeUrl),{force:true,restore:{scrollX:window.scrollX,scrollY:window.scrollY}});
     }else syncQueue.add(active);
   }
   for(const path of [...syncQueue]){
     if(epoch!==syncEpoch||remoteRevoked)return;
     const ok=await refreshRemoteOrigin(path,epoch);
     if(epoch!==syncEpoch||remoteRevoked)return;
     syncQueue.delete(path);if(ok)updated++;else failed++;
   }
   if(updated||failed)report(updated+' origen(es) actualizados.'+(failed?' Algunos datos siguen pendientes; abre su origen para actualizar.':''));
 }
 document.addEventListener('aurora:data-changed',e=>{if(e.detail?.source==='azoe'||e.detail?.source==='business')void liveSync(e.detail.change||null);});
 async function recover(saved=continuity?.readWindows()||[]){
   if(!continuity||!loginScope||!ws?.enabled||!ws.recoverGeometry||!ws.snapshot||!saved.length)return {restored:0,total:saved.length};
   const limits=ws.limits(),plan=continuity.recoveryPlan(saved,limits.openMax,limits.dockMax);
   recovering=true;recoveryCancelled=false;let restored=0;
   try{
     for(const x of plan){
       if(recoveryCancelled||remoteRevoked)break;
       let url;try{url=new URL(x.origin,origin);}catch(e){continue;}
       if(url.origin!==origin||key(url)!==x.origin||!['marcaciones','restauracion-detalle'].includes(identify(url)))continue;
       const result=await openRemote(x.origin,x.kind,true);
       if(recoveryCancelled||remoteRevoked)break;
       if(result.ok&&ws.recoverGeometry(result.id,x))restored++;
     }
     if(!newSessionRecovery&&!recoveryCancelled&&!remoteRevoked)report(restored+' de '+saved.length+' ventanas recuperadas.'+(restored<saved.length?' Las demás no estaban disponibles o superaban los límites.':''));
    }finally{recovering=false;if(!remoteRevoked)continuity.saveWindows(ws.snapshot());}
   return {restored,total:saved.length,cancelled:recoveryCancelled||remoteRevoked};
 }
 function recoveryOffer(){return ws?.enabled&&!remoteRevoked&&!recovering?continuity?.offer()||null:null;}
 function recoveryResult(type,message){
   if(window.AuroraNotifications?.show)window.AuroraNotifications.show(type,message);
   else report(message);
   document.dispatchEvent(new CustomEvent('aurora:recovery-resolved'));
 }
 async function decideRecovery(restore){
   const offer=recoveryOffer();if(!offer)return {ok:false,message:'No hay un espacio pendiente.'};
   if(restore&&(!allowed()||loading))return {ok:false,message:'Cierra el diálogo o termina la operación actual antes de recuperar.'};
   if(!restore){continuity.discard();renderOffer();recoveryResult('info','Comenzaremos con un espacio limpio.');return {ok:true,restored:0,total:offer.total,discarded:true,message:'Comenzaremos con un espacio limpio.'};}
   const saved=continuity.take();renderOffer();newSessionRecovery=true;
   try{
     const result=await recover(saved);
     if(remoteRevoked)return {ok:false,message:'La sesión cambió durante la recuperación.'};
     const message=result.restored+' de '+result.total+' ventanas recuperadas.'+(result.restored<result.total?' Las demás no estaban disponibles, se cancelaron o superaban los límites.':'');
     recoveryResult(result.restored===result.total&&!result.cancelled?'success':'warning',message);
     return {ok:true,...result,message};
   }finally{newSessionRecovery=false;}
 }
 function renderOffer(){
   offerNode?.remove();offerNode=null;
   const offer=recoveryOffer();if(!offer)return;
   const section=document.createElement('section');section.className='ag-recovery-offer';section.setAttribute('aria-label','Recuperación de espacio de trabajo');
   const h=document.createElement('h2');h.textContent='Tu espacio anterior';section.append(h);
   const p=document.createElement('p');p.textContent='Se solicitó volver a iniciar sesión. Puedes recuperar '+offer.open+' ventana(s) abierta(s) y '+offer.minimized+' minimizada(s). Se consultarán nuevamente sus datos.';section.append(p);
   const actions=document.createElement('div');actions.className='ag-recovery-actions';
   for(const [restore,label] of [[true,'Recuperar espacio de trabajo'],[false,'Comenzar de nuevo']]){
     const b=document.createElement('button');b.type='button';b.className=restore?'btn btn-primary':'btn btn-outline-secondary';b.textContent=label;
     b.addEventListener('click',async()=>{const r=await decideRecovery(restore);if(!r.ok){p.textContent=r.message;}});
     actions.append(b);
   }
   section.append(actions);offerNode=section;current.prepend(section);
 }
 if(continuity&&loginScope){
   document.addEventListener('aurora:layout-session-revoked',()=>revoke());
   document.addEventListener('aurora:workspace-change',()=>{if(!recovering&&!remoteRevoked&&!logoutPending&&ws?.enabled&&ws.snapshot)continuity.saveWindows(ws.snapshot());});
   const interrupt=e=>{if(e.target.closest?.('.ag-workspace-layer,.ag-workspace-dock,[data-ag-window],.ag-window-launch'))cancelRecovery();};
   document.addEventListener('pointerdown',interrupt,{capture:true});
   document.addEventListener('keydown',interrupt,{capture:true});
   document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(a){try{const u=new URL(a.href,origin);if(u.origin===origin&&u.pathname===base+'/logout')logoutPending=true;}catch(err){}}},{capture:true});
   document.addEventListener('submit',e=>{try{const u=new URL(e.target.action,origin);if(u.origin===origin&&u.pathname===base+'/logout')logoutPending=true;}catch(err){}},{capture:true});
 }
 window.addEventListener('pagehide',()=>{syncEpoch++;syncRequest?.abort();syncQueue.clear();if(logoutPending)continuity?.clear();else if(!recovering&&!remoteRevoked&&!continuity?.isHistoryReload?.()&&ws?.enabled&&ws.snapshot)continuity?.saveWindows(ws.snapshot());remoteEpoch++;remoteRequest?.abort();clearTimeout(scheduled);scheduled=0;stop();});
 window.AuroraCore=Object.freeze({...api,enabled:true,navigateDestination,openRemote,liveSync,expireSession,recoveryOffer,decideRecovery,canPartial:url=>!!identify(url),refresh:()=>navigate(new URL(activeUrl),{force:true}),diagnostics:()=>({...counters,loading,view:current.dataset.agView,lastReason,remoteOpened:remoteCount,recovering})});
 if(continuity&&loginScope){if(ws?.enabled){if(recoveryOffer())renderOffer();else void recover();}else{continuity.discard?.();continuity.saveWindows([]);}}
})();
