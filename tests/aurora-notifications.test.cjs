/* Real notification queue, deterministic clock and DOM doubles. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/aurora-notifications.js'),'utf8');
let count=0;const check=(v,m)=>{assert.ok(v,m);count++};
function setup(reduce=false,height=800,options={}){
 let now=0,seq=0,tasks=new Map(),pops=[],motions=[],document,window;
 const events={},storage=options.storage||new Map();let reloads=0;
 class E{
  constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.attrs={};this.handlers={};this.textContent='';this.parent=null;this.className='';this.hover=false;this.classList={add:v=>{this.className+=' '+v}}}
  append(...nodes){for(const n of nodes){n.remove();n.parent=this;this.children.push(n);}}
  remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null;}}
  setAttribute(k,v){this.attrs[k]=v}
  addEventListener(k,f){(this.handlers[k]??=[]).push(f)}
  fire(k,e={target:this}){for(const f of this.handlers[k]||[])f(e)}
  matches(s){return s===':hover'?this.hover:s==='[data-ag-flash]'?!!this.dataset.agFlash:s==='[data-ag-flash-text]'?this.attrs['data-ag-flash-text']!==undefined:s==='[data-ag-flash-fallback]'?this.attrs['data-ag-flash-fallback']!==undefined:false;}
  contains(e){return e===this||this.children.some(x=>x.contains(e))}
  querySelectorAll(s){return this.children.flatMap(x=>[...(x.matches(s)?[x]:[]),...x.querySelectorAll(s)])}
  querySelector(s){return this.querySelectorAll(s)[0]||null}
  getBoundingClientRect(){return {top:Math.max(0,this.parent?.children.indexOf(this)||0)*80,left:10,width:300,height:70}}
  animate(){const a={cancelled:false,cancel(){this.cancelled=true}};motions.push({node:this,a});return a;}
  focus(){document.activeElement=this}
  get isConnected(){return this===document.body||!!this.parent?.isConnected}
 }
 const body=new E('body');document={body,hidden:false,activeElement:body,createElement:t=>new E(t),querySelectorAll:s=>body.querySelectorAll(s),querySelector:s=>s.includes('asuras-shell-account')?{content:options.account||'1:ADMIN'}:s.includes('asuras-continuity-scope')?{content:options.scope||'scope-1'}:body.querySelector(s),addEventListener:(k,f)=>(events[k]??=[]).push(f)};
 const fire=k=>(events[k]||[]).forEach(f=>f({target:document.activeElement}));
 window={location:{pathname:options.path||'/clientes/1',reload(){reloads++}},sessionStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},innerHeight:height,matchMedia:()=>({matches:reduce}),AuroraBubble:{pop(...args){pops.push(args);return true}},addEventListener:(k,f)=>(events[k]??=[]).push(f)};
 const tick=ms=>{const end=now+ms;while(true){const item=[...tasks].sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];if(!item||item[1].at>end)break;now=item[1].at;tasks.delete(item[0]);item[1].f()}now=end};
 vm.runInNewContext(src,{window,document,performance:{now:()=>now},setTimeout:(f,ms)=>{tasks.set(++seq,{at:now+ms,f});return seq},clearTimeout:id=>tasks.delete(id),queueMicrotask:f=>f()});
 const api=window.AuroraNotifications,host=()=>body.children.find(x=>x.className==='ag-notifications'),cards=()=>host()?.children||[];
 const marker=(type,msg)=>{const el=new E('div');el.dataset.agFlash=type;el.textContent=msg;return el};
 return {api,body,document,window,pops,motions,tick,host,cards,marker,fire,tasks,storage,reloads:()=>reloads};
}
const t=setup(),a=t.api;
check(a.show('success','')===null,'blank ignored');
const x=a.show('success','Uno'),y=a.show('error','Dos'),z=a.show('warning','Tres');
check(t.cards().length===3,'stack');check(t.cards()[0].className.includes('drop'),'first drops');check(t.cards()[1].className.includes('fade'),'subsequent fade');
check(t.cards()[1].children[1].attrs.role==='alert','error announced');check(t.cards()[0].children[1].attrs.role==='status','success announced');check(t.cards()[0].children[2].attrs['aria-label'],'close labelled');
t.tick(4999);check(a.diagnostics().exiting===null,'full five seconds');t.tick(1);check(a.diagnostics().exiting===x,'oldest exits first');check(t.cards()[0].className.includes('rise'),'rise animation');
t.tick(279);check(t.cards().length===3,'exit retained until animation complete');t.tick(1);check(a.diagnostics().exiting===y&&t.cards().length===2,'next starts after oldest');check(t.motions.some(x=>x.node===t.cards()[0]&&x.a.cancelled),'reflow cannot override rise animation');t.tick(280);check(a.diagnostics().exiting===z,'third FIFO');t.tick(280);check(!t.host()&&!t.tasks.size,'empty stack removed');
const first=a.show('info','A'),second=a.show('info','B');t.cards()[1].children[2].fire('click');check(t.pops.length===1&&t.cards().length===1,'manual close bubble on requested item');check(a.diagnostics().exiting===null,'manual close leaves oldest timer');
t.host().hover=true;t.host().fire('pointerenter');t.tick(10000);check(t.cards().length===1&&a.diagnostics().paused,'hover pauses');t.host().hover=false;t.host().fire('pointerleave');t.tick(4999);check(a.diagnostics().exiting===null,'time restored');t.tick(1);t.tick(280);check(!t.host(),'resume expiry');
const p=t.marker('error','<img src=x onerror=bad()>');t.body.append(p);a.consume(t.body);check(!p.isConnected&&t.cards()[0].children[1].children[1].textContent==='<img src=x onerror=bad()>','literal text and source removed');a.consume(t.body);check(t.cards().length===1,'no repeated consumption');
const remote=t.marker('success','remote');t.body.append(remote);a.strip(t.body);check(!remote.isConnected&&t.cards().length===1,'remote markers stripped');
a.clear();check(!t.host()&&!t.tasks.size,'clear cancels timers');
const small=setup(false,500);for(let i=0;i<5;i++)small.api.show('info','M'+i);check(small.cards().length===2&&small.api.diagnostics().pending===3,'small screen capacity');small.tick(5280);check(small.cards().length===2&&small.api.diagnostics().pending===2,'queue refill');
small.document.hidden=true;small.fire('visibilitychange');small.tick(10000);check(small.api.diagnostics().paused,'hidden pauses');small.document.hidden=false;small.fire('visibilitychange');small.api.clear();check(!small.tasks.size,'clear hidden queue');
const r=setup(true);r.api.show('info','Motion');r.cards()[0].children[2].fire('click');check(r.pops.length===0&&!r.host(),'reduced motion no bubble');r.api.show('success','Immediate');r.tick(5000);check(!r.host(),'reduced motion instant expiry');
const q=setup();q.api.show('info','Focus');q.document.activeElement=q.cards()[0].children[2];q.host().fire('focusin');q.tick(9000);check(q.cards().length===1,'focus pauses');q.document.activeElement=q.body;q.host().fire('focusout');q.tick(5280);check(!q.host(),'focus resume');
q.api.show('info','Pagehide');q.fire('pagehide');check(!q.host()&&!q.tasks.size,'pagehide disposes queue');
const reload=setup();check(reload.api.reloadSuccess('correoAgregado')&&reload.reloads()===1,'reload immediately after confirmed write');
check(!reload.host(),'do not show before reload');
const saved=reload.storage.get('asuras.notice.reload.v1');check(!!saved&&!saved.includes('Correo agregado correctamente.'),'stores enum not arbitrary text');
const resumed=setup(false,800,{storage:reload.storage});check(resumed.cards().length===1&&resumed.cards()[0].children[1].children[1].textContent==='Correo agregado correctamente.','after reload exact message');check(!reload.storage.size,'single use');
resumed.tick(4999);check(resumed.api.diagnostics().exiting===null,'five seconds after reload');resumed.tick(281);check(!resumed.host(),'expire after full display');
for(const options of [{scope:'other'},{account:'2:USER'},{path:'/proveedores/1'}]){const storage=new Map([['asuras.notice.reload.v1',saved]]);const other=setup(false,800,{...options,storage});check(!other.host()&&!storage.size,'reject mismatched scope/account/path');}
const expired=JSON.parse(saved);expired.created=Date.now()-31000;check(!setup(false,800,{storage:new Map([['asuras.notice.reload.v1',JSON.stringify(expired)]])}).host(),'expired code discarded');
check(!reload.api.reloadSuccess('arbitrary text')&&reload.reloads()===1,'unknown message rejected');
const fallback=setup();const marker=fallback.marker('success','One');const no=fallback.document.createElement('noscript');no.setAttribute('data-ag-flash-fallback','');fallback.body.append(marker,no);fallback.api.consume(fallback.body);check(fallback.cards().length===1&&!marker.isConnected&&!no.isConnected,'remove hidden payload and noscript fallback');
console.log(count+' comprobaciones de Aurora Notifications correctas.');
