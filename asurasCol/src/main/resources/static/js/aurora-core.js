/* Aurora Core 4.1: opt-in, same-origin GET navigation. Never execute fetched scripts.
 * Only explicitly migrated views can enter/leave the persistent shell.
 * Everything else retains the original browser navigation and security checks.
 */
(()=>{
 'use strict';
 const routes=Object.freeze({'/principal':'inicio','/dashboard':'dashboard','/reportes/principal':'reportes','/reportes/general':'reportes-general','/nosotros':'nosotros'});
 function route(url,base,origin){
   if(url.origin!==origin||url.hash||url.search||url.username||url.password)return null;
   if(base&& !url.pathname.startsWith(base+'/'))return null;
   const p=url.pathname.slice(base.length);return Object.prototype.hasOwnProperty.call(routes,p)?routes[p]:null;
 }
 const api={route,routes,enabled:false};
 if(typeof document==='undefined'){window.AuroraCore=Object.freeze(api);return;}
 const root=document.getElementById('azoe-root'),account=()=>document.querySelector('meta[name="asuras-shell-account"]')?.content||'';
 const initial=document.querySelector('#page-content-wrapper > main[data-ag-view]');
 if(!root||!account()||!initial||!window.fetch||!window.DOMParser||!window.history?.pushState){window.AuroraCore=Object.freeze(api);return;}
 const base=(root.dataset.base||'/').replace(/\/$/,'');
 const origin=location.origin,marker='asuras-core-4.1';
 const identify=u=>route(u,base,origin);
 if(identify(new URL(location.href))!==initial.dataset.agView){window.AuroraCore=Object.freeze(api);return;}
 let current=initial,activeUrl=location.href,sequence=0,controller=null,loading=false,scheduled=0,lastScrollSave=0;
 let counters={partial:0,fallback:0,failed:0,aborted:0};
 const status=document.createElement('div');status.className='ag-core-status visually-hidden';status.setAttribute('role','status');status.setAttribute('aria-live','polite');document.body.append(status);
 const bar=document.createElement('div');bar.className='ag-core-progress';bar.hidden=true;bar.setAttribute('aria-hidden','true');document.body.append(bar);
 const report=(s)=>{status.textContent=s;};
 const busy=v=>{loading=v;bar.hidden=!v;current?.setAttribute('aria-busy',String(v));};
 const allowed=()=>!document.querySelector('.modal.show,dialog[open]:not(#ag-sidebar-dialog)')&&!window.AuroraWorkspace?.state()?.some(x=>x.state!=='static')&&!window.AuroraConfirm?.hasDirty?.();
 const signature=doc=>Array.from(doc.querySelectorAll('.asuras-glass-nav a[href],#sidebar-wrapper a[href]')).map(a=>a.getAttribute('href')).join('\n');
 const identity=account(),menuSignature=signature(document);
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
   window.AuroraDashboard?.dispose(view);
   for(const [selector,manager] of [['[data-ag-scroll-edge]',window.AuroraScrollEdges],['[data-ag-liquid-tabs]',window.AuroraOptics],['[data-ag-lens]',window.AuroraLenses]])view.querySelectorAll(selector).forEach(el=>manager?.destroy(el));
   view.querySelectorAll('[data-bs-toggle="tab"],[data-bs-toggle="collapse"],[data-bs-toggle="dropdown"],[data-bs-toggle="tooltip"]').forEach(el=>{for(const type of ['Tab','Collapse','Dropdown','Tooltip'])window.bootstrap?.[type]?.getInstance(el)?.dispose();});
   view.querySelectorAll('.collapse').forEach(el=>window.bootstrap?.Collapse?.getInstance(el)?.dispose());
   document.dispatchEvent(new CustomEvent('aurora:view-unmount',{detail:{view}}));
 }
 function mount(view){
   window.AuroraScrollEdges?.scan(view);window.AuroraOptics?.scan(view);window.AuroraLenses?.scan(view);window.AuroraDashboard?.mount(view);
   document.dispatchEvent(new CustomEvent('aurora:view-mount',{detail:{view}}));
 }
 function safeMain(doc,id){
   const items=doc.querySelectorAll('#page-content-wrapper > main[data-ag-view]');
   if(items.length!==1||items[0].dataset.agView!==id)return null;
   const view=items[0];
   if(view.querySelector('script,iframe,object,embed,base,link,style,meta,form,[data-ag-window],template,svg use'))return null;
   for(const el of [view,...view.querySelectorAll('*')]){
     for(const a of el.attributes){if(/^on/i.test(a.name)||a.name.toLowerCase()==='srcdoc'||/^(?:href|src|action|formaction|xlink:href)$/i.test(a.name)&&/^\s*(?:javascript|data|vbscript):/i.test(a.value))return null;}
   }
   return view;
 }
 function saveScroll(){
   if(history.state?.agCore!==marker||location.href!==activeUrl)return;
   try{history.replaceState({...history.state,scrollX:window.scrollX,scrollY:window.scrollY},'',activeUrl);lastScrollSave=Date.now();}catch(e){/* Safari may rate-limit history writes; navigation remains available. */}
 }
 function stop(){sequence++;if(controller){controller.abort();controller=null;counters.aborted++;}busy(false);}
 function full(url,pop){counters.fallback++;stop();if(pop)location.replace(url.href);else location.assign(url.href);}
 function focusView(view){
   const heading=view.querySelector('h1,h2')||view;
   if(!heading.hasAttribute('tabindex'))heading.setAttribute('tabindex','-1');
   // Do not steal focus from an open assistant; announce the change instead.
   if(document.getElementById('azoe-panel')?.hidden!==false)heading.focus({preventScroll:true});
 }
 async function navigate(url,{pop=false,restore=null}={}){
   const id=identify(url);if(!id||!allowed()){full(url,pop);return false;}
   if(!pop&&url.href===activeUrl){stop();return true;}
   if(!pop)saveScroll();
   stop();const seq=sequence;const request=new AbortController();let committing=false;controller=request;busy(true);report('Cargando apartado…');
   try{
     const response=await fetch(url.href,{method:'GET',credentials:'same-origin',cache:'no-store',redirect:'follow',signal:request.signal,headers:{Accept:'text/html'}});
     if(seq!==sequence)return false;
     if(response.redirected||response.url!==url.href||!response.ok||!response.headers.get('content-type')?.includes('text/html')){full(url,pop);return false;}
     const html=await response.text();if(seq!==sequence)return false;
     const doc=new DOMParser().parseFromString(html,'text/html');
     const next=safeMain(doc,id);
     if(!next||doc.querySelector('meta[name="asuras-shell-account"]')?.content!==identity||signature(doc)!==menuSignature||!allowed()){full(url,pop);return false;}
     const fresh=document.importNode(next,true);
     // Resolve relative resources against the destination before inserting into the live DOM.
     for(const el of fresh.querySelectorAll('[href],[src]'))for(const attr of ['href','src']){
       const v=el.getAttribute(attr);if(v&&!v.startsWith('#'))el.setAttribute(attr,new URL(v,url.href).href);
     }
     const incomingPeriod=doc.getElementById('azoe-root')?.dataset.periodo;
     committing=true;
     if(!pop)history.pushState({agCore:marker,scrollX:0,scrollY:0},'',url.href);
     activeUrl=url.href;
     dispose(current);current.replaceWith(fresh);current=fresh;
     if(incomingPeriod==null)delete root.dataset.periodo;else root.dataset.periodo=incomingPeriod;
     document.title=doc.title;syncMenu(doc);mount(fresh);counters.partial++;
     window.scrollTo(restore?.scrollX||0,restore?.scrollY||0);focusView(fresh);
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches)fresh.animate?.([{opacity:.4,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:180,easing:'ease-out'});
     report('Apartado cargado.');return true;
   }catch(err){
     if(seq!==sequence||request.signal.aborted)return false;
     counters.failed++;
     // On history traversal the URL is already changed, so restore consistency via normal load.
     if(committing||pop||location.href!==activeUrl){full(url,committing||pop);return false;}
     report('No se pudo cargar el apartado. Intenta nuevamente.');
     const alert=document.createElement('div');alert.className='alert alert-warning ag-core-error';alert.setAttribute('role','alert');alert.textContent='No se pudo cargar el apartado. La página actual se conserva. ';
     const link=document.createElement('a');link.href=url.href;link.dataset.agFullNavigation='';link.textContent='Abrir con recarga normal';alert.append(link);current.querySelector('.ag-core-error')?.remove();current.prepend(alert);
     return false;
   }finally{if(seq===sequence){controller=null;busy(false);}}
 }
 try{history.replaceState({...history.state,agCore:marker,scrollX:window.scrollX,scrollY:window.scrollY},'',location.href);history.scrollRestoration='manual';}catch(e){bar.remove();status.remove();window.AuroraCore=Object.freeze(api);return;}
 document.addEventListener('click',e=>{
   if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   const a=e.target.closest('a[href]');if(!a)return;
   if(a.hasAttribute('download')||a.hasAttribute('data-bs-toggle')||a.target&&a.target!=='_self')return;
   const url=new URL(a.href,location.href);
   if(a.dataset.agFullNavigation!==undefined||!identify(url)||!allowed()){if(url.origin===origin&&url.href!==location.href)stop();return;}
   e.preventDefault();window.AuroraSidebar?.close();
   const toggle=document.querySelector('.asuras-glass-nav .navbar-toggler[aria-expanded="true"]'),collapse=document.getElementById('navbarSupportedContent');
   if(toggle&&collapse)window.bootstrap?.Collapse?.getOrCreateInstance(collapse,{toggle:false})?.hide();
   document.querySelectorAll('.asuras-glass-nav [data-bs-toggle="dropdown"].show').forEach(el=>window.bootstrap?.Dropdown?.getInstance(el)?.hide());
   navigate(url);
 });
 window.addEventListener('scroll',()=>{if(!scheduled)scheduled=setTimeout(()=>{scheduled=0;saveScroll();},Math.max(0,750-(Date.now()-lastScrollSave)));},{passive:true});
 window.addEventListener('popstate',e=>{const url=new URL(location.href);if(e.state?.agCore!==marker||!identify(url)||!allowed()){full(url,true);return;}navigate(url,{pop:true,restore:e.state});});
 window.addEventListener('pagehide',()=>{clearTimeout(scheduled);scheduled=0;stop();});
 window.AuroraCore=Object.freeze({...api,enabled:true,diagnostics:()=>({...counters,loading,view:current.dataset.agView})});
})();