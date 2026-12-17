/* 6.1 P6: use real registry/search/Azoe modules with deterministic DOM and Shield doubles.
   No browser, real accounts, network, database, or production operations. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js',p),'utf8');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
const origin='https://asuras.test',base='/lab/team';
const defer=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
let document,dialog,scope='scope-fixture-a',account='account-fixture-a',business=false,otherModal=false,dirty=false,typed=[],native=[],calls=[],menu=[];
class El{
 constructor(tag){this.tag=tag;this.children=[];this.events={};this.dataset={};this.attrs={};this.hidden=false;this.disabled=false;this.isConnected=true;this.open=false;this.inert=false;this.value='';this.textContent='';const set=new Set();this.classList={add:(...a)=>a.forEach(x=>set.add(x)),remove:(...a)=>a.forEach(x=>set.delete(x)),contains:x=>set.has(x)};}
 append(...a){this.children.push(...a)}
 replaceChildren(...a){this.children=a}
 setAttribute(k,v){this.attrs[k]=v}
 hasAttribute(k){return Object.hasOwn(this.attrs,k)}
 addEventListener(k,f){(this.events[k]??=[]).push(f)}
 fire(k,props={}){const e={target:this,button:0,preventDefault(){this.defaultPrevented=true;},...props};e.done=Promise.all((this.events[k]||[]).map(f=>f(e)));return e}
 focus(){document.activeElement=this}
 blur(){if(document.activeElement===this)document.activeElement=null}
 showModal(){this.open=true}
 close(){this.open=false;this.fire('close')}
 querySelectorAll(){return this.children}
 click(){return this.fire('click')}
}
const body=new El('body'),launch=new El('button'),win=new El('window');launch.dataset.base=base;launch.id='ag-search-launch';
const home=new El('button');home.id='ag-home-launch';const homeDialog=new El('dialog');homeDialog.id='ag-home-control';home.addEventListener('click',()=>{native.push('home-workspace');homeDialog.open=true;});
document=new El('document');document.body=body;document.activeElement=launch;document.readyState='complete';
document.createElement=t=>new El(t);
const walk=(n,p)=>p(n)?n:n.children.map(c=>walk(c,p)).find(Boolean);
document.getElementById=id=>id===launch.id?launch:id===home.id?home:id===homeDialog.id?homeDialog:walk(body,e=>e.id===id)||null;
document.querySelectorAll=s=>s.includes('[data-ag-destination]')?menu.filter(a=>a.dataset.agDestination):menu;
document.querySelector=s=>s.includes('asuras-continuity-scope')?{content:scope}:s.includes('asuras-shell-account')?{content:account}:s.includes('dialog[open]')&&(otherModal||dialog?.open||homeDialog.open)?{}:null;
const link=(id,p,extra={})=>{const a=new El('a');Object.assign(a,{origin,pathname:base+p,href:origin+base+p,search:'',hash:'',username:'',password:'',target:'',...extra});a.dataset.agDestination=id;a.addEventListener('click',()=>native.push(id));return a};
const clients=link('clientes','/clientes'),restorations=link('restauraciones','/restauraciones'),admin=link('usuarios','/usuarios'),profile=link('config-perfil','/configuracion/perfil');
menu=[link('inicio','/principal'),clients,restorations,profile,link('aurora','/configuracion/cristal-sense'),link('usuarios','/usuarios',{origin:'https://evil.test'}),link('nuevo-usuario','/usuarios/nuevo',{target:'_blank'}),link('config-general','/configuracion/sistema',{search:'?x=1'})];
win.location={origin,pathname:base+'/principal'};
win.matchMedia=()=>({matches:true}); // reduced-motion lifecycle removes timing variance
win.AuroraBusiness={busy:()=>business};
win.AuroraDrafts={dirty:()=>dirty};
win.AuroraShield={request(url,options){const job=defer();calls.push({url,options,...job});return job.promise}};
new Function('window',read('aurora-navigation-registry.js'))(win);
new Function('window',read('aurora-core.js'))(win); // route classifier without browser
const core=win.AuroraCore;
win.AuroraCore={...core,enabled:true,async navigateDestination(id){typed.push(id);return {status:'completed'}}};
new Function('window','document',read('azoe-navigation.js'))(win,document);
new Function('window','document','location','setTimeout','clearTimeout','queueMicrotask',read('aurora-global-search.js'))(win,document,win.location,setTimeout,clearTimeout,queueMicrotask);
dialog=document.getElementById('ag-global-search');
const input=document.getElementById('ag-search-input'),mode=document.getElementById('ag-search-kind');
const results=walk(dialog,e=>e.dataset.agSearchResults===''),status=walk(dialog,e=>e.attrs.role==='status');
const submit=walk(dialog,e=>e.tag==='button'&&e.textContent==='Buscar registros'),close=walk(dialog,e=>e.attrs['aria-label']==='Cerrar búsqueda');
const registry=win.AuroraNavigationRegistry,search=win.AuroraGlobalSearch,azoe=win.AzoeNavigation;
const labels=()=>results.children.map(c=>c.textContent),has=t=>labels().includes(t),setMode=k=>{mode.value=k;mode.fire('change')},type=q=>{input.value=q;input.fire('input')};
const open=()=>{launch.click();check(dialog.open,'search dialog opens')};
const closeSearch=()=>{close.click();check(!dialog.open,'search closes')};
const press=()=>submit.fire('click');
const last=()=>calls.at(-1);
const record=(n,label='SPV de prueba '+n)=>({destinationId:'restauracion-detalle',id:String(n),label,detail:'Estado ficticio'});
const customer=(n)=>({destinationId:'cliente-detalle',id:String(n),label:'Cliente ficticio '+n,detail:'•••• 0101'});
const response=(items,extra={})=>({ok:true,status:200,headers:{get:()=> 'application/json'},json:async()=>({results:items,truncated:false,...extra})});
const complete=async(event,job,res)=>{job.resolve(res);await event.done};
(async()=>{
 // Cross-surface consistency, role/menu changes, full vs partial navigation.
 const offered=search.entries(registry,base,origin,menu,home);
 for(const id of ['clientes','restauraciones','config-perfil','home-workspace']){
  const d=offered.find(x=>x.id===id);check(!!d,'search offers '+id);
  const selection=azoe.handle('Vamos a '+d.aliases[0],base);check(selection?.destination?.id===id&&selection.navegacion===d.control,'Azoe and search resolve same original control '+id);
  if(d.strategy!=='surface'){const route=registry.resolve(id,{},base);check(core.route(new URL(origin+route.path),base,origin)===(d.strategy==='partial'?d.view:null),'Core matches strategy '+id);}
 }
 check(!offered.some(d=>['usuarios','nuevo-usuario','config-general'].includes(d.id)),'untrusted links excluded from search');
 check(!azoe.handle('Vamos a usuarios',base).navegacion,'untrusted admin route excluded from Azoe');
 menu.push(admin);check(search.entries(registry,base,origin,menu,home).some(x=>x.id==='usuarios'),'admin menu presence propagates');
 const adminSelection=azoe.handle('Vamos a usuarios',base);menu=menu.filter(x=>x!==admin);admin.isConnected=false;
 check((await azoe.dispatch(adminSelection,base)).includes('no está disponible')&&native.length===0,'removed admin selection cannot dispatch');
 open();check(has('Clientes')&&has('Restauraciones')&&!has('Usuarios'),'local search respects current menu');
 check((await azoe.dispatch(azoe.handle('Vamos a clientes',base),base)).includes('diálogo')&&typed.length===0,'Azoe cannot navigate through an active search');
 type('clientes');check(labels().length===1,'local filter');dirty=true;results.children[0].click();
 check(!dialog.open&&native.at(-1)==='clientes'&&typed.length===0,'local search delegates to original dirty-form guard');
 check((await azoe.dispatch(azoe.handle('Vamos a clientes',base),base)).includes('Se solicitó')&&native.at(-1)==='clientes','same dirty-form guard via Azoe');dirty=false;
 check((await azoe.dispatch(azoe.handle('Vamos a clientes',base),base)).startsWith('Ya estás')&&typed.at(-1)==='clientes','clean Azoe uses typed Core'); 
 business=true;launch.click();check(!dialog.open,'business operation blocks search');business=false;
 otherModal=true;launch.click();check(!dialog.open,'other modal blocks search');otherModal=false;

 // Explicit records only, requests bound to current session and generation.
 open();type('1001');check(calls.length===0&&results.children.length===0,'numeric local query never starts commercial search');
 setMode('spv');type('2026-12-16');await press().done;check(calls.length===0&&status.textContent.includes('formato'),'dates rejected without request');
 type('1001');check(calls.length===0,'typing never calls Shield');let event1=press(),job1=last();
 check(job1.url===base+'/api/aurora/search'&&job1.options.method==='POST'&&job1.options.body.get('scope')===scope&&job1.options.body.get('query')==='1001','context path, POST body and session scope');
 check(submit.disabled,'request in flight disables repeated normal submit');
 type('1002');check(job1.options.signal.aborted&&!submit.disabled&&results.children.length===0,'changing query aborts old request');
 let event2=press(),job2=last();await complete(event2,job2,response([record(2)]));check(has('SPV de prueba 2')&&results.children[0].href===base+'/restauraciones/2','new result resolves typed detail');
 await complete(event1,job1,response([record(1)]));check(has('SPV de prueba 2')&&!has('SPV de prueba 1'),'late stale response cannot overwrite');
 const link2=results.children[0];check(link2.fire('click',{ctrlKey:true}).defaultPrevented&&dialog.open,'modified click cannot bypass guarded navigation');
 check(!link2.fire('click').defaultPrevented&&!dialog.open,'ordinary commercial selection delegates native guarded anchor');
 await Promise.resolve();check(results.children.length===0,'selected record cleared after event');

 // Closing/reopening, session change and error handling.
 open();setMode('documento');type('AB-1001');let event3=press(),job3=last();closeSearch();check(job3.options.signal.aborted,'close aborts request');
 open();check(mode.value==='destinos'&&input.value===''&&has('Clientes'),'reopen resets type and results');
 await complete(event3,job3,response([customer(1)]));check(!has('Cliente ficticio 1')&&has('Clientes'),'late response after reopen discarded');
 setMode('nombre');type('Cliente Ficticio');let event4=press(),job4=last();scope='scope-fixture-b';account='account-fixture-b';
 await complete(event4,job4,response([customer(2)]));check(results.children.length===0&&!submit.disabled,'changed account/scope cannot inherit pending result');
 scope='';type('Cliente Ficticio');let count=calls.length;await press().done;check(calls.length===count&&status.textContent.includes('sesión'),'missing scope fails closed');scope='scope-fixture-b';
 for(const [res,fragment] of [[{ok:false,status:403},'acceso'],[{ok:false,status:429},'Espera'],[{ok:false,status:500},'completar'],[response([]),'No se encontraron'],[response(Array.from({length:11},(_,i)=>customer(i+1))),'completar'],[response([record(8)]),'completar'],[{ok:true,status:200,headers:{get:()=> 'text/html'}},'completar']]){
   let event=press(),job=last();await complete(event,job,res);check(results.children.length===0&&status.textContent.includes(fragment)&&!submit.disabled,'safe result/error: '+fragment);
 }
 let event5=press(),job5=last();job5.reject(Error('fixture network failure'));await event5.done;check(status.textContent.includes('conexión')&&results.children.length===0,'connection failure distinguished');
 let event6=press(),job6=last();await complete(event6,job6,response([customer(3)],{truncated:true}));check(has('Cliente ficticio 3')&&status.textContent.includes('precisa la búsqueda'),'truncation communicated');
 const stale=results.children[0];account='account-fixture-c';check(stale.fire('click').defaultPrevented,'old result cannot navigate after account changes');
 closeSearch();
 console.log(checks+' comprobaciones de integración Aurora Navigation P6 correctas (DOM, Shield y Core dispatch simulados; sin navegador, DB ni red).');
})().catch(e=>{console.error(e);process.exitCode=1});
