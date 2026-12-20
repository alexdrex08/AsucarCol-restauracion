/* Aurora Widget Reader v1 (6.2 P4). Explicit, session-scoped batched read adapter.
 * No auto-start, polling, persistent cache, commercial actions or HTML rendering.
 */
(()=>{
 'use strict';
 const C=window.AuroraWidgetCatalog;if(C?.version!==1)return;
 const freeze=Object.freeze,empty=()=>freeze([]);
 const exact=(o,keys)=>o!==null&&typeof o==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(o))&&
   Reflect.ownKeys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(o,k),'value'));
 const today='marcaciones-hoy',budget='marcaciones-presupuesto-semanal',progress='marcaciones-cumplimiento-semanal';
 const recent='restauraciones-recientes',trend='restauraciones-tendencia-7d';
 const sales='marcaciones-ventas-semana',remaining='marcaciones-meta-pendiente',comparison='marcaciones-comparativa-semanal';
 const commercial=t=>[sales,remaining,comparison].includes(t);
 const commercialChart=t=>t===sales||t===comparison;
 const chart=t=>[sales,comparison,trend,'restauraciones-por-estado','restauraciones-por-tipo'].includes(t);
 const created='restauraciones-creadas-semana',completion='restauraciones-finalizacion';
 const restoration=t=>t.startsWith('restauraciones-');
 const period=s=>{
   if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;
   const date=new Date(s+'T00:00:00Z');
   return Number.isFinite(+date)&&date.toISOString().slice(0,10)===s?date:null;
 };
 function validateValue(v){
   const keys=['typeId','state','value','reason','from','through','registeredDays'];
   if(v?.typeId===recent)keys.push('rows');
   if(chart(v?.typeId)&&(!commercialChart(v.typeId)||v.state==='ready'))keys.push('series');
   if(!exact(v,keys)||!C.get(v.typeId))return false;
   const from=period(v.from),through=period(v.through);
   if(!from||!through)return false;
   if(commercial(v.typeId)){
     const elapsed=(+through-+from)/86400000+1;
     if(from.getUTCDay()!==0||elapsed<1||elapsed>7)return false;
     if(v.reason==='store-not-configured')return v.state==='unavailable'&&v.value===null&&v.registeredDays===null;
     if(!Number.isInteger(v.registeredDays)||v.registeredDays<0||v.registeredDays>elapsed)return false;
     if(v.state==='ready'){
       if(v.reason!==null||!Number.isSafeInteger(v.value)||v.value<0||v.registeredDays<1)return false;
       if(v.typeId===remaining)return true;
       if(!Array.isArray(v.series))return false;
       if(v.typeId===sales)return v.series.length===v.registeredDays&&Array.from(v.series).every((p,i)=>exact(p,['label','count'])&&period(p.label)&&p.label>=v.from&&p.label<=v.through&&Number.isSafeInteger(p.count)&&p.count>=0&&(i===0||p.label>v.series[i-1].label))&&v.series.reduce((sum,p)=>sum+p.count,0)===v.value;
       return v.series.length===2&&Array.from(v.series).every((p,i)=>exact(p,['label','count','registeredDays'])&&p.label===(i===0?'Actual':'Anterior')&&Number.isSafeInteger(p.count)&&p.count>=0&&Number.isInteger(p.registeredDays)&&p.registeredDays>=1&&p.registeredDays<=elapsed)&&v.series[0].count===v.value&&v.series[0].registeredDays===v.registeredDays;
     }
     if(v.value!==null)return false;
     if(v.state==='empty')return v.reason==='no-records'&&v.registeredDays===0;
     return v.state==='unavailable'&&(v.typeId===remaining&&['missing-budget','zero-budget'].includes(v.reason)||v.typeId===comparison&&v.reason==='comparison-incomplete'&&v.registeredDays>0);
   }
   if(restoration(v.typeId)){
     if(v.registeredDays!==null)return false;
     if(v.typeId===recent){
       if(v.state!=='ready'||!Array.isArray(v.rows)||v.rows.length>5||v.value!==v.rows.length||new Set(v.rows.map(r=>r?.id)).size!==v.rows.length)return false;
       if(!Array.from(v.rows).every((r,i)=>exact(r,['id','suffix','state','date'])&&Number.isSafeInteger(r.id)&&r.id>0&&
          typeof r.suffix==='string'&&/^(?:[0-9]{4}|—)$/.test(r.suffix)&&typeof r.state==='string'&&r.state.trim().length>0&&r.state.length<=50&&
          !!period(r.date)&&r.date<=v.through&&(i===0||r.date<=v.rows[i-1].date)))return false;
     }
     const elapsed=(+through-+from)/86400000;
     if(chart(v.typeId)){
       const timeline=v.typeId===trend,points=v.series;
       if(v.state!=='ready'||v.reason!==null||!Array.isArray(points)||points.length>(timeline?7:5)||(timeline&&(elapsed!==6||points.length!==7))||(!timeline&&elapsed!==0))return false;
       if(!Array.from(points).every((point,i)=>exact(point,['label','count'])&&typeof point.label==='string'&&Number.isSafeInteger(point.count)&&point.count>=0&&
         (timeline?period(point.label)?.getTime()===+from+i*86400000:point.label.length>0&&point.label.length<=60&&point.label.trim().length>0&&!/[\u0000-\u001f\u007f-\u009f]/.test(point.label)&&point.count>0&&
          (point.label==='Otros'?i===points.length-1:i===0||points[i-1].count>=point.count))))return false;
       const total=points.reduce((sum,p)=>sum+p.count,0);
       return new Set(points.map(p=>p.label)).size===points.length&&Number.isSafeInteger(total)&&v.value===total;
     }
     if((v.typeId===created||v.typeId==='restauraciones-entregadas-semana')?(from.getUTCDay()!==0||elapsed<0||elapsed>6):elapsed!==0)return false;
     if(v.state==='ready')return v.reason===null&&typeof v.value==='number'&&Number.isFinite(v.value)&&v.value>=0&&
       (v.typeId===completion?v.value<=100:Number.isSafeInteger(v.value));
     return v.typeId===completion&&v.state==='empty'&&v.value===null&&v.reason==='no-restorations';
   }
   if(v.typeId===today?+through!==+from:(from.getUTCDay()!==0||+through-+from!==6*86400000))return false;
   if(v.typeId!==progress&&v.registeredDays!==null)return false;
   if(v.typeId===progress){
     if(v.reason==='store-not-configured'){if(v.registeredDays!==null)return false;}
     else if(!Number.isInteger(v.registeredDays)||v.registeredDays<0||v.registeredDays>7)return false;
   }
   if(v.state==='ready')return v.reason===null&&typeof v.value==='number'&&Number.isFinite(v.value)&&v.value>=0&&v.value<=Number.MAX_SAFE_INTEGER&&
     (v.typeId===progress?v.registeredDays>0:Number.isSafeInteger(v.value));
   if(v.value!==null)return false;
   if(v.state==='empty')return (v.typeId===today&&v.reason==='no-record')||(v.typeId===budget&&v.reason==='missing-budget')||
     (v.typeId===progress&&v.reason==='no-records'&&v.registeredDays===0);
   return v.state==='unavailable'&&(v.reason==='store-not-configured'||(v.typeId===progress&&['missing-budget','zero-budget'].includes(v.reason)));
 }
 function validateResponse(types,body){
   if(!C.validTypes(types)||!exact(body,['values'])||!Array.isArray(body.values)||body.values.length!==types.length||
      !Array.from(body.values).every(validateValue))return null;
   const byId=new Map(body.values.map(v=>[v.typeId,v]));
   if(byId.size!==types.length||types.some(t=>!byId.has(t)))return null;
   // A batch is one server snapshot. Reject mixed dates or impossible
   // combinations instead of presenting individually valid but conflicting cards.
   const d=byId.get(today),b=byId.get(budget),p=byId.get(progress),week=b||p;
   const unconfigured=body.values.filter(v=>v.reason==='store-not-configured').length;
   if(unconfigured&&unconfigured!==types.filter(t=>!restoration(t)).length)return null;
   const restorationValues=body.values.filter(v=>restoration(v.typeId));
   if(restorationValues.some(v=>v.through!==(restorationValues[0]?.through))||d&&restorationValues.some(v=>v.through!==d.through))return null;
   const stats=body.values.filter(v=>commercial(v.typeId)),stat=stats[0],sold=byId.get(sales),gap=byId.get(remaining),compare=byId.get(comparison);
   if(stat&&(stats.some(v=>v.from!==stat.from||v.through!==stat.through||v.registeredDays!==stat.registeredDays)||d&&d.through!==stat.through||restorationValues.some(v=>v.through!==stat.through)||week&&(week.from!==stat.from||stat.through>week.through)||p&&p.registeredDays!==stat.registeredDays))return null;
   if(sold?.state==='ready'&&compare?.state==='ready'&&sold.value!==compare.value)return null;
   if(b?.state==='ready'&&sold?.state==='ready'&&gap?.state==='ready'&&gap.value!==Math.max(0,b.value-sold.value))return null;
   const daily=byId.get(trend),weekly=byId.get(created);
   if(daily&&weekly&&daily.series.filter(point=>point.label>=weekly.from).reduce((sum,point)=>sum+point.count,0)!==weekly.value)return null;
   if(b&&p&&(b.from!==p.from||b.through!==p.through))return null;
   if(d&&week&&(d.from<week.from||d.from>week.through))return null;
   if(b&&p&&!unconfigured){
     if(b.state==='empty'&&p.reason!=='missing-budget')return null;
     if(b.state==='ready'&&(b.value===0?p.reason!=='zero-budget':p.state==='unavailable'))return null;
   }
   if(d&&p&&!unconfigured){
     const elapsed=(period(d.from)-period(p.from))/86400000+1;
     if(p.registeredDays>elapsed||(d.state==='ready'&&p.registeredDays===0)||
       (d.state==='empty'&&p.registeredDays===elapsed))return null;
   }
   return freeze(types.map(t=>{const v=byId.get(t);return freeze(t===recent?{...v,rows:freeze(v.rows.map(r=>freeze({...r})))}:chart(t)&&Array.isArray(v.series)?{...v,series:freeze(v.series.map(p=>freeze({...p})))}:{...v});}));
 }
 // Text-only presentation contract for the eventual summary and full card.
 // A missing metric is an em dash, never an invented zero.
 function present(typeId,data){
   const descriptor=C.get(typeId);if(!descriptor)return null;
   const matching=data?.typeId===typeId;
   const state=matching&&['ready','loading','empty','unavailable','error','stale'].includes(data.state)?data.state:'unavailable';
   const statuses={loading:'Cargando…',empty:'Sin datos registrados',unavailable:'No disponible',
     error:'No se pudo consultar',stale:'Datos pendientes de actualizar'};
   let metric='—',detail=statuses[state]||'No disponible',shownState=state;
   const usable=matching&&(state==='ready'?validateValue(data):state==='stale'&&
     validateValue({...data,state:'ready',reason:null}));
   if(usable){
     const format=new Intl.NumberFormat('es-CO',descriptor.unit==='COP'?{style:'currency',currency:'COP',maximumFractionDigits:0,minimumFractionDigits:0}:
       {maximumFractionDigits:descriptor.unit==='percent'?2:0});
     metric=format.format(data.value)+(descriptor.unit==='percent'?' %':'');
     const range=data.from===data.through?data.from:data.from+' – '+data.through;
     detail=range+((typeId===progress||commercial(typeId))?' · '+data.registeredDays+' día(s) registrado(s)':'')+
       (state==='stale'?' · '+statuses.stale:'');
   }else if(state==='ready'||state==='stale'){shownState='unavailable';detail=statuses.unavailable;}
   else if(matching){
     const reasons={'no-restorations':'Sin restauraciones activas registradas','no-record':'Sin registro de hoy','missing-budget':'Sin presupuesto definido','zero-budget':'Presupuesto de cero: porcentaje no calculable',
       'no-records':'Sin registros de la semana','comparison-incomplete':'Sin registros en el periodo anterior','store-not-configured':'Tienda sin configurar','session-unverified':'Sesión no verificada','rate-limited':'Espera antes de consultar nuevamente','read-timeout':'La consulta tardó demasiado. Intenta nuevamente'};
     detail=Object.hasOwn(reasons,data.reason)?reasons[data.reason]:detail;
   }
   return freeze({title:descriptor.title,valueText:metric,detail,state:shownState});
 }
 const meta=()=>({scope:document.querySelector('meta[name="asuras-continuity-scope"]')?.content||'',
   account:document.querySelector('meta[name="asuras-shell-account"]')?.content||''});
 const shield=(url,options)=>window.AuroraShield.request(url,options);
 const validBase=base=>typeof base==='string'&&/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]*$/.test(base);
 const stamp=id=>id&&typeof id.scope==='string'&&id.scope.length>0&&typeof id.account==='string'&&id.account.length>0?
   freeze({scope:id.scope,account:id.account}):null;
 const same=(a,b)=>!!a&&!!b&&a.scope===b.scope&&a.account===b.account;
 const local=(types,state,reason=null)=>freeze(types.map(typeId=>freeze({typeId,state,value:null,reason,from:null,through:null,registeredDays:null})));
 function createReader({base='/',identity=meta,request=shield,timeoutMs=12000}={}){
   if(!validBase(base)||typeof identity!=='function'||typeof request!=='function'||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>60000)throw new TypeError('Configuración de lector inválida');
   let owner=null,values=empty(),generation=0,pending=null,closed=false;
   const readIdentity=()=>{try{return stamp(identity());}catch{return null;}};
   function abort(){generation++;pending?.abort();pending=null;}
   function sync(){
     const current=readIdentity();
     if(!(current===null&&owner===null)&&!same(current,owner)){abort();values=empty();owner=current;}
     return current;
   }
   function state(){if(!closed)sync();return freeze({closed,values});}
   function clear(){abort();owner=null;values=empty();}
   async function refresh(types,{retain=false}={}){
     if(closed||!C.validTypes(types))return false;
     const ids=types.slice(),id=sync();
     abort();
     if(!id){values=local(ids,'unavailable','session-unverified');return false;}
     const gen=generation,controller=new AbortController();pending=controller;
     const previous=new Map(values.map(v=>[v.typeId,v]));
     values=retain?freeze(local(ids,'loading').map(v=>{const old=previous.get(v.typeId);return old&&(old.state==='ready'||old.state==='stale')?old:v;})):local(ids,'loading');
     const live=()=>!closed&&generation===gen&&!controller.signal.aborted&&same(id,sync());
     const reject=reason=>{if(live())values=local(ids,'error',reason);return false;};
     // Race both the HTTP response and JSON decoding against the same
     // deadline; cancellation must also settle adapters ignoring AbortSignal.
     let timedOut=false,abortListener;
     const aborted=new Promise((_,rejectAbort)=>{
       abortListener=()=>rejectAbort(new Error('aborted'));
       controller.signal.addEventListener('abort',abortListener,{once:true});
     });
     // An injected adapter may synchronously cancel and throw before the race.
     aborted.catch(()=>{});
     const timer=setTimeout(()=>{timedOut=true;controller.abort();},timeoutMs);
     try{
       const fields=new URLSearchParams({scope:id.scope});for(const type of ids)fields.append('types',type);
       const res=await Promise.race([request(base.replace(/\/$/,'')+'/api/aurora/widgets/read',
         {method:'POST',body:fields,signal:controller.signal,headers:{Accept:'application/json'}}),aborted]);
       if(!live())return false;
       if(res.redirected||res.status===401||res.status===403){clear();return false;}
       if(!res.ok)return reject(res.status===429?'rate-limited':'read-failed');
       if(!(res.headers.get('content-type')||'').includes('application/json'))return reject('invalid-response');
       const response=await Promise.race([res.json(),aborted]);if(!live())return false;
       const parsed=validateResponse(ids,response);if(!parsed)return reject('invalid-response');
       values=parsed;return true;
     }catch{
       // Shield may throw on reauthentication; never show old aggregates after unverified failure.
       if(timedOut){
         if(!closed&&generation===gen&&same(id,sync()))values=local(ids,'error','read-timeout');
         return false;
       }
       return reject('read-failed');
     }finally{
       clearTimeout(timer);controller.signal.removeEventListener('abort',abortListener);
       if(generation===gen)pending=null;
     }
   }
   function markStale(){
     if(closed)return false;
     sync();abort();
     values=freeze(values.map(v=>v.state==='ready'?freeze({...v,state:'stale',reason:'refresh-needed'}):
       v.state==='loading'?freeze({...v,state:'error',reason:'refresh-needed'}):v));
     return true;
   }
   function close(){clear();closed=true;}
   return freeze({state,refresh,markStale,clear,close});
 }
 window.AuroraWidgetReader=freeze({chart,commercial,version:1,validateResponse,present,createReader});
})();
