/* Run: node tests/azoe-ui.test.cjs */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/azoe.js'),'utf8');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
class Element{
 constructor(){this.children=[];this.dataset={};this.className='';this.classList={add(){},remove(){}};this.hidden=false;this.textContent='';this.value='';this.events={};}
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
const document={getElementById:$,createElement:()=>new Element(),addEventListener(){},body:new Element()};
let record=null,fail=false,requests=0;
const window={AzoeRemote:{async handle(){return null},reset(){record=null},clearPending(){},rememberRecord(spv){record=spv}}};
const make=(titulo,mensaje,datos=[])=>({titulo,mensaje,datos,opciones:[],sugerencias:[],enlaces:[],pedirFecha:false});
const welcome={bienvenida:make('Azoe','Bienvenido'),historial:[]};
const response=async(url,options)=>{
 if(options?.method==='POST'&&url==='/azoe'){requests++;if(fail)throw Error('network');return {ok:true,headers:{get:()=> 'application/json'},json:async()=>make('Restauración 5394000002790','Encontrada',[{etiqueta:'SPV',valor:'5394000002790'}])};}
 return {ok:true,headers:{get:()=> 'application/json'},json:async()=>url.endsWith('/limpiar')?welcome:{csrf:'token',csrfHeader:'X-CSRF-TOKEN',conversacion:welcome}};
};
vm.runInNewContext(src,{window,document,fetch:response,requestAnimationFrame:f=>f()});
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
 console.log(checks+' comprobaciones de Azoe UI correctas (DOM y red simulados).');
}
run().catch(e=>{console.error(e);process.exitCode=1;});