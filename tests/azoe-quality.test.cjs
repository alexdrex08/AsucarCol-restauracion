/* P4: fail closed on stale references and revoked sessions, even if a request ignores abort. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=name=>fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/'+name+'.js'),'utf8');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const deferred=()=>{let resolve;const promise=new Promise(r=>resolve=r);return {promise,resolve};};
const flush=async()=>{for(let i=0;i<50;i++)await Promise.resolve();};
const reply=(titulo,mensaje='Respuesta',extra={})=>({titulo,mensaje,datos:[],opciones:[],sugerencias:[],enlaces:[],pedirFecha:false,...extra});
const response=(data,status=200)=>({ok:status===200,status,redirected:false,headers:{get:()=> 'application/json'},json:async()=>data});
class El{
 constructor(){this.children=[];this.dataset={};this.className='';this.classList={add(){},remove(){}};this.hidden=false;this.textContent='';this.value='';this.events={};}
 append(...n){this.children.push(...n);} replaceChildren(...n){this.children=n;}
 setAttribute(){} addEventListener(n,f){this.events[n]=f;} querySelectorAll(){return [];} focus(){}
 getBoundingClientRect(){return {};} get childElementCount(){return this.children.length;}
}
function fixture(){
 const nodes=Object.fromEntries('root panel launch log form question date date-row status suggestions clear close date-toggle'.split(' ').map(name=>['azoe-'+name,new El()]));
 const $=k=>nodes['azoe-'+k];
 const submit=new El();$('form').querySelector=()=>submit;$('panel').hidden=true;$('root').dataset={endpoint:'/azoe',base:'/'};
 let scope='login-1',revoked=false,fetchNext=null,signal=null,requests=0,remote=null,events=[],listeners=new Map(),storage=new Map();
 const document={getElementById:id=>nodes[id],createElement:()=>new El(),querySelector:s=>({content:s.includes('scope')?scope:s.includes('account')?'1:USER':''}),addEventListener(n,f){listeners.set(n,[...(listeners.get(n)||[]),f]);},dispatchEvent(e){events.push(e.type);for(const fn of listeners.get(e.type)||[])fn(e);},body:new El()};
 const window={AzoeWorkspace:{reset(){},handle(){return null}},AzoeNavigation:{reset(){},handle(){return null}},AzoeRemote:{reset(){},clearPending(){},context(){return {}},async handle(){return remote?remote.promise:null;}}};
 const ctx={window,document,AbortController,requestAnimationFrame:f=>f(),CustomEvent:class{constructor(type,opt){this.type=type;this.detail=opt?.detail}},sessionStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},fetch:async(url,opts)=>{requests++;signal=opts.signal;if(fetchNext){const next=fetchNext;fetchNext=null;return next();}return response({csrf:'token',csrfHeader:'X-CSRF-TOKEN',conversacion:{bienvenida:reply('Azoe'),historial:[]}});}};
 vm.runInNewContext(src('aurora-continuity'),ctx);
 vm.runInNewContext(src('azoe'),ctx);
 return {$,submit,window,events,requests:()=>requests,signal:()=>signal,setScope:s=>{scope=s;},next:fn=>{fetchNext=fn;},delayRemote:d=>{remote=d;},open:async()=>{$('launch').events.click();await flush();},send:async q=>{$('question').value=q;$('form').events.submit({preventDefault(){}});await flush();},revoke:()=>window.AuroraContinuity.invalidate()};
}
async function ui(){
 let f=fixture();await f.open();
 check(f.$('log').children.length===1,'active session loads');
 f.window.AuroraContinuity.setSpv('5394000002947');
 f.next(()=>response(reply('Operación · confirmar','Confirma',{opciones:[{numero:1,etiqueta:'Confirmar',valor:'confirmar 0123456789abcdef0123456789abcdef'}]})));
 await f.send('cambia estado a garantía');
 const old=f.$('log').children.at(-1).children.find(e=>e.className==='azoe-choices').children[0];
 f.$('question').value='borrador';f.$('date').value='2026-12-23';f.revoke();f.revoke();
 check(f.$('log').children.length===0&&f.$('suggestions').children.length===0,'purges displayed data');
 check(f.$('panel').hidden&&f.$('launch').disabled&&f.submit.disabled&&f.$('question').disabled,'revoked UI cannot reopen');
 check(!f.$('question').value&&!f.$('date').value,'clears inputs');
 check(f.window.AuroraContinuity.isRevoked()&&f.window.AuroraContinuity.spv()===null&&!f.window.AuroraContinuity.setSpv('5394000002947'),'continuity refuses stale storage');
 check(f.events.filter(x=>x==='aurora:layout-session-revoked').length===1,'idempotent revoke');
 let count=f.requests();await old.onclick();await f.send('confirmar');await f.open();
 check(f.requests()===count,'old confirmation and launch send nothing');
 for(const phase of ['fetch','json']){
  f=fixture();await f.open();const d=deferred(),late=reply('Estado actualizado','DATO TARDÍO',{cambio:{modulo:'restauraciones',restauraciones:[1]}});
  f.next(()=>phase==='fetch'?d.promise:{...response(null),json:()=>d.promise});
  await f.send('consulta');const sig=f.signal();f.revoke();
  check(sig.aborted,'in-flight '+phase+' aborted');
  d.resolve(phase==='fetch'?response(late):late);await flush();
  check(!f.$('log').children.length&&!f.events.includes('aurora:data-changed')&&f.submit.disabled,'late '+phase+' discarded');
 }
 f=fixture();await f.open();const remote=deferred();f.delayRemote(remote);await f.send('abre su historial');f.revoke();remote.resolve(reply('Azoe · Workspace','Ventana abierta'));await flush();
 check(!f.$('log').children.length,'late remote reply discarded');
 for(const code of [401,403]){
  f=fixture();await f.open();f.next(()=>response(null,code));await f.send('consulta');
  check(f.window.AuroraContinuity.isRevoked()&&f.$('launch').disabled&&f.$('log').children.length===0,'HTTP '+code+' revokes');
 }
 f=fixture();const delayed=deferred();f.next(()=>delayed.promise);await f.open();f.setScope('login-2');delayed.resolve(response({csrf:'old',conversacion:{bienvenida:reply('Old'),historial:[]}}));await flush();
 check(f.$('panel').hidden&&f.$('launch').disabled&&!f.$('log').children.length,'scope changes during initial load');
}
async function remote(){
 const rows=[{id:1,spv:'5394000002947'},{id:2,spv:'5394000002803'},{id:3,spv:'1234000002803'}];let now=0,scope='a',revoked=false,calls=[],next=null;
 const window={AuroraContinuity:{scope:()=>scope,isRevoked:()=>revoked,setSpv(){},invalidate(){revoked=true;}},AuroraWorkspace:{enabled:true},AuroraCore:{enabled:true,async openRemote(p,k){calls.push([p,k]);return {ok:true,id:k}}}};
 vm.runInNewContext(src('azoe-remote'),{window,Date:{now:()=>now},encodeURIComponent,fetch:async u=>{if(next){const n=next;next=null;return n();}return response({coincidencias:rows.filter(x=>x.spv.endsWith(u.split('codigo=')[1]))});}});
 const a=window.AzoeRemote,q=s=>a.handle(s,'/');a.rememberRecord(rows[0].spv);
 await q('abre historial del SPV 9999');await q('cancelar');
 let n=calls.length;const r=await q('abre su historial');check(calls.length===n&&r.mensaje.includes('SPV'),'failed lookup never opens previous SPV');
 await q('abre historial del SPV 2803');now+=300001;await q('Elegir SPV '+rows[1].spv);
 check(calls.length===n&&a.context().writeBlocked,'expired record selection cannot open');
 await q('abre historial del SPV 2803');next=()=>response({coincidencias:[]});await q('Elegir SPV '+rows[1].spv);
 check(calls.length===n&&a.context().writeBlocked,'selected record is checked again');
 await q('abre historial del SPV 2803');await q('Elegir SPV '+rows[1].spv);
 check(calls.length===n+1&&a.context().record===rows[1].spv&&!a.context().writeBlocked,'current valid selection restores context');
 n=calls.length;let d=deferred();next=()=>d.promise;let task=q('abre historial del SPV 2947');await flush();a.reset();d.resolve(response({coincidencias:[rows[0]]}));await task;
 check(calls.length===n&&a.context().record===null,'reset discards delayed lookup');
 d=deferred();next=()=>d.promise;task=q('abre historial del SPV 2947');await flush();scope='b';d.resolve(response({coincidencias:[rows[0]]}));await task;
 check(calls.length===n&&a.context().record===null&&a.context().writeBlocked,'changed login scope discards delayed lookup');
 await q('abre historial del SPV 2947');check(calls.length===n,'old document remains blocked after scope change');
}
(async()=>{await ui();await remote();console.log(checks+' comprobaciones Azoe Quality correctas (DOM, sesión y red simulados).');})().catch(e=>{console.error(e);process.exitCode=1;});
