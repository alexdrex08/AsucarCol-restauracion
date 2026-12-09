/* Run with node tests/azoe-remote.test.cjs */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/azoe-remote.js'),'utf8');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
const records=[{id:1,spv:'5394000002947',estado:'Tienda'},{id:2,spv:'5394000002803',estado:'Validación'},{id:3,spv:'1234000002803',estado:'Garantía'}];
let calls=[],state=[],enabled=true,fail=false;
const w={AuroraWorkspace:{get enabled(){return enabled},state:()=>state,minimize(id){const x=state.find(x=>x.id===id);if(!x)return false;x.state='minimized';return true},open(id){const x=state.find(x=>x.id===id);if(!x)return false;x.state='open';return true}},AzoeWorkspace:{remember(){},clearPending(){}},AuroraCore:{enabled:true,async openRemote(p,k){calls.push([p,k]);const id=p.endsWith('/marcaciones')?k:'rest-'+p.split('/').at(-1)+':'+k;if(state.filter(x=>x.state==='open').length>=3&&!state.some(x=>x.id===id))return {ok:false,message:'Límite'};if(!state.some(x=>x.id===id))state.push({id,title:k,state:'open'});return {ok:true,id,title:k}}}};
const fetch=async u=>({ok:!fail,redirected:false,headers:{get:()=> 'application/json'},json:async()=>({coincidencias:records.filter(x=>x.spv.endsWith(u.split('codigo=')[1])),demasiadas:false})});
vm.runInNewContext(src,{window:w,fetch,encodeURIComponent});const a=w.AzoeRemote,q=s=>a.handle(s,'/asuras/');
async function run(){
 for(const [s,k] of [['Ábreme el registro diario','registro'],['Azoe, abre el cumplimiento del presupuesto semanal','cumplimiento'],['abre las estadísticas y proyecciones','estadisticas'],['abre presupuesto semanal','presupuesto'],['abre historial del SPV 2947','historial-restauracion'],['abre las guías de ese SPV','guias'],['abre la información de la restauración 2947','informacion-restauracion']])check(a.parse(s)?.items[0]?.kind===k,s);
 for(const s of ['Cuánto vendí hoy','Exporta las restauraciones','Cambiar estado SPV 2947','Vamos a marcaciones','Muestra las ventas de hoy','abre https://evil.test','abre historial del SPV 2947 y cambia estado','cierra todas las ventanas'])check(!a.parse(s),s);
 check(a.parse('Ábreme el historial del SPV 2947 y el cumplimiento del presupuesto semanal')?.items.length===2,'compound');let v=await q('Ábreme el historial del SPV 2947 y el cumplimiento del presupuesto semanal');
 check(calls.length===2&&calls[0][0]==='/asuras/restauraciones/1'&&calls[1][0]==='/asuras/marcaciones','resolved IDs');check(v.datos.every(x=>x.valor==='Abierta'),'both open');check(a.context().record==='5394000002947','context');
 v=await q('abre sus guías');check(calls.at(-1)[1]==='guias'&&v.datos[0].valor==='Abierta','contextual');
 v=await q('minimiza historial del SPV 2947');check(v.datos[0].valor==='En el Dock','minimize');
 v=await q('abre historial del SPV 2803');check(v.opciones.length===2,'ambiguity');const before=calls.length;v=await q(v.opciones[0].valor);check(calls.length===before+1&&calls.at(-1)[0]==='/asuras/restauraciones/2','selection');
 a.reset();v=await q('abre historial de restauración');check(v.mensaje.includes('SPV'),'missing code');const prev=calls.length;v=await q('9999');check(v.mensaje.includes('No encontré')&&calls.length===prev,'not found');await q('cancelar');
 v=await q('abre guías del SPV 2803');check(v.opciones.length===2,'ambiguity again');check(await q('Cuánto vendí hoy')===null,'unrelated request');check(await q('2803')===null,'stale selection');
 v=await q('abre registro diario');check(v.datos[0].valor==='Límite','capacity');enabled=false;v=await q('abre registro diario');check(v.mensaje.includes('Activa'),'disabled');enabled=true;fail=true;v=await q('abre historial del SPV 2947');check(v.mensaje.includes('No pude comprobar'),'lookup failure');a.reset();check(a.context().record===null,'reset');
 enabled=true;fail=false;state=[];calls=[];
 for(const [s,k] of [['abre guía del mismo','guias'],['abre su historial','historial-restauracion'],['abre información','informacion-restauracion'],['ahora abre sus guías','guias'],['abre el detalle de la misma restauración','informacion-restauracion'],['abre SPV 2947','informacion-restauracion']])check(a.parse(s)?.items[0]?.kind===k,s);
 check(a.parse('abre historial de marcaciones')?.items[0]?.module==='marcaciones','explicit marcaciones');
 check(!a.parse('abre información de clientes'),'do not hijack unrelated');
 check((await q('abre su historial')).mensaje.includes('SPV'),'no context asks');
 await q('2947');check(a.context().record==='5394000002947','resolved context');
 for(const [s,k] of [['abre guía del mismo','guias'],['abre su historial','historial-restauracion'],['abre información','informacion-restauracion']]){const v=await q(s);check(calls.at(-1)[0]==='/asuras/restauraciones/1'&&calls.at(-1)[1]===k,s);}
 await q('abre historial del SPV 9999');check(a.context().record==='5394000002947','not found retains prior');
 await q('abre historial del SPV 2803');check(a.context().record==='5394000002947','ambiguity retains prior');
 await q('Elegir SPV 5394000002803');check(a.context().record==='5394000002803','selected record becomes anchor even at capacity');
 state=[];await q('ahora abre información del mismo');check(calls.at(-1)[0]==='/asuras/restauraciones/2','updated anchor');
 await q('abre historial del SPV 2947 y sus guías');check(calls.at(-1)[0]==='/asuras/restauraciones/1','compound context follows explicit SPV');
 a.rememberRecord('1234000002803');state=[];await q('abre su historial');check(calls.at(-1)[0]==='/asuras/restauraciones/3','confirmed server response anchor');
 a.clearPending();check(a.context().record==='1234000002803','clear pending retains anchor');a.reset();check(a.context().record===null,'new conversation resets');
  state=[];fail=false;await q('abre historial del SPV 2947');check(!a.context().writeBlocked,'explicit anchor eligible');
 await q('abre historial del SPV 9999');check(a.context().record==='5394000002947'&&a.context().writeBlocked,'failed new SPV blocks contextual writes');
 await q('cancelar');await q('abre su historial');check(a.context().writeBlocked,'old implicit read does not unblock writes');
 await q('abre guías del SPV 2947');check(!a.context().writeBlocked,'explicit reselect unblocks writes');
 await q('abre historial del SPV 2803');check(a.context().writeBlocked,'ambiguous blocks writes');
 await q('Elegir SPV 5394000002803');check(!a.context().writeBlocked&&a.context().record==='5394000002803','selection unblocks writes');
 a.reset();check(!a.context().writeBlocked&&!a.context().record,'clear resets both');
 console.log(checks+' comprobaciones Azoe remoto correctas (servicios simulados).');
}
run().catch(e=>{console.error(e);process.exitCode=1;});