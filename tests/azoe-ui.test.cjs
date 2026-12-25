/* Run: node tests/azoe-ui.test.cjs */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/azoe.js'),'utf8');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
class Element{
 constructor(){this.children=[];this.dataset={};this.className='';this.classList={add(){},remove(){}};this.hidden=false;this.textContent='';this.value='';this.events={};}
 get childElementCount(){return this.children.length;}
 append(...nodes){this.children.push(...nodes);}
 replaceChildren(...nodes){this.children=nodes;}
 setAttribute(){}
 addEventListener(name,fn){this.events[name]=fn;}
 querySelectorAll(){return [];}
 focus(){}
 getBoundingClientRect(){return {};}
}
const ids=['azoe-root','azoe-panel','azoe-launch','azoe-log','azoe-form','azoe-question','azoe-date','azoe-date-row','azoe-status','azoe-suggestions','azoe-clear','azoe-close','azoe-date-toggle','submit'];
const nodes=Object.fromEntries(ids.map(x=>[x,new Element()]));
const $=id=>nodes[id];
$('azoe-panel').hidden=true;$('azoe-date-row').hidden=true;$('azoe-root').dataset={endpoint:'/azoe',base:'/'};
$('azoe-form').querySelector=()=>$('submit');
const document={getElementById:$,createElement:()=>new Element(),addEventListener(){},dispatchEvent(e){events.push(e)},body:new Element()};
let record=null,fail=false,requests=0,blocked=false,lastBody=null,events=[],remoteCalls=0,localCalls=0,next=null;
const window={AzoeWorkspace:{reset(){},handle(){localCalls++;return null}},AzoeRemote:{async handle(){remoteCalls++;return null},reset(){record=null;blocked=false},clearPending(){},rememberRecord(spv){record=spv;blocked=false},blockWrites(){blocked=true},context(){return {record,writeBlocked:blocked}}}};
const make=(titulo,mensaje,datos=[])=>({titulo,mensaje,datos,opciones:[],sugerencias:[],enlaces:[],pedirFecha:false});
const welcome={bienvenida:make('Azoe','Bienvenido'),historial:[]};
const response=async(url,options)=>{
 if(options?.method==='POST'&&url==='/azoe'){requests++;lastBody=JSON.parse(options.body);if(fail)throw Error('network');return {ok:true,headers:{get:()=> 'application/json'},json:async()=>next?(typeof next==="function"?next():next):lastBody.pregunta==='confirmar 0123456789abcdef0123456789abcdef'?{...make('Estado actualizado','Guardado'),cambio:{modulo:'restauraciones',restauraciones:[2]}}:lastBody.pregunta==='ubica SPV 9999'?make('SPV no encontrado','No encontrado'):lastBody.pregunta==='cambia estado a tienda'?make('Operación no ejecutada','Prueba'):make('Restauración 5394000002790','Encontrada',[{etiqueta:'SPV',valor:'5394000002790'}])};}
 return {ok:true,headers:{get:()=> 'application/json'},json:async()=>url.endsWith('/limpiar')?welcome:{csrf:'token',csrfHeader:'X-CSRF-TOKEN',conversacion:welcome}};
};
vm.runInNewContext(src,{window,document,fetch:response,requestAnimationFrame:f=>f(),CustomEvent:class{constructor(type,opt){this.type=type;this.detail=opt.detail}}});
async function flush(){for(let i=0;i<40;i++)await Promise.resolve();}
async function send(q){$('azoe-question').value=q;$('azoe-form').events.submit({preventDefault(){}});await flush();}
async function run(){
 await $('azoe-launch').events.click();check($('azoe-log').children.length===1,'welcome');
 await send('SPV 2790');check(record==='5394000002790','server response anchors SPV');
 fail=true;await send('cambiar estado SPV 2790');
 const error=$('azoe-log').children.at(-1);
 check(error.className.includes('azoe-reply-error'),'error inside conversation');
 check(error.children[0].textContent.includes('no se pudo comprobar'),'error title');
 check(error.children[1].textContent.includes('verifica el registro'),'unknown operation warning');
 check($('azoe-status').textContent==='','empty progress outside composer');
 check(requests===2,'no automatic retry');
 $('azoe-close').events.click();fail=false;await $('azoe-launch').events.click();
 check(record==='5394000002790','same mounted conversation retains anchor on reconnect');
 await $('azoe-clear').events.click();check(record===null,'new conversation resets anchor');
 await send('SPV 2790');await send('cambia estado a tienda');check(lastBody.spvActivo==='5394000002790'&&!lastBody.contextoBloqueado,'context transmitted');
 await send('ubica SPV 9999');await send('cambia estado a tienda');check(lastBody.spvActivo==='5394000002790'&&lastBody.contextoBloqueado,'blocked context transmitted');
 await send('confirmar 0123456789abcdef0123456789abcdef');check(events.at(-1).detail.change.restauraciones[0]===2,'typed event dispatched');
 await send('SPV 2790');await send('cambiar estado a entregado con observación cliente refiere SPV 9999');
 check(lastBody.spvActivo==='5394000002790'&&!lastBody.contextoBloqueado,'SPV inside note does not block active context');
 await send('SPV 2790');await send('cambia estado SPV 9999 a tienda con observación cliente recibido');
 check(lastBody.contextoBloqueado,'explicit SPV outside note blocks old context');
 next=()=>{next=null;return {...make('Coincidencias del SPV','Selecciona'),opciones:[{numero:1,etiqueta:'SPV 5394000002790',valor:'1'}]};};
 await send('SPV 2790');let rc=remoteCalls,lc=localCalls;
 await send('1');check(lastBody.pregunta==='1'&&remoteCalls===rc&&localCalls===lc,'server selection bypasses local interpreters');
 next=()=>{next=null;return {...make('Fecha pendiente','Selecciona fecha'),pedirFecha:true};};
 await send('cuanto vendi');rc=remoteCalls;lc=localCalls;await send('Consultar fecha');
 check(lastBody.pregunta==='Consultar fecha'&&remoteCalls===rc&&localCalls===lc,'server date bypasses local interpreters');
 await send('SPV 2790');next=()=>{next=null;return {...make('Cliente encontrado','Cliente'),enlaces:[{texto:'Abrir cliente',ruta:'/clientes/3'}]};};await send('buscar cliente');await send('cambia estado a tienda');check(lastBody.contextoBloqueado,'client lookup blocks implicit old SPV');
 await send('SPV 2790');
 next=()=>{next=null;return make('Cliente no encontrado','Sin coincidencias');};
 await send('restauraciones Héctor');
 check(lastBody.contextoBloqueado,'name lookup invalidates old SPV before request');
 await send('cambia estado a tienda');check(lastBody.contextoBloqueado,'failed name search does not reuse old SPV');
 await send('SPV 2790');
 next=()=>{next=null;return {...make('Encontré 2 coincidencias','Elige cliente'),opciones:[{numero:1,etiqueta:'Héctor Reyes',valor:'1'},{numero:2,etiqueta:'Héctor Paz',valor:'2'}]};};
 await send('buscar cliente Héctor');check(lastBody.contextoBloqueado,'client search guards old target');
 rc=remoteCalls;lc=localCalls;await send('2');check(lastBody.pregunta==='2'&&remoteCalls===rc&&localCalls===lc,'customer choice goes to server');
 await send('SPV 2790');
 next=()=>{next=null;return {...make('¿Es un nombre de cliente?','¿Quieres buscar?'),opciones:[{numero:1,etiqueta:'Buscar por nombre',valor:'Buscar este nombre'},{numero:2,etiqueta:'Cancelar',valor:'Cancelar búsqueda'}]};};
 await send('Gómez');check(blocked,'ambiguous name invalidates browser anchor');
 rc=remoteCalls;lc=localCalls;
 next=()=>{next=null;return {...make('Encontré 2 coincidencias','Elige cliente'),opciones:[{numero:1,etiqueta:'Ana Gómez · ID termina en 789',valor:'1',tipo:'cliente'},{numero:2,etiqueta:'Juan Gómez · ID termina en 321',valor:'2',tipo:'cliente'}]};};
 await send('Buscar este nombre');check(remoteCalls===rc&&localCalls===lc,'name clarification goes to server');
 const cards=$('azoe-log').children.at(-1).children.find(e=>e.className==='azoe-choices');
 check(cards.children.length===2&&cards.children[0].className.includes('azoe-choice-record'),'individual typed cards');
 check(cards.children[0].children[1].textContent.includes('ID termina en 789'),'masked label shown as text');
 await cards.children[1].onclick();await flush();check(lastBody.pregunta==='2','card choice submits selected option');
 await send('SPV 2790');rc=remoteCalls;lc=localCalls;
 next=()=>{next=null;return {...make('Operación · confirmar','Confirma anotación',[{etiqueta:'SPV',valor:'5394000002790'},{etiqueta:'Anotación',valor:'Cliente informa SPV 9999'}]),opciones:[{numero:1,etiqueta:'Confirmar y guardar',valor:'confirmar 0123456789abcdef0123456789abcdef'}]};};
 await send('anota Cliente informa SPV 9999');
 check(remoteCalls===rc&&localCalls===lc,'annotation stays on server');
 check(lastBody.spvActivo==='5394000002790'&&!lastBody.contextoBloqueado,'SPV inside annotation remains literal');
 next=()=>{next=null;return {...make('Anotación registrada','Guardada'),cambio:{modulo:'restauraciones',restauraciones:[2]}};};
 await send('confirmar');check(events.at(-1).detail.change.restauraciones[0]===2,'annotation triggers Live Sync');
 rc=remoteCalls;lc=localCalls;await send('anota SPV 9999: Nota');
 check(remoteCalls===rc&&localCalls===lc&&lastBody.contextoBloqueado,'explicit annotation SPV invalidates prior anchor');
 await send('SPV 2790');rc=remoteCalls;lc=localCalls;
 next=()=>{next=null;return make('Lista de restauraciones','Rango',[{etiqueta:'SPV 5394000002791',valor:'Referencia'}]);};
 await send('Lista de restauraciones de los últimos 7 días');
 check(lastBody.contextoBloqueado&&remoteCalls===rc&&localCalls===lc,'advanced list goes only to server and blocks old SPV');
 next=()=>{next=null;return make('Selección de restauraciones','Conjunto',[{etiqueta:'SPV 5394000002791',valor:'Referencia'}]);};
 await send('Seleccionar página actual');
 check(lastBody.pregunta==='Seleccionar página actual'&&blocked,'page selection remains server-side');
 const find=(el,cls)=>el.className===cls?el:el.children.map(x=>find(x,cls)).find(Boolean);
 const spvButton=find($('azoe-log').children.at(-1),'azoe-result-spv');
 check(!!spvButton,'selection renders explicit SPV button');await spvButton.onclick();await flush();
 check(lastBody.pregunta==='SPV 5394000002791','click establishes an explicit new target');
 await send('SPV 2790');fail=true;rc=remoteCalls;lc=localCalls;
 await send('Compara restauraciones este mes con el mes pasado');
 check(lastBody.pregunta==='Compara restauraciones este mes con el mes pasado'&&blocked&&remoteCalls===rc&&localCalls===lc,'failed comparison cannot retain old target');fail=false; $('azoe-close').events.click();await $('azoe-launch').events.click();
 await send('SPV 2790');rc=remoteCalls;lc=localCalls;next=()=>{next=null;return make('Selección de restauraciones','No ampliada');};
 await send('Excluye SPV 5394000002791');check(lastBody.pregunta==='Excluye SPV 5394000002791'&&lastBody.contextoBloqueado&&remoteCalls===rc&&localCalls===lc,'selection refinement is never a local record lookup');
 await send('SPV 2790');rc=remoteCalls;lc=localCalls;
 next=()=>{next=null;return make('Recuento de restauraciones','Rango');};
 await send('restauraciones entre el 1 de enero de 2026 hasta hoy');
 check(lastBody.pregunta==='restauraciones entre el 1 de enero de 2026 hasta hoy'&&lastBody.contextoBloqueado&&remoteCalls===rc&&localCalls===lc,'natural range goes directly to server and blocks old anchor');
 await send('SPV 2790');rc=remoteCalls;lc=localCalls;fail=true;
 await send('Muéstrame la lista de restauraciones entre ayer y hoy');
 check(lastBody.pregunta==='Muéstrame la lista de restauraciones entre ayer y hoy'&&lastBody.contextoBloqueado&&remoteCalls===rc&&localCalls===lc,'natural list blocks old anchor even on network failure');
 fail=false;$('azoe-close').events.click();await $('azoe-launch').events.click();
 await send('SPV 2790');rc=remoteCalls;lc=localCalls;
 next=()=>{next=null;return make('Consulta comercial','Marcaciones de tienda');};
 await send('Cuántas marcaciones tipo A desde ayer hasta hoy');check(lastBody.pregunta==='Cuántas marcaciones tipo A desde ayer hasta hoy'&&lastBody.contextoBloqueado&&remoteCalls===rc&&localCalls===lc,'commercial range server only');
 rc=remoteCalls;lc=localCalls;next=()=>{next=null;return make('Consulta comercial','Ventas');};await send('Y solo tipo B');check(lastBody.pregunta==='Y solo tipo B'&&lastBody.contextoBloqueado&&remoteCalls===rc&&localCalls===lc,'commercial follow server only');
 await send('SPV 2790');rc=remoteCalls;lc=localCalls;fail=true;await send('Compara ventas este mes con el mes pasado');check(lastBody.pregunta==='Compara ventas este mes con el mes pasado'&&lastBody.contextoBloqueado&&remoteCalls===rc&&localCalls===lc,'comparison blocks stale SPV');fail=false;$('azoe-close').events.click();await $('azoe-launch').events.click();
 const before=requests;$('azoe-question').value='SPV 2790';$('azoe-form').events.submit({preventDefault(){}});$('azoe-form').events.submit({preventDefault(){}});await flush();
 check(requests===before+1,'simultaneous submissions only one request');
 console.log(checks+' comprobaciones de Azoe UI correctas (DOM y red simulados).');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
