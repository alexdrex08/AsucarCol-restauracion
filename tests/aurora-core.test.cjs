/* Real Node runner: node tests/aurora-core.test.cjs
   Mocked DOM/network/history, not a browser integration test. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {URL}=require('node:url');
const rootPath=path.join(__dirname,'../asurasCol/src/main/resources');
const read=p=>fs.readFileSync(path.join(rootPath,p),'utf8');
const registry=read('static/js/aurora-navigation-registry.js'),core=read('static/js/aurora-core.js'),graph=read('static/js/dashboard/graficos.js');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const tick=async()=>{for(let i=0;i<24;i++)await Promise.resolve();};
function node(tag='div'){
 const attrs=new Map();
 return {tagName:tag.toUpperCase(),dataset:{},attributes:[],children:[],style:{},hidden:false,
 setAttribute(k,v){attrs.set(k,String(v));},getAttribute:k=>attrs.get(k)??null,hasAttribute:k=>attrs.has(k),removeAttribute:k=>attrs.delete(k),
 append(...a){this.children.push(...a);},prepend(a){this.children.unshift(a);},replaceChildren(...a){this.children=a;},remove(){this.removed=true;},focus(){this.focused=true;},querySelector(){return null;},querySelectorAll(){return [];},classList:{toggle(){},contains(){return false;}},getContext(){return {};}};
}
function setup({persistent=false,role='ADMIN',useRegistry=true}={}){
 const origin='https://asuras.test',base='/shop',start=origin+base+'/principal';
 const loc={origin,href:start,pathname:base+'/principal',full:[]};
 function at(href){loc.href=href;loc.pathname=new URL(href).pathname;}
 loc.assign=href=>{loc.full.push(['assign',href]);};loc.replace=href=>{loc.full.push(['replace',href]);};
 let current=node('main');current.dataset.agView='inicio';let swaps=0,disposed=0,mounted=0,dirty=false,modal=false,windows=[];
 const azoe=node();azoe.dataset={base:base+'/',periodo:'anterior'};const panel=node();panel.hidden=false;
 const menu=node('a');menu.setAttribute('href',base+'/principal');menu.pathname=base+'/principal';menu.search=menu.hash='';
 const admin=node('a');admin.setAttribute('href',base+'/usuarios/nuevo');admin.pathname=base+'/usuarios/nuevo';admin.search=admin.hash='';
 const links=role==='ADMIN'?[menu,admin]:[menu];
 let invalidated=0;
 const events={},wevents={},requests=[],custom=[],shell=[azoe,panel,menu],docs={};
 const body=node('body');
 function wire(n){n.replaceWith=f=>{current=f;wire(f);swaps++;};return n;}
 wire(current);
 const doc={body,title:'Inicio',getElementById:id=>id==='azoe-root'?azoe:id==='azoe-panel'?panel:null,
 querySelector:s=>s.startsWith('meta[')?{content:'42:'+role}:s.startsWith('#page-content-wrapper')?current:s.startsWith('.modal.show')?(modal?{}:null):null,
 querySelectorAll:s=>s==='.asuras-glass-nav a[href],#sidebar-wrapper a[href]'?links:s==='.asuras-glass-nav a[href]'?[menu]:s==='#sidebar-wrapper a[href]'?links.slice(1):[],
 createElement:node,importNode:n=>n,addEventListener:(k,f)=>events[k]=f,dispatchEvent:e=>custom.push(e.type)};
 const history={state:null,entries:[],replaceState(s,t,u){this.state=s;at(u);},pushState(s,t,u){this.state=s;at(u);this.entries.push(u);}};
 const fetch=(url,options)=>new Promise((resolve,reject)=>requests.push({url,options,resolve,reject}));
 class DOMParser{parseFromString(k){return docs[k];}}
 const win={fetch,DOMParser,history,location:loc,scrollX:0,scrollY:0,scrollTo(x,y){this.scrollX=x;this.scrollY=y;},addEventListener:(k,f)=>wevents[k]=f,
 AuroraWorkspace:{state:()=>windows,...(persistent?{mountView(){},suspend(){},canSwitch:()=>true,canRebind:()=>true,hasWork:()=>dirty||windows.length>0,enabled:true,originFor:k=>k,sectionState:()=>null,openOrigin(k,kind,root){windows.push({id:k+':'+kind,state:'open'});return {ok:true,id:k+':'+kind,title:kind};},invalidate(){invalidated++;windows=[];}}:{})},AuroraConfirm:{hasDirty:()=>dirty},AuroraDashboard:{mount(){mounted++;},dispose(){disposed++;}},AuroraSidebar:{close(){}}};
 vm.runInNewContext(read('static/js/aurora-lifecycle.js'),{window:win});
 if(useRegistry)vm.runInNewContext(registry,{window:win});
 vm.runInNewContext(core,{window:win,document:doc,location:loc,history,fetch,DOMParser,URL,URLSearchParams,AbortController,CustomEvent:class{constructor(type,opts){this.type=type;this.detail=opts.detail;}},matchMedia:()=>({matches:true}),setTimeout,clearTimeout,Date});
 function click(path,extra={}){
   const a=node('a');a.href=origin+base+path;a.target='';a.closest=()=>a;
   const e={button:0,target:a,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},...extra};events.click(e);return e;
 }
 function result(req,id,{identity='42:'+role,unsafe=false,changedMenu=false,redirect=false,code=200}={}){
   const n=node('main');n.dataset.agView=id;n.querySelector=s=>unsafe?{}:null;
   const key='doc'+requests.indexOf(req),other=node('a');other.setAttribute('href',changedMenu?'/changed':base+'/principal');
   const freshLinks=role==='ADMIN'?[other,admin]:[other];
   docs[key]={title:id,getElementById:id=>id==='azoe-root'?{dataset:{periodo:'nuevo'}}:null,querySelector:s=>s.startsWith('meta[')?{content:identity}:null,
   querySelectorAll:s=>s.startsWith('#page-content-wrapper')?[n]:s==='.asuras-glass-nav a[href],#sidebar-wrapper a[href]'?freshLinks:s==='.asuras-glass-nav a[href]'?[other]:s==='#sidebar-wrapper a[href]'?freshLinks.slice(1):[]};
   req.resolve({ok:code===200,redirected:redirect,url:redirect?origin+base+'/login':req.url,headers:{get:()=> 'text/html'},text:async()=>key});
 }
 return {origin,base,loc,win,doc,history,requests,click,result,shell,custom,at,back(s,p){at(origin+base+p);history.state=s;wevents.popstate({state:s});},get current(){return current;},get invalidated(){return invalidated;},get swaps(){return swaps;},get disposed(){return disposed;},get mounted(){return mounted;},setDirty:v=>dirty=v,setModal:v=>modal=v,setWindows:v=>windows=v};
}
async function run(){
 const t=setup(),api=t.win.AuroraCore;
 check(api.enabled&&api.routeSource==='registry-v1','pilot enabled with registry');
 for(const [p,id] of Object.entries(api.routes))check(api.route(new URL(t.origin+t.base+p),t.base,t.origin)===id,p);
 for(const p of ['/logout','/dashboard?x=1','/dashboard#x','/shop-other/dashboard','/restauraciones/1/gestion','/constructor','/exportaciones/xlsx','/marcaciones?periodo=invalid','/marcaciones?x=1'])check(api.route(new URL(t.origin+t.base+p),t.base,t.origin)===null,'excluded '+p);
 check(api.route(new URL('https://other.test/shop/dashboard'),t.base,t.origin)===null,'external origin');
 check(t.click('/dashboard',{ctrlKey:true}).defaultPrevented===false&&t.requests.length===0,'modified link native');
 check(!t.click('/restauraciones/nueva').defaultPrevented,'legacy route native');
 check(api.route(new URL(t.origin+t.base+'/restauraciones/123'),t.base,t.origin)==='restauracion-detalle','record route');
 check(api.route(new URL(t.origin+t.base+'/marcaciones?periodo=2026-12&semana=2'),t.base,t.origin)==='marcaciones','period route');
 check(api.route(new URL(t.origin+t.base+'/exportaciones?modulo=clientes'),t.base,t.origin)==='exportaciones','export route');
 t.setDirty(true);check(!t.click('/dashboard').defaultPrevented,'dirty guard gets normal path');t.setDirty(false);
 t.setWindows([{state:'open'}]);check(!t.click('/dashboard').defaultPrevented,'no unsupported window migration');t.setWindows([]);
 t.setModal(true);check(!t.click('/dashboard').defaultPrevented,'modal blocks partial');t.setModal(false);
 const previous=t.current;
 const initialState=t.history.state;
 check(t.click('/dashboard').defaultPrevented&&t.requests.length===1,'intercepts pilot');
 check(t.requests[0].options.method==='GET'&&t.requests[0].options.cache==='no-store'&&t.requests[0].options.credentials==='same-origin','safe request');
 t.result(t.requests[0],'dashboard');await tick();
 check(t.current!==previous&&t.current.dataset.agView==='dashboard'&&t.swaps===1,'only outlet replaced');
 check(t.doc.getElementById('azoe-root')===t.shell[0]&&t.doc.getElementById('azoe-panel')===t.shell[1]&&!t.shell[1].hidden,'assistant same nodes and open');
 check(t.shell[0].dataset.periodo==='nuevo','route context updated');
 check(t.loc.pathname==='/shop/dashboard'&&t.history.entries.length===1,'URL pushed');
 check(t.disposed===1&&t.mounted===1&&t.custom.includes('aurora:view-unmount')&&t.custom.includes('aurora:view-mount'),'mount/unmount lifecycle');
 check(api.diagnostics().partial===1&&!api.diagnostics().loading,'diagnostics');
 const dashboardState=t.history.state;
 t.back(initialState,'/principal');t.result(t.requests.at(-1),'inicio');await tick();
 check(t.current.dataset.agView==='inicio'&&t.history.entries.length===1,'back does not push');
 t.back(dashboardState,'/dashboard');t.result(t.requests.at(-1),'dashboard');await tick();
 check(t.current.dataset.agView==='dashboard','forward restores');
 t.click('/reportes/principal');const stale=t.requests.at(-1);t.click('/nosotros');const latest=t.requests.at(-1);
 check(stale.options.signal.aborted,'abort previous request');t.result(latest,'nosotros');await tick();t.result(stale,'reportes');await tick();
 check(t.current.dataset.agView==='nosotros','stale response ignored');
 t.click('/dashboard');t.requests.at(-1).reject(Error('offline'));await tick();
 check(t.current.dataset.agView==='nosotros'&&api.diagnostics().failed===1&&!api.diagnostics().loading,'network failure preserves current');
 t.click('/dashboard');t.result(t.requests.at(-1),'dashboard',{identity:'44:ADMIN'});await tick();
 check(t.loc.full.at(-1)[0]==='assign'&&t.current.dataset.agView==='nosotros','account mismatch full reload');
 t.click('/dashboard');t.result(t.requests.at(-1),'dashboard',{unsafe:true});await tick();check(t.loc.full.length===2,'unsafe body fallback');
 t.click('/dashboard');t.result(t.requests.at(-1),'dashboard',{changedMenu:true});await tick();check(t.loc.full.length===3,'menu permission change fallback');
 t.click('/dashboard');t.result(t.requests.at(-1),'dashboard',{redirect:true});await tick();check(t.loc.full.length===4,'expired session or redirect fallback');
 t.click('/dashboard');t.result(t.requests.at(-1),'dashboard',{code:403});await tick();check(t.loc.full.length===5,'server permission rejection fallback');
 // The common shell preserves identity/menu across details and exports for both roles.
 for(const role of ['ADMIN','USER']){
   const p=setup({persistent:true,role}),a=p.win.AuroraCore;
   p.setWindows([{id:'registro',state:'open'},{id:'guias',state:'minimized'}]);p.setDirty(true);
   for(const [url,id] of [['/marcaciones','marcaciones'],['/restauraciones','restauraciones'],['/restauraciones/123','restauracion-detalle'],['/restauraciones','restauraciones'],['/restauraciones/456','restauracion-detalle'],['/exportaciones?modulo=restauraciones','exportaciones'],['/exportaciones?modulo=clientes','exportaciones']]){
     check(p.click(url).defaultPrevented,'partial '+role+' '+url);
     p.result(p.requests.at(-1),id);await tick();
     check(p.current.dataset.agView===id&&p.loc.full.length===0&&p.invalidated===0,'no fallback '+role+' '+url);
     check(p.win.AuroraWorkspace.state().length===2,'windows remain '+role+' '+url);
   }
   p.click('/dashboard');p.result(p.requests.at(-1),'dashboard',{changedMenu:true});await tick();
   check(p.invalidated===1&&a.diagnostics().lastReason==='menu-permissions-changed','actual menu mismatch still invalidates');
 }
 const p=setup({persistent:true});p.setWindows([{state:'open'}]);
 p.click('/restauraciones/123');p.result(p.requests.at(-1),'restauracion-detalle',{unsafe:true});await tick();
 check(p.loc.full.length===0&&p.win.AuroraWorkspace.state().length===1&&p.win.AuroraCore.diagnostics().lastReason==='incompatible-view','incompatible response preserves work');
 const rem=setup({persistent:true}),ra=rem.win.AuroraCore;
 let rr=ra.openRemote(rem.base+'/restauraciones/123','guias');rem.result(rem.requests.at(-1),'restauracion-detalle');check((await rr).ok,'remote GET valid');
 check(rem.current.dataset.agView==='inicio'&&rem.history.entries.length===0&&rem.swaps===0,'remote does not navigate');
 check(ra.diagnostics().remoteOpened===1,'remote diagnostics');
 check(!(await ra.openRemote('https://evil.test/restauraciones/123','guias')).ok,'remote rejects external');
 check(!(await ra.openRemote(rem.base+'/restauraciones/123','registro')).ok,'remote rejects unrelated section');
 rr=ra.openRemote(rem.base+'/marcaciones','registro');rem.result(rem.requests.at(-1),'marcaciones',{unsafe:true});check(!(await rr).ok&&rem.invalidated===0,'unsafe HTML rejected without clearing other windows');
 rr=ra.openRemote(rem.base+'/marcaciones','registro');rem.result(rem.requests.at(-1),'marcaciones',{identity:'99:ADMIN'});check(!(await rr).ok&&rem.invalidated===1,'identity mismatch clears retained data');
 check(!(await ra.openRemote(rem.base+'/marcaciones','registro')).ok,'revocation prevents further remote opens');

 // Typed navigation: no successful result until a view has actually mounted.
 const typed=setup({persistent:true}),ta=typed.win.AuroraCore;
 check((await ta.navigateDestination('inicio')).status==='completed'&&typed.requests.length===0&&typed.history.entries.length===0,'same destination');
 check((await ta.navigateDestination('home-workspace')).status==='requires-dispatch','Home not navigated');
 check((await ta.navigateDestination('nueva-restauracion')).status==='requires-dispatch','full route delegated to UI');
 check((await ta.navigateDestination('restauracion-detalle',{id:'1/2'})).status==='invalid'&&typed.requests.length===0,'invalid typed input');
 typed.setModal(true);check((await ta.navigateDestination('marcaciones')).status==='blocked'&&typed.requests.length===0,'modal guard');typed.setModal(false);
 typed.win.AuroraDrafts={dirty:()=>true};typed.win.AuroraConfirm.ask=async()=>false;
 check((await ta.navigateDestination('marcaciones')).status==='cancelled'&&typed.requests.length===0,'dirty cancelled');
 let leave=null;typed.win.AuroraConfirm.ask=async()=>true;typed.win.AuroraConfirm.leaveTo=(href,pop)=>{leave={href,pop}};
 check((await ta.navigateDestination('marcaciones')).status==='delegated'&&leave.href.endsWith('/shop/marcaciones')&&typed.requests.length===0,'dirty full delegation');
 typed.win.AuroraDrafts.dirty=()=>false;
 typed.setWindows([{state:'open'}]);
 let tr=ta.navigateDestination('marcaciones',{periodo:'2026-12',semana:2});const first=typed.requests.at(-1);
 check(first.url===typed.origin+typed.base+'/marcaciones?periodo=2026-12&semana=2','typed canonical URL');
 typed.result(first,'marcaciones');check((await tr).status==='completed'&&typed.current.dataset.agView==='marcaciones'&&typed.win.AuroraWorkspace.state().length===1,'mount before success and preserve window');
 tr=ta.navigateDestination('restauraciones');const staleTyped=typed.requests.at(-1);
 const nextTyped=ta.navigateDestination('clientes');const freshTyped=typed.requests.at(-1);
 check(staleTyped.options.signal.aborted,'typed superseded');
 typed.result(freshTyped,'clientes');check((await nextTyped).status==='completed','latest result');
 typed.result(staleTyped,'restauraciones');check((await tr).status==='cancelled'&&typed.current.dataset.agView==='clientes','stale not mounted');
 tr=ta.navigateDestination('reportes');typed.requests.at(-1).reject(Error('offline'));check((await tr).status==='error'&&typed.current.dataset.agView==='clientes','network not success');
 tr=ta.navigateDestination('reportes');typed.result(typed.requests.at(-1),'reportes',{unsafe:true});check((await tr).status==='blocked'&&typed.loc.full.length===0,'unsafe response preserves work');
 tr=ta.navigateDestination('reportes');typed.result(typed.requests.at(-1),'reportes',{identity:'99:ADMIN'});check((await tr).status==='delegated'&&typed.invalidated===1,'identity mismatch no success');
 check((await ta.navigateDestination('inicio')).status==='session-expired','typed revoked');
 const fallback=setup({useRegistry:false}),fa=fallback.win.AuroraCore;
 check(fa.routeSource==='legacy'&&fa.enabled,'missing registry compatibility');
 check((await fa.navigateDestination('inicio')).status==='unavailable','typed API needs registry');
 check(fallback.click('/dashboard').defaultPrevented,'legacy normal click');
 fallback.result(fallback.requests.at(-1),'dashboard');await tick();check(fallback.current.dataset.agView==='dashboard','legacy still works');
 // Dashboard mounts exactly once, releases Chart instances and aborts on disposal.
 const els=new Map(),events={},reqs=[],charts=[];
 const dash={dataset:{agView:'dashboard'},querySelector:s=>{if(!els.has(s))els.set(s,node());return els.get(s);},addEventListener:(k,f)=>events[k]=f,removeEventListener:k=>delete events[k]};
 const doc={querySelector:()=>dash,getElementById:()=>({dataset:{base:'/shop/'}}),createElement:node,createTextNode:s=>s};
 const win={};
 class Chart{constructor(){this.dead=false;charts.push(this);}destroy(){this.dead=true;}}
 const fetch=(url,o)=>new Promise(resolve=>reqs.push({url,o,resolve}));
 vm.runInNewContext(graph,{window:win,document:doc,fetch,Chart,AbortController,Date});
 win.AuroraDashboard.mount(dash);
 check(reqs.length===2&&reqs[0].url.startsWith('/shop/api/'),'single mount and context path');
 reqs[0].resolve({ok:true,json:async()=>[{estado:'Tienda',cantidad:2}]});
 reqs[1].resolve({ok:true,json:async()=>[{fecha:'2026-12-07',creadas:2,entregadas:1}]});await tick();
 check(charts.length===2,'charts created');
 events['shown.bs.tab']({target:{getAttribute:()=> '#content-tipos'}});
 check(reqs.length===4,'lazy tabs');
 win.AuroraDashboard.dispose(dash);check(charts.every(c=>c.dead)&&reqs.every(r=>r.o.signal.aborted)&&!events['shown.bs.tab'],'destroy charts, abort requests and remove listener');
 reqs[2].resolve({ok:true,json:async()=>[]});reqs[3].resolve({ok:true,json:async()=>[]});await tick();
 check(charts.length===2,'disposed callbacks cannot create charts');
 win.AuroraDashboard.mount(dash);check(reqs.length===6,'can mount again');
 win.AuroraDashboard.dispose(dash);
 console.log(checks+' comprobaciones de Aurora Core correctas (DOM, red e historial simulados).');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
