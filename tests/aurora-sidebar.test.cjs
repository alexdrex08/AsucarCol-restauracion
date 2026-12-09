const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../asurasCol/src/main/resources');
const source=fs.readFileSync(path.join(root,'static/js/aurora-sidebar.js'),'utf8');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
function setup(native=true,reduce=false){
 let doc,seq=0,modal=false;const timers=new Map(),frames=new Map();
 const cls=()=>{const s=new Set();return {add:(...a)=>a.forEach(x=>s.add(x)),remove:(...a)=>a.forEach(x=>s.delete(x)),contains:x=>s.has(x),toggle:(x,v)=>v?s.add(x):s.delete(x)};};
 function el(tag='DIV'){
   const attrs=new Map(),handlers={};return {tagName:tag,children:[],classList:cls(),inert:false,isConnected:true,tabIndex:0,handlers,append(...els){for(const e of els){if(e.parent)e.parent.children=e.parent.children.filter(x=>x!==e);e.parent=this;this.children.push(e);}},setAttribute(k,v){attrs.set(k,v);if(k==='open')this.open=true;},getAttribute:k=>attrs.has(k)?attrs.get(k):null,removeAttribute(k){attrs.delete(k);if(k==='open')this.open=false;},addEventListener(k,f){handlers[k]=f;},fire(k,e={}){handlers[k]?.({target:this,preventDefault(){},stopPropagation(){},...e});},focus(){doc.activeElement=this;},getBoundingClientRect(){return {width:100,height:100};},getClientRects(){return [1];},closest(){return null;},matches(){return false;},contains(e){return this===e||this.children.some(x=>x.contains(e));},querySelector(){return null;},querySelectorAll(){return [];}};}
 const body=el('BODY'),html=el('HTML'),side=el(),toggle=el('BUTTON'),close=el('BUTTON'),link=el('A'),background=el(),preInert=el(),form=el('INPUT');
 form.value='unsaved';background.append(form);preInert.inert=true;preInert.setAttribute('aria-hidden','false');side.append(close,link);body.append(background,preInert,side,toggle);side.querySelector=()=>close;side.querySelectorAll=q=>q.startsWith('[data-bs-toggle')?[]:[close,link];
 const events={};let dialog;
 doc={body,documentElement:html,activeElement:toggle,readyState:'complete',getElementById:id=>({'sidebar-wrapper':side,sidebarToggle:toggle,'ag-sidebar-dialog':dialog}[id]),querySelector:()=>modal?{}:null,addEventListener:(k,f)=>events[k]=f,createElement(tag){const e=el(tag.toUpperCase());if(tag==='dialog'){dialog=e;if(native){e.showModal=()=>{e.open=true;};e.close=()=>{e.open=false;e.fire('close');};}}return e;}};
 const win={matchMedia:()=>({matches:reduce}),addEventListener(){},AuroraGenie:{measure:()=>()=>{}}};
 const runFrames=()=>{for(const [id,f] of [...frames]){frames.delete(id);f();}};
 const runTimers=()=>{for(const [id,f] of [...timers]){timers.delete(id);f();}};
 vm.runInNewContext(source,{window:win,document:doc,requestAnimationFrame:f=>{frames.set(++seq,f);return seq;},cancelAnimationFrame:i=>frames.delete(i),setTimeout:f=>{timers.set(++seq,f);return seq;},clearTimeout:i=>timers.delete(i)});
 return {a:win.AuroraSidebar,doc,html,side,dialog,toggle,close,link,background,preInert,form,runFrames,runTimers,events,modal:v=>modal=v};
}
for(const native of [true,false]){
 const t=setup(native);
 check(!t.a.isOpen()&&t.toggle.getAttribute('aria-expanded')==='false','initial closed');
 check(t.dialog.children.includes(t.side),'same original sidebar');
 check(t.a.open(),'open');check(t.a.isOpen()&&t.dialog.open&&t.html.classList.contains('ag-sidebar-lock'),'lock during open');
 check(t.doc.activeElement===t.close,'focus close');
 if(!native)check(t.background.inert&&t.background.getAttribute('aria-hidden')==='true','fallback inert');
 t.runFrames();check(t.dialog.classList.contains('ag-sidebar-visible'),'visible');
 check(!t.a.open(),'no duplicate open');
 t.doc.activeElement=t.link;let prevented=false;t.dialog.fire('keydown',{key:'Tab',preventDefault(){prevented=true;}});check(prevented&&t.doc.activeElement===t.close,'wrap keyboard');
 t.dialog.children[0].fire('click');check(t.a.isOpen()&&t.dialog.open&&t.html.classList.contains('ag-sidebar-lock'),'scrim blocks until close completed');
 check(!t.dialog.classList.contains('ag-sidebar-visible'),'closing removes shared visual state immediately');
 t.side.fire('transitionend',{propertyName:'transform'});check(t.a.isOpen(),'ignore unrelated transition');
 t.side.fire('transitionend',{propertyName:'opacity'});check(!t.a.isOpen()&&!t.dialog.open&&!t.html.classList.contains('ag-sidebar-lock'),'unlock at end of fade');
 t.runTimers();check(!t.a.isOpen(),'fallback timer cleared after transition');check(t.doc.activeElement===t.toggle,'restore focus');
 check(t.form.value==='unsaved','preserve form');
 if(!native){check(!t.background.inert&&t.background.getAttribute('aria-hidden')===null,'restore inert');check(t.preInert.inert&&t.preInert.getAttribute('aria-hidden')==='false','preserve previous state');}
 t.a.open();t.runFrames();t.dialog.fire('cancel');t.runTimers();check(!t.a.isOpen(),'Escape/cancel');
 t.a.open();t.runFrames();t.a.close();check(t.a.open(),'reopen during closing');t.runTimers();check(t.a.isOpen(),'stale timer cannot close reopened dialog');
 t.events['show.bs.modal']();check(!t.a.isOpen(),'modal priority');
 t.modal(true);check(!t.a.open(),'no open over modal');
}
const reduced=setup(true,true);reduced.a.open();reduced.runFrames();reduced.a.close();check(!reduced.a.isOpen(),'reduced motion closes immediately');
const html=fs.readFileSync(path.join(root,'templates/fragments/head.html'),'utf8'),styles=fs.readFileSync(path.join(root,'static/css/aurora-sidebar.css'),'utf8');
check(html.includes('aurora-sidebar.js')&&html.includes('aurora-sidebar.css'),'assets wired');
check(styles.includes('backdrop-filter')&&styles.includes('mask-image')&&styles.includes('prefers-reduced-transparency'),'progressive and accessible fallback');
check(!styles.includes('not(.ag-sidebar-visible) .ag-sidebar-fog'),'no unconditional visible fog');
check(styles.includes('backdrop-filter:blur(0px)')&&styles.includes('backdrop-filter:blur(var(--ag-band-blur))'),'blur interpolates to zero');
check(styles.includes('backdrop-filter 250ms ease')&&styles.includes('opacity 250ms ease')&&styles.includes('transform 250ms'),'shared visual duration');
check(styles.includes('visibility 0s linear 250ms')&&styles.includes('transition-delay:0s'),'hide bands after fade');
check(styles.includes('background:transparent!important;color:var(--ag-sidebar-ink)'),'normal menu material is transparent');
check(!styles.includes('var(--ag-sense-chrome'),'no solid chrome gradient on navigation');
check(styles.includes('--ag-band-blur:36px')&&styles.includes('--ag-band-blur:32px'),'strong backdrop blur on desktop and mobile');
check(styles.includes('#000 var(--ag-sidebar-width),transparent 100%'),'mask fades after reading region');
check(styles.includes('background-color:var(--ag-sidebar-tint)')&&styles.includes('background-color 250ms ease'),'neutral tint synchronized with blur');
check(styles.includes('.ag-sidebar-band-1{display:none;}')&&!styles.includes('.ag-sidebar-band-3{display:none;}'),'mobile retains strong band and uses two layers');
check(styles.includes('background:var(--ag-sense-solid,var(--mc-surface))!important')&&styles.includes('background:Canvas!important'),'solid accessibility fallback retained');
check(styles.includes('scrollbar-width:none!important')&&styles.includes('::-webkit-scrollbar{display:none!important'),'native scrollbar hidden');
check(styles.includes('overflow-y:auto!important')&&styles.includes('touch-action:pan-y'),'native scrolling remains enabled');
check(styles.includes('@media(forced-colors:active)')&&styles.includes('scrollbar-width:auto!important'),'forced colors keeps scrollbar');
console.log(checks+' comprobaciones de ciclo de vida de Immersive Sidebar correctas (DOM simulado).');
