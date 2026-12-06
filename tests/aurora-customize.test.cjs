/* node tests/aurora-customize.test.cjs — mocked browser, no real DOM or network */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../asurasCol/src/main/resources');
const js=name=>fs.readFileSync(path.join(root,'static/js',name),'utf8');
let count=0;function check(v,m){assert.ok(v,m);count++;}
async function run(){
 for(const theme of ['claro','oscuro']){
   const dataset={theme:'dark'},document={documentElement:{setAttribute:(k,v)=>{dataset.theme=v;},removeAttribute:()=>delete dataset.theme}};
   const unavailable={getItem(){throw Error('blocked');}};
   vm.runInNewContext(js('tema-init.js'),{window:{AG_ACCOUNT_THEME:theme},document,sessionStorage:unavailable,localStorage:unavailable});
   check((dataset.theme==='dark')===(theme==='oscuro'),'account overrides unavailable storage');
 }
 let calls=[],fail=false,window={AG_ACCOUNT_THEME:'claro'},dataset={};
 const document={documentElement:{dataset},body:{classList:{add(){}}},readyState:'complete',querySelectorAll:()=>[],querySelector:()=>({dataset:{themeEndpoint:'/configuracion/cristal-sense/tema'}})};
 const fetch=async(url,options)=>{calls.push({url,options});return options.method==='POST'?{status:fail?500:204}:{ok:true,headers:{get:()=> 'application/json'},json:async()=>({header:'X-CSRF-TOKEN',token:'test-token'})};};
 vm.runInNewContext(js('tema-controller.js'),{window,document,fetch,requestAnimationFrame:()=>0});
 const t=window.MedicolombiaTheme;t.preview('oscuro');
 check(t.actual()==='oscuro'&&window.AG_ACCOUNT_THEME==='claro'&&calls.length===0,'preview is not persisted');
 t.preview('claro');check(await t.guardar('oscuro'),'save');
 check(calls.length===2&&calls[0].options.cache==='no-store','token GET');
 check(calls[1].options.headers['X-CSRF-TOKEN']==='test-token'&&JSON.parse(calls[1].options.body).valor==='oscuro','CSRF POST');
 check(window.AG_ACCOUNT_THEME==='oscuro'&&t.actual()==='oscuro','confirmed theme');
 fail=true;check(!(await t.guardar('claro'))&&t.actual()==='oscuro'&&window.AG_ACCOUNT_THEME==='oscuro','rollback failed save');
 const previous=calls.length;check(!(await t.guardar('invalid'))&&calls.length===previous,'reject invalid theme');
 // Test the actual customization draft script with lightweight event-capable elements.
 function el(props={}){return Object.assign({handlers:{},addEventListener(k,fn){this.handlers[k]=fn;},dispatchEvent(e){this.handlers[e.type]?.(e);if(e.bubbles)form.handlers[e.type]?.({target:this});},focus(){}},props);}
 const slider=el({name:'nivel',value:'50'}),ws=el({name:'activo',checked:false}),radios=[el({name:'tema',value:'claro',checked:false}),el({name:'tema',value:'oscuro',checked:true})],status=el(),reset=el(),preset=el();
 const form=el({querySelector(q){return q.includes('nivel')?slider:q.includes('activo')?ws:radios.find(x=>x.checked);},querySelectorAll(q){return q.includes('preset')?[preset]:radios;}});
 const events={},preview=[];
 const w={MedicolombiaTheme:{preview:v=>preview.push(v)},addEventListener:(k,f)=>events[k]=f};
 const doc={getElementById:id=>({'ag-customize-form':form,'ag-draft-status':status,'ag-customize-reset':reset}[id])};
 vm.runInNewContext(js('aurora-customize.js'),{window:w,document:doc,Event:class{constructor(type,o){this.type=type;this.bubbles=o?.bubbles;}},queueMicrotask:f=>f()});
 check(reset.hidden&&status.textContent==='Preferencias guardadas','initial status');
 slider.value='83';form.handlers.input({target:slider});check(!reset.hidden&&status.textContent==='Cambios sin guardar','slider draft');
 ws.checked=true;radios[0].checked=true;radios[1].checked=false;form.handlers.change({target:radios[0]});check(preview.at(-1)==='claro','theme draft');
 let blocked=false;events.beforeunload({preventDefault(){blocked=true;}});check(blocked,'warn unsaved');
 reset.handlers.click();check(slider.value==='50'&&!ws.checked&&radios[1].checked&&reset.hidden&&preview.at(-1)==='oscuro','restore initial values');
 slider.value='75';preset.handlers.click();check(!reset.hidden,'preset draft');
 form.handlers.submit();blocked=false;events.beforeunload({preventDefault(){blocked=true;}});check(!blocked,'allow submit');
 const html=fs.readFileSync(path.join(root,'templates/configuracion/cristal-sense.html'),'utf8');
 check((html.match(/<form\b/g)||[]).length===1&&html.includes('name="nivel"')&&html.includes('name="activo"')&&html.includes('name="tema"'),'one form, three preferences');
 check(html.includes('th:action="@{/configuracion/cristal-sense/personalizar}"'),'protected submit route');
 check(html.includes('for="ag-sense-level"')&&html.includes('for="ag-workspace-enabled"')&&html.includes('<legend'),'accessible labels');
 check(html.includes('ag-widget-guide')&&html.includes('<details'),'guide expandable');
 console.log(count+' comprobaciones de personalización, tema y borrador correctas.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
