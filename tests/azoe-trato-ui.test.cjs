/* DOM and HTTP mocks; run node tests/azoe-trato-ui.test.cjs */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=n=>fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js',n),'utf8');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
class E{
 constructor(){this.children=[];this.dataset={};this.className='';this.classList={add(){},remove(){}};this.hidden=false;this.textContent='';this.value='';this.events={};}
 append(...x){for(const n of x){n.parent=this;this.children.push(n);}}replaceChildren(...x){this.children=[];this.append(...x);}remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this);}setAttribute(){}addEventListener(n,f){this.events[n]=f;}querySelectorAll(){return [];}focus(){}getBoundingClientRect(){return {};}
}
const make=(titulo,mensaje,opciones=[])=>({titulo,mensaje,datos:[],opciones,sugerencias:[],enlaces:[],pedirFecha:false});
function setup(initial={elegido:false,diferido:false,nombre:'Administrador General'},recovery=null){
 const ids=['azoe-root','azoe-panel','azoe-launch','azoe-log','azoe-form','azoe-question','azoe-date','azoe-date-row','azoe-status','azoe-suggestions','azoe-clear','azoe-close','azoe-date-toggle','submit'];
 const nodes=Object.fromEntries(ids.map(x=>[x,new E()])),get=id=>nodes[id];
 get('azoe-panel').hidden=true;get('azoe-root').dataset={endpoint:'/azoe',base:'/'};get('azoe-form').querySelector=()=>get('submit');
 const listeners={};const document={getElementById:get,createElement:()=>new E(),addEventListener(n,f){(listeners[n]??=[]).push(f)},body:new E()};
 let decision=null;
 const window={AuroraCore:{recoveryOffer:()=>recovery,async decideRecovery(restore){decision=restore;recovery=null;return {ok:true,discarded:!restore,message:restore?'2 de 2 ventanas recuperadas.':'Comenzaremos con un espacio limpio.'};}},AzoeRemote:{async handle(){return null},reset(){},clearPending(){},rememberRecord(){}}};
 vm.runInNewContext(src('azoe-trato.js'),{window});
 let trato={...initial},writes=[],queries=[],next=null;
 const welcome=()=>({bienvenida:make('¡Hola, '+trato.nombre+'!','¿En qué trabajamos hoy?'),historial:[]});
 const fetch=async(url,opt)=>{
   let body;
   if(url.endsWith('/trato')){const q=JSON.parse(opt.body);writes.push(q);if(q.modo==='later')trato={...trato,diferido:true};else trato={elegido:true,diferido:false,nombre:q.modo==='system'?'Administrador General':q.alias};body=trato;}
   else if(url.endsWith('/limpiar'))body=welcome();
   else if(opt?.method==='POST'){queries.push(JSON.parse(opt.body).pregunta);body=next||make('Respuesta','Consulta resuelta');next=null;}
   else body={csrf:'token',csrfHeader:'X-CSRF-TOKEN',conversacion:welcome(),trato};
   return {ok:true,headers:{get:()=> 'application/json'},json:async()=>body};
 };
 vm.runInNewContext(src('azoe.js'),{window,document,fetch,requestAnimationFrame:f=>f()});
 async function send(q){get('azoe-question').value=q;get('azoe-form').events.submit({preventDefault(){}});for(let i=0;i<60;i++)await Promise.resolve();}
 const titles=()=>get('azoe-log').children.map(x=>x.children[0]?.textContent||'');
 return {send,titles,writes,queries,get,resolveExternally(){recovery=null;for(const f of listeners['aurora:recovery-resolved']||[])f();},get decision(){return decision;},next:r=>next=r,open:()=>get('azoe-launch').events.click(),clear:()=>get('azoe-clear').events.click(),get trato(){return trato;}};
}
async function run(){
 const t=setup();await t.open();check(!t.titles().includes('Personalicemos nuestras conversaciones'),'no prompt on open');
 await t.send('¿Cuánto vendí hoy?');check(t.titles().includes('Personalicemos nuestras conversaciones'),'prompt after first response');check(t.queries.length===1,'initial query answered');
 await t.send('Tivo');check(t.writes[0].modo==='alias'&&t.writes[0].alias==='Tivo','direct alias');check(t.titles().includes('¡Perfecto, Tivo!'),'personalized confirmation');check(t.queries.length===1,'alias not business query');
 await t.send('llamame de ota forma');check(t.titles().includes('¿Cómo te llamo?'),'change prompt');await t.send('Alex');check(t.trato.nombre==='Alex','new alias');
 await t.send('mejor dime Tivo');check(t.trato.nombre==='Tivo','explicit update');await t.clear();check(t.titles()[0]==='¡Hola, Tivo!','clear retains alias');await t.send('hola');check(!t.titles().includes('Personalicemos nuestras conversaciones'),'no new prompt');
 await t.send('Usuario del sistema');check(t.trato.nombre==='Administrador General','system name restored');
 const d=setup();await d.open();await d.send('hola');await d.send('Preguntarme después');check(d.trato.diferido&&!d.trato.elegido,'defer without permanent choice');await d.send('hola');check(d.titles().filter(x=>x==='Personalicemos nuestras conversaciones').length===1,'no repeat in session');
 const defer=setup(d.trato);await defer.open();await defer.send('hola');check(!defer.titles().includes('Personalicemos nuestras conversaciones'),'deferred across page reload');
 const relog=setup({...d.trato,diferido:false});await relog.open();await relog.send('hola');check(relog.titles().includes('Personalicemos nuestras conversaciones'),'ask at new login');
 const saved=setup(t.trato);await saved.open();await saved.send('hola');check(!saved.titles().includes('Personalicemos nuestras conversaciones'),'chosen preference at login');
 const op=setup();await op.open();op.next(make('Operación · confirmar','Confirma',[{numero:1,etiqueta:'Confirmar',valor:'confirmar 0123456789abcdef0123456789abcdef'}]));await op.send('Cambiar estado SPV 2790');check(!op.titles().includes('Personalicemos nuestras conversaciones'),'no prompt during operation');
 await op.send('llámame Tivo');check(op.writes.length===0&&op.queries.length===1&&op.titles().includes('Terminemos primero'),'explicit alias blocked during operation');
 const q=setup();await q.open();await q.send('hola');await q.send('por favor abre su historial');check(q.writes.length===0&&q.queries.length===2,'business language not alias');
 const r=setup({elegido:true,diferido:false,nombre:'Tivo'},{open:1,minimized:1,total:2});await r.open();
 check(r.titles().includes('¡Bienvenido de nuevo, Tivo!'),'personalized recovery offer');
 const card=r.get('azoe-log').children.at(-1);check(card.children[1].textContent.includes('1 ventana(s) abierta(s) y 1 minimizada(s)'),'counts');
 await card.children[2].children[0].onclick();check(r.decision===true&&r.queries.length===0,'recover action does not submit business query');
 check(!r.get('azoe-log').children.includes(card),'result no longer inserted in chat; Core owns popup');
 await r.clear();check(!r.titles().includes('¡Bienvenido de nuevo, Tivo!'),'no repeated offer');
 const external=setup({elegido:true,diferido:false,nombre:'Tivo'},{open:1,minimized:1,total:2});await external.open();
 const externalCard=external.get('azoe-log').children.at(-1);external.resolveExternally();
 check(!external.get('azoe-log').children.includes(externalCard),'page recovery also removes chat consent card');
 external.resolveExternally();check(!external.titles().includes('¡Bienvenido de nuevo, Tivo!'),'event is idempotent');
 const skip=setup({elegido:true,diferido:false,nombre:'Tivo'},{open:1,minimized:0,total:1});await skip.open();const sc=skip.get('azoe-log').children.at(-1);
 await sc.children[2].children[1].onclick();check(skip.decision===false&&skip.queries.length===0,'discard without query');
 const opRecovery=setup({elegido:true,diferido:false,nombre:'Tivo'},{open:1,minimized:0,total:1});await opRecovery.open();const oc=opRecovery.get('azoe-log').children.at(-1);
 opRecovery.next(make('Operación · confirmar','Confirma',[{numero:1,etiqueta:'Confirmar',valor:'confirmar 0123456789abcdef0123456789abcdef'}]));await opRecovery.send('Cambiar estado SPV 2790');await oc.children[2].children[0].onclick();check(opRecovery.decision===null,'recovery cannot interrupt pending operation');
 console.log(checks+' comprobaciones de diálogo de trato correctas (DOM y HTTP simulados).');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
