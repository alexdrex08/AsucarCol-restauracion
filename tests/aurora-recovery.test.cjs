/* Exercises real Aurora Core recovery with simulated DOM, sessionStorage and network. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {URL,URLSearchParams}=require('node:url');
const read=n=>fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js',n),'utf8');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const origin='https://asuras.test',base='/shop',rect={x:80,y:120,w:600,h:400};
const entry=(origin,kind,state,order)=>({origin,kind,state,rect,order,maximized:state==='open'});
function node(){
 return {dataset:{},attributes:[],children:[],hidden:false,style:{},setAttribute(){},getAttribute(){return null},hasAttribute(){return false},removeAttribute(){},append(...x){this.children.push(...x)},prepend(x){this.children.unshift(x)},remove(){},querySelector(){return null},querySelectorAll(){return []}};
}
function setup(saved,{changed=false,denied=false,mobile=false}={}){
 const scope='login-1',account='1:ADMIN',data=new Map([['asuras.continuity.v1',JSON.stringify({scope,account,windows:saved,spv:'5394000002790'})]]);
 const sessionStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const root=node();root.dataset.base=base+'/';const main=node();main.dataset.agView='inicio';
 const meta=s=>s.includes('continuity-scope')?{content:scope}:{content:account};
 const document={body:node(),getElementById:id=>id==='azoe-root'?root:null,querySelector:s=>s.startsWith('meta[')?meta(s):s.startsWith('#page-content-wrapper')?main:null,querySelectorAll:()=>[],createElement:node,importNode:x=>x,addEventListener(){}};
 const location={origin,href:origin+base+'/principal',pathname:base+'/principal',reload(){},assign(){},replace(){}};
 const history={state:null,replaceState(s){this.state=s},pushState(s){this.state=s}};
 const requests=[],windows=[],applied=[],events={};let invalidated=0;
 const docFor=url=>{
   const v=node();v.dataset.agView=url.includes('/marcaciones')?'marcaciones':'restauracion-detalle';
   return {querySelector:s=>s.includes('continuity-scope')?{content:changed?'login-2':scope}:s.startsWith('meta[')?{content:account}:null,querySelectorAll:s=>s.startsWith('#page-content-wrapper')?[v]:[]};
 };
 const fetch=async(url,opt)=>{requests.push({url,opt});return {ok:!denied,status:denied?403:200,redirected:false,url,headers:{get:()=> 'text/html'},text:async()=>url};};
 class DOMParser{parseFromString(url){return docFor(url);}}
 const ws={enabled:true,mountView(){},state:()=>windows,canSwitch:()=>true,originFor:k=>k,sectionState:()=>null,
   limits:()=>({openMax:mobile?1:3,dockMax:5}),snapshot:()=>windows.map(x=>x.entry),openOrigin(k,kind){const id=k+':'+kind;windows.push({id,state:'open'});return {ok:true,id,title:kind}},
   recoverGeometry(id,e){const x=windows.find(x=>x.id===id);x.state=e.state;x.entry=e;applied.push(e);return true;},
   invalidate(){invalidated++;windows.length=0;}};
 const window={location,history,fetch,DOMParser,AuroraWorkspace:ws,addEventListener(n,f){(events[n]||(events[n]=[])).push(f)},scrollX:0,scrollY:0};
 const context={window,document,sessionStorage,location,history,fetch,DOMParser,URL,URLSearchParams,AbortController,CustomEvent:class{},matchMedia:()=>({matches:true}),setTimeout,clearTimeout,Date};
 vm.runInNewContext(read('aurora-continuity.js'),context);vm.runInNewContext(read('aurora-core.js'),context);
 return {window,requests,windows,applied,data,events,get invalidated(){return invalidated}};
}
async function flush(){for(let i=0;i<100;i++)await Promise.resolve();}
async function run(){
 const saved=[entry(base+'/restauraciones/1','guias','minimized',1),entry(base+'/marcaciones','registro','open',2),entry(base+'/logout','guias','open',3)];
 const t=setup(saved);await flush();check(t.window.AuroraCore.enabled,'core enabled');
 check(t.requests.length===2&&t.requests.every(x=>x.opt.method==='GET'&&x.opt.cache==='no-store'),'only allowlisted read GETs');
 check(t.applied.length===2&&t.applied[0].state==='minimized'&&t.applied[1].state==='open','dock then open');
 check(t.applied[1].rect.w===600&&t.applied[1].maximized,'geometry sent to workspace');
 check(t.windows.length===2&&!t.window.AuroraCore.diagnostics().recovering,'recovery complete');
 for(const f of t.events.pagehide||[])f({});check(t.window.AuroraContinuity.readWindows().length===2,'snapshot updates after recovery');
 const bad=setup(saved,{changed:true});await flush();check(bad.invalidated===1&&!bad.applied.length&&!bad.data.size,'different session rejected');
 const no=setup(saved,{denied:true});await flush();check(no.invalidated===1&&!no.applied.length,'server denied rejected');
 const mob=setup([entry(base+'/restauraciones/1','guias','open',1),entry(base+'/restauraciones/2','guias','open',2)],{mobile:true});await flush();check(mob.applied.length===2&&mob.applied[0].state==='minimized'&&mob.applied[1].state==='open','mobile capacity respected');
 console.log(checks+' comprobaciones de recuperación de Aurora Core correctas (DOM y red simulados).');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
