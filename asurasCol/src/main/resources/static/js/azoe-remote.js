/* Azoe v0.8: resolve remote Workspace sections without navigating or writing. */
(()=>{
'use strict';
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[¡!¿?.,;:]/g,' ').replace(/\s+/g,' ').trim();
const codePattern='(?:[0-9]{4}|[0-9]{10,13})', codeRE=new RegExp('\\b'+codePattern+'\\b','g');
const marc=[
 ['cumplimiento','Cumplimiento y faltantes',/^(?:cumplimiento(?: y faltantes| del presupuesto(?: semanal| mensual)?| de presupuesto| semanal| mensual)?|faltantes|resumen comercial|resumen de ventas|metas)$/],
 ['registro','Registro diario',/^(?:registro(?: diario(?: de marcaciones)?| del dia| de marcaciones)|registrar marcaciones)$/],
 ['presupuesto','Presupuestos semanales',/^(?:presupuestos?(?: semanales?| semanal| de marcaciones)?|metas semanales)$/],
 ['estadisticas','Estadísticas y proyecciones',/^(?:estadisticas(?: y proyecciones| de marcaciones)?|proyecciones|analitica(?: de marcaciones)?|comparativa)$/],
 ['historial','Historial de marcaciones',/^(?:historial (?:diario|de marcaciones)|registros diarios)$/],
 ['asesores','Asesores',/^(?:asesores|registro de asesores|facturas de asesores)$/],
 ['exportaciones','Exportaciones de marcaciones',/^(?:exportaciones(?: de marcaciones)?|reportes de marcaciones)$/]
];
const rest=[
 ['historial-restauracion','Historial de restauración',/^(?:historial(?: estados| restauracion)?|trazabilidad|cambios estado)$/],
 ['guias','Guías de restauración',/^guias?(?: restauracion)?$/],
 ['informacion-restauracion','Información de restauración',/^(?:informacion|detalle|ficha)(?: restauracion)?$|^restauracion$/]
];
let pending=null,lastRecord=null,lastWindow=null,writeBlocked=false,epoch=0;
const scope=()=>window.AuroraContinuity?.scope?.();
const documentScope=scope();
const sessionValid=()=>!window.AuroraContinuity?.isRevoked?.()&&documentScope===scope();
const valid=(ticket,initialScope)=>ticket===epoch&&sessionValid()&&scope()===initialScope;
const deadline=()=>Date.now()+300000;
function guard(ticket,initialScope){if(!valid(ticket,initialScope))throw Error('stale');}
const revokedReply=()=>reply('La sesión o la selección cambió. Solicita la ventana de nuevo.');
function blockWrites(){writeBlocked=true;if(sessionValid())window.AuroraContinuity?.blockWrites?.();}
const ws=()=>window.AuroraWorkspace;
const reply=(mensaje,opciones=[],datos=[],titulo='Azoe · Workspace')=>({titulo,mensaje,datos,opciones:opciones.map((o,i)=>({numero:i+1,etiqueta:o.label,valor:o.value})),sugerencias:[],enlaces:[],pedirFecha:false});
function target(s){
 let n=norm(s).replace(/^(?:(?:la|el|los|las|una|un|ventana|ventanas|apartado|panel|de) )+/,'').replace(/(?: por favor| como ventana| en una ventana| sin cambiar de pagina| sin salir de aqui)$/,'').trim();
 if(!n)return null;
 const codes=[...n.matchAll(codeRE)].map(m=>m[0]);if(codes.length>1)return null;
 const code=codes[0]||null;
 const reference=/\b(?:(?:de (?:la |el )?|del )?(?:mism[oa]|anterior|est[ea]|es[ea]|dich[oa])(?: (?:spv|restauracion|registro))?|su|sus)\b/g;
 const contextual=Array.from(n.matchAll(reference)).length>0;
 const explicit=!!code||contextual||/\b(?:spv|restauracion|trazabilidad|cambios de estado)\b/.test(n);
 if(!explicit){const k=marc.find(x=>x[2].test(n));if(k)return {module:'marcaciones',kind:k[0],label:k[1]};}
 const clean=n.replace(codeRE,' ').replace(reference,' ').replace(/\b(?:spv|del|de|la|el|las|los)\b/g,' ').replace(/\s+/g,' ').trim();
 const k=rest.find(x=>x[2].test(clean))||(!clean&&code&&/\bspv\b/.test(n)?rest[2]:null);
 return k?{module:'restauracion',kind:k[0],label:k[1],code,contextual:contextual||!code}:null;
}
function parse(question){
 const n=norm(question).replace(/^(?:(?:hola|azoe|oye|por favor|ahora|entonces|y|luego|despues) )+/,'').replace(/^(?:(?:puedes|podrias|quiero que|necesito que|me puedes|me podrias) )/,'');
 const m=n.match(/^(abre|abreme|abrir|desacopla|desacoplar|minimiza|minimizame|minimizar|cierra|cierrame|cerrar|restaura|restaurame|restaurar|maximiza|maximizar|centra|centrar|recupera)\s+(.+)$/);if(!m)return null;
 const action=/^(abr|desac)/.test(m[1])?'open':/^min/.test(m[1])?'minimize':/^(cierr|cerr)/.test(m[1])?'close':/^(rest|recup)/.test(m[1])?'restore':/^max/.test(m[1])?'maximize':'center';
 const whole=target(m[2]);if(whole)return {action,items:[whole]};
 const parts=m[2].split(/\s+y\s+(?=(?:el |la |los |las |un |una |su |sus )?(?:historial|guias?|informacion|detalle|ficha|cumplimiento|registro|presupuesto|estadisticas|asesores|exportaciones|trazabilidad)\b)/);
 if(parts.length>1&&parts.length<=5){const items=parts.map(target);if(items.every(Boolean))return {action,items};}
 if(parts.length>1&&parts.some(x=>target(x)))return {action,items:[],ambiguous:true};
 return null;
}
function reset(recover=false){epoch++;pending=null;lastRecord=null;lastWindow=null;writeBlocked=false;if(!sessionValid()){writeBlocked=true;return;}if(recover){const s=window.AuroraContinuity?.spv();if(s)lastRecord={spv:s};writeBlocked=window.AuroraContinuity?.writesBlocked?.()===true;}else window.AuroraContinuity?.setSpv(null);}
function clearPending(){pending=null;}
function rememberRecord(spv){if(!sessionValid())return;if(typeof spv==='string'&&/^[0-9]{10,13}$/.test(spv)){lastRecord={spv};writeBlocked=false;window.AuroraContinuity?.setSpv(spv);}}
const validCode=s=>new RegExp('^'+codePattern+'$').test(s);
async function lookup(code,base,ticket,initialScope){
 guard(ticket,initialScope);
 const res=await fetch(base+'/azoe/workspace/spv?codigo='+encodeURIComponent(code),{method:'GET',credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
 guard(ticket,initialScope);
 if(window.AuroraContinuity?.handleResponse?.(res,base))throw Error('reauth');
 if(res.status===401||res.status===403){window.AuroraContinuity?.invalidate?.();reset();throw Error('reauth');}
 if(!res.ok||res.redirected||!res.headers.get('content-type')?.includes('application/json'))throw Error('lookup');
 const json=await res.json();guard(ticket,initialScope);if(!Array.isArray(json.coincidencias))throw Error('lookup');
 if(json.demasiadas)return {tooMany:true,rows:[]};
 const rows=json.coincidencias.filter(x=>Number.isSafeInteger(x.id)&&x.id>0&&typeof x.spv==='string'&&validCode(x.spv)&&(code.length===4?x.spv.endsWith(code):x.spv===code));
 if(rows.length!==json.coincidencias.length)throw Error('lookup');return {rows};
}
function selectRecord(plan,item,rows){
 pending={plan,type:'record',item,rows,expires:deadline()};return reply('Hay varias restauraciones con ese sufijo. Selecciona el SPV completo.',rows.map(x=>({label:'SPV '+x.spv+' · '+(x.estado||'Estado no indicado'),value:'Elegir SPV '+x.spv})),[],'Azoe · elegir SPV');
}
async function advance(plan,base,ticket,initialScope){
 guard(ticket,initialScope);
 let anchor=writeBlocked?null:lastRecord,explicitResolved=false;
 for(const item of plan.items){
   if(item.module!=='restauracion')continue;
   if(item.record){anchor=item.record;if(!item.inferred||item.selected)explicitResolved=true;continue;}
   const explicit=!!item.code&&!item.inferred;
   if(explicit)blockWrites();
   if(item.contextual&&!item.code&&anchor){item.code=anchor.spv;item.inferred=true;}
   if(!item.code){blockWrites();pending={plan,type:'code',item,expires:deadline()};return reply('¿De qué SPV necesitas '+item.label.toLowerCase()+'? Escribe el código completo o sus últimas cuatro cifras.');}
   const result=await lookup(item.code,base,ticket,initialScope);guard(ticket,initialScope);
   if(result.tooMany||!result.rows.length){blockWrites();pending={plan,type:'code',item,expires:deadline()};return reply(result.tooMany?'Hay demasiadas coincidencias. Escribe el SPV completo.':'No encontré ese SPV. Revisa el número e inténtalo nuevamente.');}
   if(result.rows.length>1){blockWrites();return selectRecord(plan,item,result.rows);}item.record=result.rows[0];anchor=item.record;if(explicit)explicitResolved=true;
 }
 // Only confirmed records replace the anchor; capacity errors do not invalidate a resolved SPV.
 lastRecord=anchor;if(anchor?.spv&&explicitResolved)rememberRecord(anchor.spv);
 const datos=[];let succeeded=0;
 for(const item of plan.items){
   guard(ticket,initialScope);let result;
   if(plan.action==='open'){
     result=await window.AuroraCore.openRemote(base+(item.module==='marcaciones'?'/marcaciones':'/restauraciones/'+item.record.id),item.kind);
   }else{
     const id=item.module==='marcaciones'?item.kind:'rest-'+item.record.id+':'+item.kind;
     const x=ws().state().find(v=>v.id===id&&v.state!=='static');
     if(!x)result={ok:false,message:'Esa ventana no está abierta ni minimizada.'};
     else if(plan.action==='close'&&x.state==='minimized')result={ok:false,message:'Restaura esta ventana desde el Dock antes de cerrarla.'};
     else if((plan.action==='restore'&&x.state==='open'&&!x.maximized)||(plan.action==='maximize'&&x.maximized))result={ok:true,id:x.id,title:x.title};
     else{const op=plan.action==='restore'?(x.maximized?'maximize':'open'):plan.action;const ok=!!ws()[op]?.(x.id,false);result={ok,id:x.id,title:x.title,message:ws().lastIssue?.()||'La acción no es compatible con el estado actual.'};}
   }
   guard(ticket,initialScope);if(result.ok){succeeded++;lastWindow=result.id;window.AzoeWorkspace?.remember?.(result.id);}
   datos.push({etiqueta:result.title||item.label+(item.record?' · SPV '+item.record.spv:''),valor:result.ok?({open:'Abierta',minimize:'En el Dock',close:'Devuelta al origen',restore:'Restaurada',maximize:'Maximizada',center:'Centrada'}[plan.action]):result.message||'No se pudo realizar'});
 }
 pending=null;
 return reply(succeeded===plan.items.length?'Listo. '+succeeded+' ventana(s) gestionada(s). No cambié de apartado ni guardé datos.':succeeded+' de '+plan.items.length+' ventanas gestionadas. Revisa las restantes.',[],datos);
}
async function handle(question,rawBase){
 const base=String(rawBase||'/').replace(/\/$/,''),n=norm(question),ticket=epoch,initialScope=scope();
 if(!valid(ticket,initialScope))return revokedReply();
 try{
   if(pending){
     const p=pending;
     if(Date.now()>=p.expires){
       pending=null;blockWrites();
       if(/^(?:elegir spv|spv |opcion |la |el )?[0-9]{1,13}$/.test(n)||n.startsWith('elegir spv'))return reply('La selección caducó. Indica nuevamente el SPV.');
     }else{
     if(/^(?:cancelar(?: operacion)?|cancela|no gracias|dejalo|ya no)$/.test(n)){pending=null;return reply('Cancelé la selección. No se abrieron ni modificaron ventanas.');}
     if(p.type==='record'){
       const s=n.match(/^(?:elegir spv |spv )?([0-9]{4,13})$/),i=n.match(/^(?:opcion |la |el )?([1-9]|1[0-9]|20)$/);
       const selected=s?p.rows.find(x=>x.spv===s[1]):i?p.rows[Number(i[1])-1]:null;
       if(selected){
         pending=null;const fresh=await lookup(selected.spv,base,ticket,initialScope);guard(ticket,initialScope);
         if(fresh.tooMany||fresh.rows.length!==1||fresh.rows[0].id!==selected.id){blockWrites();return reply('Esa restauración ya no está disponible. Repite la búsqueda.');}
         p.item.record=fresh.rows[0];p.item.selected=true;return await advance(p.plan,base,ticket,initialScope);
       }
       if(s||i||n.startsWith('elegir spv'))return selectRecord(p.plan,p.item,p.rows);
     }else{
       const s=n.match(/^(?:spv )?([0-9]{4,13})$/);if(s&&validCode(s[1])){p.item.code=s[1];p.item.inferred=false;pending=null;return await advance(p.plan,base,ticket,initialScope);}
     }
     pending=null;
     }
   }
   if(/^elegir spv\b/.test(n))return reply('Esa selección ya no está activa. Indica nuevamente el SPV.');
   const plan=parse(question);if(!plan)return null;
   if(plan.ambiguous){blockWrites();return reply('No identifiqué todos los apartados. Pide las ventanas por separado para no abrir una equivocada.');}
   if(plan.items.some(x=>x.module==='restauracion'&&x.code))blockWrites();
   if(!ws()?.enabled)return reply('Activa Aurora Workspace en Personaliza Aurora Glass antes de abrir ventanas.');
   if(!window.AuroraCore?.enabled||!window.AuroraCore.openRemote)return null;
   window.AzoeWorkspace?.clearPending?.();return await advance(plan,base,ticket,initialScope);
 }catch(e){if(!valid(ticket,initialScope))return revokedReply();pending=null;blockWrites();return reply('No pude comprobar la solicitud de ventanas. Revisa la sesión o la conexión. No se realizó ninguna escritura de datos.');}
}
if(typeof document!=='undefined')document.addEventListener?.('aurora:layout-session-revoked',()=>reset());
window.AzoeRemote=Object.freeze({handle,parse,target,reset,clearPending,rememberRecord,blockWrites,context:()=>sessionValid()?({record:lastRecord?.spv||null,window:lastWindow,writeBlocked}):({record:null,window:null,writeBlocked:true})});
})();
