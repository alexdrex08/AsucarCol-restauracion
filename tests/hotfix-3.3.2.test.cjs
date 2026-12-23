/* Manual annotation and guide form. DOM/modal/network simulated; no DB or browser. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/restauracion/gestion-estado.js'),'utf8');
let count=0;const check=(v,m)=>{assert.ok(v,m);count++;};
function setup(){
 const el=(v='')=>({value:v,disabled:false,selectedIndex:0,options:[{text:'Tienda'}],listeners:{},focus(){},addEventListener(k,f){this.listeners[k]=f;},classList:{add(){},remove(){}}});
 const elements={selectEstadoNuevo:el(''),inputComentarioEstado:el('Nota literal'),inputGuiaEstado:el(''),inputTransportadoraEstado:el(''),inputFotosEstado:el(),btnAnotacion:el(),bloqueGuia:el(),avisoGuiaEstado:el()};
 const calls=[],messages=[];let modal,reloads=0,saved=0;
 const win={AuroraShield:{async request(url,op){calls.push({url,body:op.body.fields});return {ok:true,json:async()=>({})};}},AuroraDrafts:{saved(){saved++;}}};
 const ctx={document:{getElementById:id=>elements[id],querySelector:()=>({}),addEventListener(){}},window:win,location:{reload(){reloads++;}},RESTAURACION_ID:1,ESTADO_ACTUAL:'Borrador',ESTADO_FINAL:false,FormData:class{constructor(){this.fields=[];}append(k,v){this.fields.push([k,v]);}},mostrarMensajeSistema(...x){messages.push(x);},mostrarModalConfirmacion(_t,_m,_kind,cb){modal=cb;}};
 vm.createContext(ctx);vm.runInContext(code,ctx);
 return {ctx,e:elements,calls,messages,confirm:()=>modal?.(),modal:()=>!!modal,reloads:()=>reloads,saved:()=>saved};
}
(async()=>{
 let a=setup();a.ctx.registrarAnotacion();check(a.modal(),'annotation confirmation');check(a.calls.length===0,'no early write');await a.confirm();
 check(a.calls[0].url==='/api/restauraciones/1/comentario','annotation endpoint');
 check(JSON.stringify(a.calls[0].body)===JSON.stringify([['comentario','Nota literal']]),'no state or guide field');
 check(a.reloads()===1&&a.saved()===1,'successful write clears draft and reloads');await a.confirm();check(a.calls.length===1,'double confirmation blocked');
 a=setup();a.e.selectEstadoNuevo.value='3';a.ctx.registrarAnotacion();check(!a.modal()&&a.messages.length===1,'annotation blocks state draft');
 a=setup();a.e.inputComentarioEstado.value=' ';a.ctx.registrarAnotacion();check(!a.modal()&&a.messages.length===1,'blank annotation blocked');
 a=setup();a.e.selectEstadoNuevo.value='3';a.e.inputGuiaEstado.value='123456';a.ctx.cambiarEstado();await a.confirm();
 check(a.calls[0].url.endsWith('/estado')&&!a.calls[0].body.some(([k])=>k==='numeroGuia'),'hidden guide not submitted to Tienda');
 a=setup();a.e.selectEstadoNuevo.value='4';a.e.selectEstadoNuevo.options=[{text:'Devuelto Taller'}];a.e.inputGuiaEstado.value='000123';a.ctx.cambiarEstado();await a.confirm();
 check(a.calls[0].body.some(([k,v])=>k==='numeroGuia'&&v==='000123'),'Devuelto Taller optional guide retains zeros');
 console.log(count+' comprobaciones de anotación y guía manual correctas.');
})().catch(e=>{console.error(e);process.exitCode=1;});
