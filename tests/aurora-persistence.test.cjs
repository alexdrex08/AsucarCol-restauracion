/* DOM mock: node tests/aurora-persistence.test.cjs
   Exercises the real registry lifecycle; not a browser test. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/aurora-workspace.js'),'utf8');
let n=0;const check=(v,m)=>{assert.ok(v,m);n++;};
class E{
 constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.parentElement=null;this.dataset={};this.style={};this.attrs={};this.hidden=false;this.scrollTop=0;this.method='post';this.values=[];const c=new Set();this.classList={add:(...v)=>v.forEach(x=>c.add(x)),remove:(...v)=>v.forEach(x=>c.delete(x)),contains:x=>c.has(x),toggle:(x,b)=>b?c.add(x):c.delete(x)};}
 get isConnected(){return this.tagName==='BODY'||!!this.parentElement?.isConnected;}
 get childElementCount(){return this.children.length;}
 append(...els){for(const e of els){e.remove();this.children.push(e);e.parentElement=this;}}
 remove(){if(this.parentElement){const i=this.parentElement.children.indexOf(this);if(i>=0)this.parentElement.children.splice(i,1);}this.parentElement=null;}
 before(...els){const p=this.parentElement;for(const e of els){e.remove();const i=p.children.indexOf(this);p.children.splice(i,0,e);e.parentElement=p;}}
 after(...els){const p=this.parentElement;let i=p.children.indexOf(this)+1;for(const e of els){e.remove();p.children.splice(i++,0,e);e.parentElement=p;}}
 replaceWith(e){this.before(e);this.remove();}
 setAttribute(k,v){this.attrs[k]=String(v);}getAttribute(k){return this.attrs[k]||null;}
 matches(s){return s==='form'?this.tagName==='FORM':s==='[data-ag-window]'?!!this.dataset.agWindow:s==='[data-ag-window-status]'?this.dataset.agWindowStatus!==undefined:false;}
 querySelectorAll(s){const a=[];for(const x of this.children){if(x.matches(s))a.push(x);a.push(...x.querySelectorAll(s));}return a;}
 querySelector(s){return this.querySelectorAll(s)[0]||null;}
 contains(el){return el===this||this.children.some(x=>x.contains(el));}
 getBoundingClientRect(){return {left:0,top:0,right:300,bottom:200,width:300,height:200};}
 addEventListener(){}focus(){}scrollIntoView(){}
}
class Details extends E{}
class FD{constructor(f){this.values=f.values;}[Symbol.iterator](){return this.values[Symbol.iterator]();}}
const body=new E('body'),doc={body,documentElement:{clientWidth:1200},querySelector:s=>s==='main'?body.children.find(x=>x.tagName==='MAIN')||null:null,createElement:t=>new E(t),createComment:()=>new E('#comment'),addEventListener(){},dispatchEvent(){},activeElement:body};
function view(kind,label,kinds){const root=new E('main');root.dataset={agView:kind,agLabel:label};for(const k of kinds){const node=new E();node.dataset={agWindow:k,agTitle:k};if(k==='registro'){const f=new E('form');f.values=[['cantidadA','']];node.append(f);}root.append(node);}return root;}
const marc=view('marcaciones','Marcaciones',['registro','historial']);body.append(marc);
let reduced=true;const births=[];const loc={pathname:'/app/marcaciones',search:''},w={AG_WORKSPACE:true,addEventListener(){},AuroraConfirm:{registerDirty(){}},visualViewport:{width:1200,height:800,addEventListener(){}}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/aurora-lifecycle.js'),'utf8'),{window:w});
w.AuroraMotion={bubbleIn(el,reduce){if(reduce)return null;const entry={el,cancelled:false,cancel(){this.cancelled=true}};births.push(entry);return entry;}};
vm.runInNewContext(source,{window:w,document:doc,location:loc,innerHeight:800,FormData:FD,HTMLDetailsElement:Details,CustomEvent:class{},matchMedia:()=>({matches:reduced}),setTimeout:()=>0,clearTimeout(){},requestAnimationFrame:()=>0});
const a=w.AuroraWorkspace,reg=marc.querySelectorAll('[data-ag-window]').find(x=>x.dataset.agWindow==='registro'),f=reg.querySelector('form');
check(a.open('registro'),'open initial form');f.values=[['cantidadA','17']];check(a.hasWork(),'dirty/open work');
const r1=view('restauracion-detalle','SPV 1111',['guias','historial-restauracion']);a.suspend(marc);marc.replaceWith(r1);a.mountView(r1,'/app/restauraciones/1');
check(reg.isConnected&&a.state().some(x=>x.id==='registro'&&x.remote&&x.state==='open'),'same form alive across modules');
check(a.open('rest-1:guias'),'first SPV');const first=r1.querySelectorAll('[data-ag-window]').find(x=>x.dataset.agWindow==='guias'); // now moved to shell
check(a.minimize('rest-1:guias'),'minimize remote candidate');
const r2=view('restauracion-detalle','SPV 2222',['guias']);a.suspend(r1);r1.replaceWith(r2);a.mountView(r2,'/app/restauraciones/2');
check(a.open('rest-2:guias'),'second SPV no collision');
check(a.state().some(x=>x.id==='rest-1:guias'&&x.state==='minimized')&&a.state().some(x=>x.id==='rest-2:guias'&&x.state==='open'),'distinct record identities');
check(a.canSwitch('/app/marcaciones')&&!a.canSwitch('/app/marcaciones?periodo=2026-11'),'protect conflicting period');
check(a.close('rest-2:guias'),'close current');a.markStale();
check(a.state().find(x=>x.id==='registro').stale,'mark stale on write');
const fresh=view('marcaciones','Marcaciones',['registro','historial']);a.suspend(r2);r2.replaceWith(fresh);check(a.canRebind(fresh,'/app/marcaciones'),'compatible rebind');a.mountView(fresh,'/app/marcaciones');
check(reg.isConnected&&f.values[0][1]==='17','preserve original draft');
check(fresh.querySelectorAll('[data-ag-window]').filter(x=>x.dataset.agWindow==='registro').length===0,'no duplicate static form');
check(a.close('registro'),'return original form to new origin');check(fresh.contains(reg)&&reg.querySelector('form')===f,'reattach exact form node');
const r1new=view('restauracion-detalle','SPV 1111',['guias','historial-restauracion']);a.suspend(fresh);fresh.replaceWith(r1new);a.mountView(r1new,'/app/restauraciones/1');
check(a.state().find(x=>x.id==='rest-1:guias').stale===false,'read-only refreshed on origin');
check(a.open('rest-1:guias'),'restore from dock');check(a.close('rest-1:guias'),'close');
check(a.state().some(x=>x.id==='registro'&&x.remote&&x.state==='static'),'parked dirty draft remains accessible');
check(a.diagnostics().retained===1,'clean origins released');
const missing=view('marcaciones','Marcaciones',['historial']);check(!a.canRebind(missing,'/app/marcaciones'),'missing form section rejected');
a.invalidate();check(a.state().length===0&&!a.hasWork()&&a.diagnostics().trackedForms===0,'clear retained data on identity change');
// Azoe can import a detached origin without changing the current view.
a.mountView(r1new,'/app/restauraciones/1');
const actual=doc.querySelector('main');
const external=view('marcaciones','Marcaciones',['registro','historial']);
const remoteForm=external.querySelector('form');
reduced=false;const opened=a.openOrigin('/app/marcaciones','registro',external);
check(opened.ok&&opened.id==='registro'&&remoteForm.isConnected,'open detached origin');check(births.length===1,'remote opening runs bubble once');
check(doc.querySelector('main')===actual&&a.state().find(x=>x.id==='registro').remote,'active view unchanged');
remoteForm.values=[['cantidadA','29']];
check(a.openOrigin('/app/marcaciones','historial').ok,'reuse retained detached origin');check(births.length===2,'new section from retained origin runs bubble');
check(a.openOrigin('/app/marcaciones','registro').ok&&a.state().filter(x=>x.id==='registro').length===1,'no duplicate remote window');check(births.length===2,'already open does not run bubble again');
check(a.openOrigin('/app/restauraciones/2','guias',view('restauracion-detalle','SPV 2222',['guias'])).ok,'remote second record');
const denied=a.openOrigin('/app/restauraciones/3','guias',view('restauracion-detalle','SPV 3333',['guias']));
check(!denied.ok&&!a.hasOrigin('/app/restauraciones/3'),'capacity before registering origin');
check(a.minimize('rest-2:guias'),'minimize remote');check(births.length===3&&births[2].cancelled,'minimizing cancels entry motion');
check(a.close('historial'),'close remote read-only');
check(a.canRebind(view('marcaciones','Marcaciones',['registro','historial']),'/app/marcaciones'),'rebind remote origin');
const reopened=view('marcaciones','Marcaciones',['registro','historial']);a.suspend(r1new);r1new.replaceWith(reopened);a.mountView(reopened,'/app/marcaciones');
check(remoteForm.isConnected&&remoteForm.values[0][1]==='29','remote draft survives navigating to origin');
check(a.state().find(x=>x.id==='registro').remote===false,'remote becomes current');
a.invalidate();check(a.state().length===0,'revoke remote records');
 // Live Sync: targeted refresh while window shells and dirty drafts remain intact.
 a.invalidate();a.mountView(r1new,'/app/restauraciones/1');
 const live1=a.openOrigin('/app/restauraciones/1','guias');check(live1.ok,'live first record');
 const other=view('restauracion-detalle','SPV 2222',['guias']);const live2=a.openOrigin('/app/restauraciones/2','guias',other);check(live2.ok,'live second record');
 a.minimize(live1.id,false);a.markStale({detail:{change:{modulo:'restauraciones',restauraciones:[1]}}});
 check(a.state().find(x=>x.id===live1.id).stale&&!a.state().find(x=>x.id===live2.id).stale,'targeted stale');
 check(a.syncOrigins({modulo:'restauraciones',restauraciones:[1]}).join()==='/app/restauraciones/1','targeted origin list');
 const before=a.snapshot().find(x=>x.origin==='/app/restauraciones/1');
 const newView=view('restauracion-detalle','SPV 1111',['guias','historial-restauracion']);
 check(a.refreshOrigin('/app/restauraciones/1',newView).updated===2,'refresh window and static section');
 const after=a.snapshot().find(x=>x.origin==='/app/restauraciones/1');
 check(after.state==='minimized'&&JSON.stringify(after.rect)===JSON.stringify(before.rect),'dock and geometry retained');
 check(!a.state().find(x=>x.id===live1.id).stale,'fresh badge');
 a.close(live2.id,false);const formRoot=view('marcaciones','Marcaciones',['registro','historial']);
 const fm=formRoot.querySelector('form');check(a.openOrigin('/app/marcaciones','registro',formRoot).ok,'open sync form');
 fm.values=[['cantidadA','99']];a.markStale({detail:{change:{modulo:'marcaciones',restauraciones:[]}}});
 const fnew=view('marcaciones','Marcaciones',['registro','historial']);
 check(a.refreshOrigin('/app/marcaciones',fnew).deferred===1,'dirty form deferred');
 check(fm.isConnected&&fm.values[0][1]==='99'&&a.state().find(x=>x.id==='registro').stale,'draft retained and stale');
 a.invalidate();a.mountView(r1new,'/app/restauraciones/1');
 const beforeQuiet=births.length;check(a.openOrigin('/app/marcaciones','registro',view('marcaciones','Marcaciones',['registro']),true).ok,'quiet recovery open');
 check(births.length===beforeQuiet,'session recovery suppresses bubble');
 check(a.minimize('registro',false)&&a.open('registro',false),'restore from dock');
 check(births.length===beforeQuiet,'dock restore does not use bubble');
 console.log(n+' comprobaciones de persistencia correctas (DOM simulado).');
