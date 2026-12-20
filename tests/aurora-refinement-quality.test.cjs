/* 6.4 P4: actual continuity, registry, Search and News in one deterministic DOM.
 * Bootstrap transitions, network and cross-tab events are controlled doubles. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const dir=path.join(__dirname,'../asurasCol/src/main/resources/static/js');
const read=name=>fs.readFileSync(path.join(dir,name),'utf8');
let n=0;const check=(v,m)=>{assert.ok(v,m);n++};
function fixture({auto=true,cancelShow=false,recovery=false,operational=false}={}){
 const origin='https://asuras.test',base='/lab';let scope='scope-a',account='acct-a',phase='idle',shown=0,hideCalls=0,navigations=0,reloads=0,blocked=false;
 const jobs=[],store=new Map(),channels=[];
 let doc;
 class El{
   constructor(tag){this.tag=tag;this.children=[];this.events={};this.dataset={};this.attrs={};this.hidden=false;this.disabled=false;this.open=false;this.isConnected=true;this.value='';this.textContent='';this.inert=false;const s=new Set();this.classList={add:(...x)=>x.forEach(k=>s.add(k)),remove:(...x)=>x.forEach(k=>s.delete(k)),contains:k=>s.has(k)};}
   append(...x){this.children.push(...x)} replaceChildren(...x){this.children=x}
   setAttribute(k,v){this.attrs[k]=v} hasAttribute(k){return Object.hasOwn(this.attrs,k)}
   addEventListener(k,f,o={}){(this.events[k]??=[]).push({f,once:o?.once});}
   fire(k,props={}){const ev={target:this,type:k,button:0,preventDefault(){this.defaultPrevented=true},...props};const listeners=[...(this.events[k]||[])];this.events[k]=(this.events[k]||[]).filter(x=>!x.once);ev.done=Promise.all(listeners.map(x=>x.f(ev)));return ev}
   focus(){doc.activeElement=this} blur(){if(doc.activeElement===this)doc.activeElement=null}
   showModal(){this.open=true} close(){this.open=false;this.fire('close')}
   querySelectorAll(){return this.children} click(){return this.fire('click')}
 }
 const body=new El('body'),heading=new El('h1'),main=new El('main'),launch=new El('button'),home=new El('dialog'),news=new El('div'),win=new El('window');
 launch.id='ag-search-launch';launch.dataset.base=base;home.id='ag-home-control';news.id='ag-news-modal';news.dataset.agNewsAuto=String(auto);
 const anchor=new El('a');Object.assign(anchor,{origin,pathname:base+'/clientes',href:origin+base+'/clientes',search:'',hash:'',username:'',password:'',target:''});anchor.dataset.agDestination='clientes';anchor.addEventListener('click',()=>navigations++);
 body.append(news,home,launch,main);main.append(heading);
 doc=new El('document');doc.body=body;doc.activeElement=launch;doc.readyState='complete';doc.createElement=t=>new El(t);
 const walk=(el,pred)=>pred(el)?el:el.children.map(c=>walk(c,pred)).find(Boolean);
 doc.getElementById=id=>walk(body,x=>x.id===id)||null;
 const dialogs=()=>[home,doc.getElementById('ag-global-search')].filter(x=>x?.open);
 const modalShown=()=>['shown','hiding'].includes(phase)||blocked;
 doc.querySelectorAll=q=>q.includes('dialog[open]')?[...dialogs(),...(modalShown()||news.dataset.agNewsActive==='true'?[news]:[])]:[anchor];
 doc.querySelector=q=>{
   if(q.includes('continuity-scope'))return {content:scope};
   if(q.includes('shell-account'))return {content:account};
   if(q.includes('login-mode'))return null;
   if(q==='main[data-ag-view="inicio"] h1')return heading;
   if(q==='main[data-ag-view="inicio"]')return main;
   if(q.includes('data-ag-news-active')&&news.dataset.agNewsActive==='true')return news;
   if(q.includes('.modal.show')&&modalShown())return news;
   if(q.includes('dialog[open]'))return dialogs()[0]||null;
   return null;
 };
 doc.dispatchEvent=e=>doc.fire(e.type,e);
 const context={window:win,document:doc,location:{origin,href:origin+base+'/principal'},URL,URLSearchParams,AbortController,setTimeout,clearTimeout,queueMicrotask,
   sessionStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
   CustomEvent:class{constructor(type){this.type=type}},
   BroadcastChannel:class{constructor(){channels.push(this)}postMessage(){}}
 };
 win.location={...context.location,reload(){reloads++}};win.matchMedia=()=>({matches:true});
 win.AuroraCore={recoveryOffer:()=>recovery?{total:1}:null,diagnostics:()=>({recovering:false})};
 win.AuroraOperationalLayout={dirty:()=>operational};
 win.AuroraShield={request(url,opts){let resolve;const promise=new Promise(r=>resolve=r);jobs.push({url,opts,resolve});return promise}};
 // Real Bootstrap ignores hide() while showing. Closing is completed by the fixture.
 const instance={show(){const event=news.fire('show.bs.modal',{defaultPrevented:cancelShow});doc.fire('show.bs.modal',event);if(event.defaultPrevented)return;phase='opening';shown++;},hide(){hideCalls++;if(phase==='shown')phase='hiding';}};
 win.bootstrap={Modal:{getOrCreateInstance:()=>instance}};
 const run=f=>vm.runInNewContext(read(f),context);
 run('aurora-continuity.js');run('aurora-navigation-registry.js');run('aurora-global-search.js');
 const d=doc.getElementById('ag-global-search'),mode=doc.getElementById('ag-search-kind'),input=doc.getElementById('ag-search-input'),list=walk(d,e=>e.dataset.agSearchResults===''),submit=walk(d,e=>e.textContent==='Buscar registros');
 return {win,doc,news,home,launch,d,mode,input,list,submit,jobs,heading,store,runNews:()=>run('aurora-news.js'),
  finishShow(){phase='shown';news.fire('shown.bs.modal');},
  finishHide(){phase='idle';news.fire('hidden.bs.modal');},
  otherLogout(){channels[0].onmessage({data:'logout'})},
  setScope(s,a){scope=s;account=a;},block:v=>blocked=v,
  get phase(){return phase},get shown(){return shown},get hideCalls(){return hideCalls},get navigations(){return navigations},get reloads(){return reloads}};
}
(async()=>{
 let f=fixture();f.runNews();
 check(f.shown===1&&f.phase==='opening'&&f.news.dataset.agNewsActive==='true','notice blocks from first transition frame');
 f.launch.click();check(!f.d.open,'search blocked while news opens');
 f.home.open=true;check(!f.win.AuroraGlobalSearch.openSelector(f.home,()=>{}),'selector blocked by opening news');f.home.open=false;
 f.finishShow();check(f.phase==='shown','notice settles normally');
 f.launch.click();check(!f.d.open,'search blocked while notice shown');
 f.win.fire('pagehide');check(f.phase==='hiding','pagehide retires notice');f.finishHide();
 check(f.news.dataset.agNewsActive===undefined,'marker released after actual close');
 f.runNews();check(f.shown===1,'one shot cannot replay');
 f.launch.click();check(f.d.open,'search available after closing notice');
 f.d.close();

 f=fixture();f.runNews();f.win.AuroraContinuity.saveWindows([{origin:'/lab/marcaciones',kind:'registro',state:'open'}]);
 f.otherLogout();check(f.win.AuroraContinuity.isRevoked()&&f.store.size===0,'actual cross-tab revocation clears continuity');
 check(f.phase==='opening'&&f.hideCalls===1,'hide attempt during transition');f.finishShow();
 check(f.phase==='hiding'&&f.hideCalls===2,'retirement retried after shown');
 f.finishHide();check(f.news.dataset.agNewsActive===undefined&&f.doc.activeElement!==f.heading,'no stale focus after revocation');
 f.launch.click();check(!f.d.open,'revoked page cannot reopen search');
 const k=f.doc.fire('keydown',{key:'k',ctrlKey:true});check(!f.d.open&&!k.defaultPrevented,'revoked hotkey leaves native behavior');
 f.home.open=true;check(!f.win.AuroraGlobalSearch.openSelector(f.home,()=>{}),'revoked selector rejected');

 f=fixture({cancelShow:true});f.runNews();check(!f.shown&&f.news.dataset.agNewsActive===undefined,'cancelled Bootstrap show releases guard');f.launch.click();check(f.d.open,'cancelled show does not lock navigation');
 f=fixture({recovery:true});f.runNews();check(!f.shown&&f.news.dataset.agNewsAuto==='false','recovery retains priority');f.launch.click();check(f.d.open,'no phantom modal lock');
 f=fixture({operational:true});f.runNews();check(!f.shown&&f.news.dataset.agNewsActive===undefined,'operational draft retains priority');
 f=fixture();f.launch.click();f.runNews();check(f.d.open&&!f.shown,'existing search is not interrupted by notice');

 f=fixture({auto:false});f.launch.click();check(f.d.open&&f.list.children.length===1,'search uses actual registry');
 const local=f.list.children[0];f.setScope('scope-b','acct-b');local.click();check(!f.d.open&&f.navigations===0,'stale local result cannot activate new account');
 f.launch.click();check(f.d.open,'new query belongs to current stamp');
 f.mode.value='spv';f.mode.fire('change');f.input.value='1234';f.input.fire('input');
 const pending=f.submit.click(),job=f.jobs[0];check(job?.opts.body.get('scope')==='scope-b','request uses current account scope');
 f.otherLogout();check(!f.d.open&&job.opts.signal.aborted&&f.list.children.length===0,'revocation aborts and clears search');
 job.resolve({ok:true,headers:{get:()=> 'application/json'},json:async()=>({results:[{id:'12',label:'1234',detail:'Fixture',destinationId:'restauracion-detalle'}],truncated:false})});
 await pending.done;check(f.list.children.length===0&&!f.d.open,'late response discarded');
 f.launch.click();check(!f.d.open&&f.jobs.length===1,'cannot query after revocation');
 f.win.fire('pageshow',{persisted:true});check(f.reloads===1&&!f.d.open,'continuity reload on bfcache remains intact');
 for(const file of ['aurora-global-search.js','aurora-home-workspace.js','aurora-sidebar.js','aurora-core.js'])check(read(file).includes('[data-ag-news-active="true"]'),file+' has transition guard');
 console.log(n+' comprobaciones Aurora Refinement Quality correctas (módulos reales, DOM/Bootstrap y HTTP simulados).');
})().catch(e=>{console.error(e);process.exitCode=1});
