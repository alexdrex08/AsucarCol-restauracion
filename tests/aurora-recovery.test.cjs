/* Exercises real Aurora Core recovery with simulated DOM, sessionStorage and network. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {URL,URLSearchParams}=require('node:url');
const read=n=>fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js',n),'utf8');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const origin='https://asuras.test',base='/shop',rect={x:80,y:120,w:600,h:400};
const entry=(origin,kind,state,order)=>({origin,kind,state,rect,order,maximized:state==='open'});
function node(){
 return {dataset:{},attributes:[],children:[],hidden:false,style:{},addEventListener(){},setAttribute(){},getAttribute(){return null},hasAttribute(){return false},removeAttribute(){},append(...x){this.children.push(...x)},prepend(x){this.children.unshift(x)},remove(){},querySelector(){return null},querySelectorAll(){return []}};
}
function setup(saved,{changed=false,denied=false,mobile=false,pending=false,partial=false}={}){
 const scope='login-1',account='1:ADMIN',data=new Map([['asuras.continuity.v1',JSON.stringify({scope,account,windows:saved,spv:'5394000002790'})]]);
 if(pending){data.delete('asuras.continuity.v1');data.set('asuras.session-recovery.v1',JSON.stringify({scope:'old-login',account,created:Date.now(),windows:saved}));}
 const sessionStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const root=node();root.dataset.base=base+'/';const main=node();main.dataset.agView='inicio';
 const meta=s=>s.includes('continuity-scope')?{content:scope}:{content:account};
 const document={body:node(),getElementById:id=>id==='azoe-root'?root:null,querySelector:s=>s.startsWith('meta[')?meta(s):s.startsWith('#page-content-wrapper')?main:null,querySelectorAll:()=>[],createElement:node,importNode:x=>x,addEventListener(){},dispatchEvent(){}};
 const location={origin,href:origin+base+'/principal',pathname:base+'/principal',reload(){},assign(){},replace(){}};
 const history={state:null,replaceState(s){this.state=s},pushState(s){this.state=s}};
 const requests=[],windows=[],applied=[],events={},synced=[],notices=[];let invalidated=0,failSync=false;
 const docFor=url=>{
   const v=node();v.dataset.agView=url.includes('/marcaciones')?'marcaciones':'restauracion-detalle';
   return {querySelector:s=>s.includes('continuity-scope')?{content:changed?'login-2':scope}:s.startsWith('meta[')?{content:account}:null,querySelectorAll:s=>s.startsWith('#page-content-wrapper')?[v]:[]};
 };
 const fetch=async(url,opt)=>{requests.push({url,opt});if(failSync)throw Error('offline');const forbid=denied||partial&&url.endsWith('/restauraciones/1');return {ok:!forbid,status:forbid?403:200,redirected:false,url,headers:{get:()=> 'text/html'},text:async()=>url};};
 class DOMParser{parseFromString(url){return docFor(url);}}
 const ws={enabled:true,mountView(){},state:()=>windows,canSwitch:()=>true,originFor:k=>k,sectionState:()=>null,
   limits:()=>({openMax:mobile?1:3,dockMax:5}),snapshot:()=>windows.map(x=>x.entry),hasOrigin:key=>windows.some(x=>x.entry?.origin===key),syncOrigins:change=>[...new Set(windows.filter(x=>change.modulo==='restauraciones'&&change.restauraciones.includes(Number(x.entry.origin.split('/').at(-1)))||change.modulo==='marcaciones'&&x.entry.origin.includes('/marcaciones')).map(x=>x.entry.origin))],refreshOrigin(path,root){synced.push(path);return {updated:1,deferred:0}},openOrigin(k,kind){const id=k+':'+kind;windows.push({id,state:'open'});return {ok:true,id,title:kind}},
   recoverGeometry(id,e){const x=windows.find(x=>x.id===id);x.state=e.state;x.entry=e;applied.push(e);return true;},
   invalidate(){invalidated++;windows.length=0;}};
 const window={location,history,fetch,DOMParser,AuroraNotifications:{clear(){},strip(){},consume(){},show:(type,message)=>notices.push({type,message})},AuroraWorkspace:ws,AuroraConfirm:{hasDirty:()=>true},addEventListener(n,f){(events[n]||(events[n]=[])).push(f)},scrollX:0,scrollY:0};
 const context={window,document,sessionStorage,location,history,fetch,DOMParser,URL,URLSearchParams,AbortController,CustomEvent:class{},matchMedia:()=>({matches:true}),setTimeout,clearTimeout,Date};
 vm.runInNewContext(read('aurora-lifecycle.js'),context);vm.runInNewContext(read('aurora-continuity.js'),context);vm.runInNewContext(read('aurora-core.js'),context);
 return {window,requests,windows,applied,data,events,synced,notices,main,setFail:v=>failSync=v,get invalidated(){return invalidated}};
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
 const sync=setup([entry(base+'/restauraciones/1','guias','open',1),entry(base+'/restauraciones/2','guias','minimized',2),entry(base+'/marcaciones','registro','open',3)]);await flush();
 let previous=sync.requests.length;
 await sync.window.AuroraCore.liveSync({modulo:'restauraciones',restauraciones:[2]});
 check(sync.requests.length===previous+1&&sync.requests.at(-1).url.endsWith('/restauraciones/2'),'only affected origin fetched');
 check(sync.synced.join()===base+'/restauraciones/2','only affected origin applied');
 check(sync.windows.length===3&&sync.windows.some(x=>x.entry.origin.endsWith('/2')&&x.state==='minimized'),'window state retained');
 previous=sync.requests.length;await sync.window.AuroraCore.liveSync({modulo:'marcaciones',restauraciones:[]});check(sync.requests.length===previous+1&&sync.synced.at(-1)===base+'/marcaciones','commercial module sync');
 previous=sync.synced.length;sync.setFail(true);await sync.window.AuroraCore.liveSync({modulo:'restauraciones',restauraciones:[1]});check(sync.synced.length===previous,'network failure no replacement');
 const offer=setup([entry(base+'/restauraciones/1','guias','open',1),entry(base+'/marcaciones','registro','minimized',2)],{pending:true,partial:true});await flush();
 check(offer.requests.length===0&&offer.window.AuroraCore.recoveryOffer().total===2,'no pre-consent requests');
 const result=await offer.window.AuroraCore.decideRecovery(true);check(result.ok&&result.restored===1&&result.total===2,'partial permission recovery');check(offer.windows.length===1&&offer.windows[0].state==='minimized','dock retained after reauth');check(!offer.window.AuroraCore.recoveryOffer(),'offer consumed');check(!offer.window.AuroraContinuity.spv(),'no previous SPV');
 check(offer.notices.length===1&&offer.notices[0].type==='warning'&&offer.notices[0].message.includes('1 de 2'),'partial recovery one warning popup');
 check(!offer.main.children.some(n=>n.className==='ag-recovery-feedback'),'no inline result');
 const full=setup([entry(base+'/marcaciones','registro','minimized',1)],{pending:true});await flush();await full.window.AuroraCore.decideRecovery(true);
 check(full.notices.length===1&&full.notices[0].type==='success'&&full.notices[0].message.includes('1 de 1'),'complete recovery one success popup');
 check(!(await full.window.AuroraCore.decideRecovery(true)).ok&&full.notices.length===1,'no duplicate result after offer consumed');
 const skip=setup([entry(base+'/restauraciones/2','guias','open',1)],{pending:true});await flush();check((await skip.window.AuroraCore.decideRecovery(false)).discarded&&skip.requests.length===0,'discard does not fetch');check(!skip.window.AuroraCore.recoveryOffer(),'discard consumed');check(skip.notices.length===1&&skip.notices[0].type==='info','discard popup');
 console.log(checks+' comprobaciones de recuperación de Aurora Core correctas (DOM y red simulados).');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
