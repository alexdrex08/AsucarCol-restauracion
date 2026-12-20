/* P5.1 lifecycle regression: deterministic fake DOM/timers; no browser rendering. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../asurasCol/src/main/resources'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const js=read('static/js/aurora-global-search.js'),css=read('static/css/aurora-navigation-responsive.css');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++};
let reduced=false,clock=0,serial=0,document;
const timers=new Map();
const schedule=(f,ms)=>{timers.set(++serial,{f,at:clock+ms});return serial};
const cancel=id=>timers.delete(id);
function tick(ms){const end=clock+ms;for(;;){const due=[...timers].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at)[0];if(!due)break;clock=due[1].at;timers.delete(due[0]);due[1].f();}clock=end;}
class El{
 constructor(tag){this.tag=tag;this.children=[];this.events={};this.dataset={};this.attrs={};this.hidden=false;this.disabled=false;this.isConnected=true;this.open=false;this.inert=false;this.value='';this.textContent='';const set=new Set();this.classList={add:(...a)=>a.forEach(x=>set.add(x)),remove:(...a)=>a.forEach(x=>set.delete(x)),contains:x=>set.has(x)};}
 append(...a){this.children.push(...a)}
 replaceChildren(...a){this.children=a}
 setAttribute(k,v){this.attrs[k]=v}
 addEventListener(k,f){(this.events[k]??=[]).push(f)}
 fire(k,e={}){const event={target:this,preventDefault(){this.defaultPrevented=true;},...e};for(const f of this.events[k]||[])f(event);return event}
 focus(){document.activeElement=this}
 blur(){if(document.activeElement===this)document.activeElement=null}
 showModal(){this.open=true}
 close(){this.open=false;this.fire('close')}
 querySelectorAll(){return this.children}
 click(){this.fire('click',{button:0})}
}
const body=new El('body'),launch=new El('button'),window=new El('window');launch.dataset.base='/';
document=new El('document');document.body=body;document.activeElement=launch;document.readyState='complete';
document.createElement=t=>new El(t);
const walk=(node,pred)=>pred(node)?node:node.children.map(c=>walk(c,pred)).find(Boolean);
document.getElementById=id=>id==='ag-search-launch'?launch:walk(body,e=>e.id===id)||null;
document.querySelectorAll=()=>[];
document.querySelector=()=>null;
window.matchMedia=()=>({matches:reduced});
window.AuroraNavigationRegistry={menuDestinations:()=>[],resolve:()=>null};
new Function('window','document','location','setTimeout','clearTimeout','queueMicrotask',js)(window,document,{origin:'https://asuras.test'},schedule,cancel,f=>f());
const d=document.getElementById('ag-global-search'),controls=walk(d,e=>e.className==='ag-search-controls'),list=walk(d,e=>e.dataset.agSearchResults===''),input=document.getElementById('ag-search-input'),mode=document.getElementById('ag-search-kind');
const close=walk(d,e=>e.attrs['aria-label']==='Cerrar búsqueda');
check(!launch.hidden,'launcher ready');
launch.click();check(d.open&&d.classList.contains('ag-search-entering'),'open phase');check(document.activeElement===input,'focus search');
tick(400);check(!d.classList.contains('ag-search-entering'),'entry settles');
close.click();check(d.open&&d.classList.contains('ag-search-closing'),'native modal retained during exit');
check(controls.inert&&list.inert,'exit controls inert');
check(d.fire('keydown',{key:'Enter',target:input}).defaultPrevented,'exit keyboard blocked');
tick(100);close.click();tick(109);check(d.open,'repeat close does not restart or end early');
tick(1);check(!d.open&&!controls.inert&&!list.inert,'exit completes');check(document.activeElement===launch&&launch.attrs['aria-expanded']==='false','focus and expanded reset');
launch.click();check(d.open&&d.classList.contains('ag-search-entering'),'rapid reopen');
d.fire('cancel');window.fire('pagehide');check(!d.open&&timers.size===0,'pagehide immediate cleanup');
launch.click();tick(500);check(d.open,'old timers do not close reopened dialog');
document.fire('show.bs.modal');check(!d.open,'other modal immediate close');
launch.click();d.fire('click',{target:list});tick(210);check(!d.open,'transparent gap closes');
reduced=true;launch.click();check(d.open&&!d.classList.contains('ag-search-entering'),'reduced motion no entry animation');
close.click();check(!d.open&&timers.size===0,'reduced motion immediate close');
reduced=false;launch.click();d.close();check(!d.classList.contains('ag-search-entering')&&timers.size===0&&launch.attrs['aria-expanded']==='false','external native close cleanup');
launch.click();check(!d.fire('keydown',{key:'ArrowDown',target:mode}).defaultPrevented,'native select arrow not captured');d.close();
const home=new El('dialog');home.id='ag-home-control';home.open=true;
let scope='scope-a',owner='account-a',picked=null,navigations=0;
const anchor=new El('a');Object.assign(anchor,{origin:'https://asuras.test',pathname:'/reportes/general',search:'',hash:'',username:'',password:'',target:''});anchor.dataset.agDestination='reporte-general';anchor.hasAttribute=()=>false;anchor.addEventListener('click',()=>navigations++);
const menu={id:'reporte-general',label:'Reporte general',aliases:[],strategy:'partial'};
window.AuroraNavigationRegistry.menuDestinations=()=>[menu];window.AuroraNavigationRegistry.resolve=()=>({path:'/reportes/general'});
document.querySelector=q=>q.includes('continuity-scope')?{content:scope}:q.includes('shell-account')?{content:owner}:q.includes('dialog[open]')?home:null;
document.querySelectorAll=q=>q.includes('dialog[open]')?[home]:[anchor];
const selector=window.AuroraGlobalSearch;
check(selector.openSelector(home,t=>picked=t)&&d.open&&home.open,'selector stacks above Home');
check(list.children[0].textContent.includes('Añadir'),'selector offers Añadir');
check(list.attrs.role==='group'&&list.attrs['aria-label']==='Resultados de búsqueda','accessible result group');
check(walk(d,e=>e.attrs.role==='status').attrs['aria-atomic']==='true','atomic announcements');
check(!d.fire('keydown',{key:'ArrowDown',target:close}).defaultPrevented,'close retains native keyboard');
check(!d.fire('keydown',{key:'ArrowDown',target:mode}).defaultPrevented,'select retains native keyboard with results');
check(!d.fire('keydown',{key:'Enter',target:input,isComposing:true}).defaultPrevented&&picked===null,'IME does not choose a result');
check(!d.fire('keydown',{key:'ArrowDown',target:input,shiftKey:true}).defaultPrevented,'modified input keys preserved');
check(d.fire('keydown',{key:'ArrowDown',target:input}).defaultPrevented&&document.activeElement===list.children[0],'input arrow focuses first result');
check(d.fire('keydown',{key:'ArrowUp',target:list.children[0]}).defaultPrevented&&document.activeElement===list.children[0],'result arrow remains in list');
list.children[0].click();check(picked==='nav:reporte-general'&&!d.open&&home.open&&navigations===0,'selection returns token without navigating');
picked=null;check(selector.openSelector(home,t=>picked=t),'selector reopens');d.fire('cancel');tick(210);check(!d.open&&picked===null&&home.open,'cancel preserves Home');
check(selector.openSelector(home,t=>picked=t),'selector before session change');owner='account-b';list.children[0].click();check(picked===null,'old session cannot select');selector.closeSelector();check(!d.open,'selector cleanup');
home.open=false;check(!selector.openSelector(home,t=>picked=t),'closed Home refused');
check(css.includes('ag-search-bar-in')&&css.includes('scale(1.015)'),'contained overshoot');
check(css.includes('ag-search-options-in')&&css.includes('--ag-search-stagger'),'staged reveal');
check(css.includes('ag-search-backdrop-out')&&css.includes('ag-search-bar-out'),'coordinated exit');
check(css.includes('prefers-reduced-motion:reduce')&&css.includes('animation:none!important'),'reduced motion CSS');
check(css.includes('background:transparent;box-shadow:none')&&css.includes('--ag-sense-chrome'),'independent glass surfaces');
check(js.includes('hide(false,true)')&&js.includes('fresh.control.click()'),'selection immediate guarded route retained');
check(js.includes('abort(); // Invalidate pending results')&&js.includes('d.open&&!closing&&generation===current'),'abort and stale result protection');
console.log(checks+' comprobaciones de Aurora Search Motion correctas (DOM y temporizadores simulados).');

