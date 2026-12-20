/* P4 built-in catalogue + session-scoped reader; no real data/network. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../asurasCol/src/main/resources/static/js'),window={};
let n=0;const check=(v,msg)=>{assert.ok(v,msg);n++;};
for(const f of ['aurora-layout-model.js','aurora-widget-catalog.js','aurora-widget-reader.js'])new Function('window',fs.readFileSync(path.join(root,f),'utf8'))(window);
const C=window.AuroraWidgetCatalog,R=window.AuroraWidgetReader,M=window.AuroraLayoutModel;
const [today,budget,progress]=C.descriptors.map(d=>d.typeId),ids=[today,budget,progress];
check(C.version===1&&R.version===1&&C.descriptors.length===16,'catalogue and reader version');
for(const d of C.descriptors){
 check(Object.isFrozen(d)&&Object.isFrozen(d.dimensionConstraints)&&Object.isFrozen(d.dimensionConstraints.allowedShapes)&&d.dimensionConstraints.allowedShapes.every(Object.isFrozen),'immutable geometry');
 check(d.parameterSchema.length===0&&d.actionCapabilities.length===0,'read-only, no private parameters');
 check(C.get(d.typeId)===d,'stable descriptor');
 const result=C.validateInstance({instanceId:'test-widget',typeId:d.typeId,parameters:{}});
 check(result.ok&&Object.isFrozen(result.value.parameters),'valid immutable instance');
 for(const val of [{instanceId:'test-widget',typeId:d.typeId,parameters:{store:'01'}},{instanceId:'test-widget',typeId:d.typeId,parameters:{ownerId:12}},{instanceId:'test-widget',typeId:d.typeId,parameters:{url:'/admin'}},{instanceId:'bad id',typeId:d.typeId,parameters:{}},{instanceId:'test-widget',typeId:d.typeId,parameters:{},value:10}])check(!C.validateInstance(val).ok,'reject extra data');
}
check(M.defineSurface({id:'home-workspace',schemaVersion:1,placementPolicy:'bounded',sections:C.layoutSections()}).ok,'compatible with P1');
for(const v of [[],[today,today],[today,'unknown'],[today,budget,progress,'x'],new Array(1),null,'today'])check(!C.validTypes(v),'invalid request list');
check(C.validTypes(ids)&&C.get('constructor')===null,'known types only');
const val=(typeId,state='ready',value=0,reason=null,extra={})=>({typeId,state,value,reason,
 from:typeId===today?'2026-12-16':'2026-12-13',through:typeId===today?'2026-12-16':'2026-12-19',registeredDays:typeId===progress?2:null,...extra});
const all=[val(today),val(budget,'ready',100000),val(progress,'ready',120.25)];
const pending='restauraciones-pendientes',alerts='restauraciones-alertas',created='restauraciones-creadas-semana',completion='restauraciones-finalizacion';
const rest=[val(pending,'ready',0,null,{from:'2026-12-16',through:'2026-12-16'}),val(alerts,'ready',3,null,{from:'2026-12-16',through:'2026-12-16'}),val(created,'ready',8,null,{through:'2026-12-16'}),val(completion,'ready',62.5,null,{from:'2026-12-16',through:'2026-12-16'})];
const parse=(values,types=ids)=>R.validateResponse(types,{values});
const recent='restauraciones-recientes',delivered='restauraciones-entregadas-hoy';
const states='restauraciones-por-estado',kinds='restauraciones-por-tipo',trend='restauraciones-tendencia-7d';
const categories=val(states,'ready',8,null,{from:'2026-12-16',through:'2026-12-16',series:[{label:'En taller',count:5},{label:'Entregado',count:3}]});
const daily=val(trend,'ready',7,null,{from:'2026-12-10',through:'2026-12-16',series:Array.from({length:7},(_,i)=>({label:'2026-12-'+String(10+i),count:1}))});
const data=parse([categories,daily],[states,trend]);
check(data?.length===2&&Object.isFrozen(data[0].series)&&Object.isFrozen(data[0].series[0]),'immutable chart series');
check(!!parse([{...categories,typeId:kinds}],[kinds]),'type chart');
check(!!parse([{...categories,value:0,series:[]}],[states]),'empty category chart is zero');
check(!!parse([{...daily,value:0,series:daily.series.map(p=>({...p,count:0}))}],[trend]),'zero day counts are valid');
for(const invalid of [
 {...categories,value:7}, {...categories,series:[{label:'x',count:-1}]}, {...categories,series:[{label:'x',count:8,cliente:'private'}]},
 {...categories,series:[{label:'x',count:4},{label:'x',count:4}]}, {...categories,series:Array.from({length:6},(_,i)=>({label:String(i),count:1})),value:6},
 {...categories,series:[{label:'Otros',count:5},{label:'x',count:3}]}, {...categories,series:[{label:'x',count:3},{label:'y',count:5}]},
 {...categories,series:[{label:'x',count:8.5}],value:8.5}, {...categories,series:[{label:'x'.repeat(61),count:8}]},
 {...daily,series:daily.series.slice(0,6),value:6}, {...daily,series:daily.series.map((p,i)=>i===4?{...p,label:'2026-12-12'}:p)},
 {...daily,from:'2026-12-11'}, {...daily,series:daily.series.map((p,i)=>i===0?{...p,label:'2026-02-30'}:p)}
])check(!parse([invalid],[invalid.typeId]),'malformed chart series rejected');
check(!parse([daily,val(created,'ready',9,null,{through:'2026-12-16'})],[trend,created]),'mismatched weekly total rejected');
check(!!parse([daily,val(created,'ready',4,null,{through:'2026-12-16'})],[trend,created]),'consistent weekly total');

const sales='marcaciones-ventas-semana',remaining='marcaciones-meta-pendiente',comparison='marcaciones-comparativa-semanal';
const common={through:'2026-12-16',registeredDays:2};
const sold=val(sales,'ready',180,null,{...common,series:[{label:'2026-12-13',count:0},{label:'2026-12-16',count:180}]});
const gap=val(remaining,'ready',820,null,common);
const compare=val(comparison,'ready',180,null,{...common,series:[{label:'Actual',count:180,registeredDays:2},{label:'Anterior',count:200,registeredDays:3}]});
check(!!parse([sold,gap,compare,val(budget,'ready',1000),all[0],all[2]],[sales,remaining,comparison,budget,today,progress]),'consistent commercial statistics');
for(const bad of [{...sold,value:181},{...sold,registeredDays:3},{...sold,series:[sold.series[0],sold.series[0]]},{...sold,series:[sold.series[0],{label:'2026-12-17',count:180}]},{...compare,series:[compare.series[0],{...compare.series[1],registeredDays:5}]},{...compare,series:[{...compare.series[0],count:181},compare.series[1]]},{...gap,value:-1}])check(!parse([bad],[bad.typeId]),'invalid commercial DTO');
check(!parse([sold,{...compare,value:181,series:[{...compare.series[0],count:181},compare.series[1]]}],[sales,comparison]),'mixed sales rejected');
check(!parse([sold,{...gap,value:819},val(budget,'ready',1000)],[sales,remaining,budget]),'wrong remaining rejected');
for(const type of [sales,remaining,comparison]){
 check(!!parse([val(type,'empty',null,'no-records',{...common,registeredDays:0})],[type]),'missing days are empty');
 check(!!parse([val(type,'unavailable',null,'store-not-configured',{...common,registeredDays:null})],[type]),'missing store');
}
check(!!parse([val(remaining,'unavailable',null,'zero-budget',common)],[remaining]),'zero budget missing metric');
check(!!parse([val(comparison,'unavailable',null,'comparison-incomplete',common)],[comparison]),'missing previous period');
check(R.present(sales,val(sales,'empty',null,'no-records',{...common,registeredDays:0})).valueText==='—','no sales invented');
const recentValue=val(recent,'ready',2,null,{from:'2026-12-16',through:'2026-12-16',rows:[{id:11,suffix:'1234',state:'En taller',date:'2026-12-16'},{id:12,suffix:'5678',state:'Finalizado',date:'2026-12-15'}]});
const recentDto=parse([recentValue],[recent]);check(recentDto?.[0].rows.length===2&&Object.isFrozen(recentDto[0].rows[0]),'recent bounded immutable rows');
check(!parse([{...recentValue,rows:[{...recentValue.rows[0],cliente:'privado'},recentValue.rows[1]]}],[recent]),'reject private fields');
check(!parse([{...recentValue,rows:[{...recentValue.rows[0],suffix:'123456789'},recentValue.rows[1]]}],[recent]),'reject full SPV');
check(!parse([{...recentValue,rows:[recentValue.rows[0],recentValue.rows[0]]}],[recent]),'reject duplicate record');
check(!parse([{...recentValue,value:3}],[recent]),'reject mismatch count');
check(!!parse([val(delivered,'ready',0,null,{from:'2026-12-16',through:'2026-12-16'})],[delivered]),'zero deliveries is ready');
const weeklyDelivered='restauraciones-entregadas-semana';
check(!!parse([val(weeklyDelivered,'ready',5,null,{through:'2026-12-16'})],[weeklyDelivered]),'weekly deliveries period');
check(!parse([val(weeklyDelivered,'ready',5,null,{from:'2026-12-15',through:'2026-12-16'})],[weeklyDelivered]),'weekly deliveries must start Sunday');
check(parse(rest,[pending,alerts,created,completion])?.length===4,'new reviewed restoration metrics');
check(parse([...all,...rest],[...ids,pending,alerts,created,completion])?.length===7,'mixed widget batch');
check(!!parse([{...rest[0],value:0}],[pending]),'actual zero pending is valid');
check(!parse([{...rest[3],value:101}],[completion]),'completion bounded at 100');
check(!parse([{...rest[0],spv:'secret'}],[pending]),'private fields rejected');
check(!parse([{...rest[0],value:0.5}],[pending]),'count must be integer');
check(!parse([{...rest[2],through:'2026-12-20'}],[created]),'weekly interval bounded');
check(!!parse([{...rest[3],state:'empty',reason:'no-restorations',value:null}],[completion]),'no denominator distinct from zero percent');
check(!!parse([val(today,'unavailable',null,'store-not-configured'),rest[0]],[today,pending]),'missing store does not block restorations');
check(parse(all)?.[0].value===0,'zero is ready');
check(parse(all)?.[2].value===120.25,'progress can exceed 100');
check(parse([...all].reverse())?.map(x=>x.typeId).join()===ids.join(),'response ordered');
check(Object.isFrozen(parse(all))&&Object.isFrozen(parse(all)[0]),'immutable response');
for(const item of [val(today,'empty',null,'no-record'),val(budget,'empty',null,'missing-budget'),val(progress,'empty',null,'no-records',{registeredDays:0}),val(progress,'unavailable',null,'zero-budget'),val(progress,'unavailable',null,'missing-budget'),val(progress,'unavailable',null,'store-not-configured',{registeredDays:null})])check(!!parse([item],[item.typeId]),'valid empty/unavailable '+item.reason);
for(const v of [{...all[0],value:-1},{...all[0],value:0.5},{...all[0],value:'0'},{...all[0],value:null},{...all[0],reason:'fake'},{...all[0],from:'2026-02-30'},{...all[0],through:'2026-12-17'},{...all[0],registeredDays:1},{...all[0],ownerId:1},{...all[0],state:'stale'},{...all[0],state:'empty',reason:'no-record'},{...all[2],registeredDays:0},{...all[2],registeredDays:8},{...all[2],from:'2026-12-14'},{...all[2],state:'ready',value:Infinity}])check(!parse([v],[v.typeId]),'reject malformed value');
check(!parse([all[0],all[0],all[2]])&&!parse([all[0]],ids)&&!parse(new Array(3)),'reject duplicates/missing/sparse');
check(!R.validateResponse(ids,{values:all,owner:'secret'}),'extra response fields rejected');
check(R.present(today,all[0]).valueText==='0','zero presentation');
check(R.present(progress,all[2]).valueText.endsWith(' %')&&R.present(progress,all[2]).detail.includes('2 día(s)'),'percentage and recorded days');
check(R.present(budget,all[1]).valueText!=='—','currency presentation');
check(R.present(today,val(today,'empty',null,'no-record')).valueText==='—','missing metric not zero');
check(R.present(progress,{...all[2],state:'stale',reason:'refresh-needed'}).detail.includes('pendientes'),'stale explicitly labeled');
check(R.present(today,{...all[0],value:'invalid'}).state==='unavailable'&&R.present('unknown',null)===null,'invalid presentation rejected');
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject};};
const response=(values,status=200,contentType='application/json')=>({ok:status===200,status,redirected:false,headers:{get:()=>contentType},json:async()=>({values})});
(async()=>{
 let identity={scope:'scope-a',account:'a'},requests=[];
 const reader=R.createReader({base:'/asuras',identity:()=>identity,request:(url,opts)=>{const d=deferred();requests.push({url,opts,...d});return d.promise;}});
 const latest=()=>requests.at(-1),state=()=>reader.state().values;
 check(state().length===0,'no automatic query');
 let p=reader.refresh(ids);check(state().every(v=>v.state==='loading'),'loading');
 check(latest().url==='/asuras/api/aurora/widgets/read'&&latest().opts.method==='POST','relative fixed read endpoint');
 check(latest().opts.body.get('scope')==='scope-a'&&latest().opts.body.getAll('types').join()===ids.join()&&!latest().opts.body.has('account'),'minimal batch scope');
 latest().resolve(response(all));check(await p&&state().every(v=>v.state==='ready'),'ready data');
 reader.markStale();check(state().every(v=>v.state==='stale')&&state()[0].value===0,'stale explicitly marked');
 p=reader.refresh([today]);let old=latest();let q=reader.refresh([budget]);check(old.opts.signal.aborted,'new query aborts old');
 old.resolve(response([all[0]]));check(!(await p)&&state()[0].typeId===budget&&state()[0].state==='loading','late old response discarded');
 latest().resolve(response([all[1]]));check(await q&&state()[0].value===100000,'new query wins');
 p=reader.refresh([today]);latest().resolve(response([all[0]],403));check(!(await p)&&state().length===0,'403 clears values');
 p=reader.refresh([today]);latest().resolve(response([],429));check(!(await p)&&state()[0].reason==='rate-limited','rate limit distinct');
 p=reader.refresh([today]);latest().resolve(response([],503));check(!(await p)&&state()[0].state==='error','backend failures no zero');
 p=reader.refresh([today]);latest().reject(new Error('network'));check(!(await p)&&state()[0].value===null,'network error no stale unauthorized aggregate');
 p=reader.refresh([today]);latest().resolve(response([all[0]],200,'text/html'));check(!(await p)&&state()[0].reason==='invalid-response','reject HTML/login');
 p=reader.refresh([today]);latest().resolve(response([{...all[0],ownerId:1}]));check(!(await p)&&state()[0].reason==='invalid-response','strict response');
 p=reader.refresh([today]);old=latest();identity={scope:'scope-b',account:'b'};check(state().length===0&&old.opts.signal.aborted,'identity change purges memory');
 old.resolve(response([all[0]]));check(!(await p)&&state().length===0,'old identity result discarded');
 p=reader.refresh([today]);latest().resolve(response([val(today,'empty',null,'no-record')]));check(await p&&state()[0].state==='empty','new account only');
 identity=null;check(state().length===0,'logout purges');
 check(!(await reader.refresh(ids))&&state().every(v=>v.reason==='session-unverified'),'no session unavailable');
 identity={scope:'scope-c',account:'c'};p=reader.refresh(ids);old=latest();reader.close();old.resolve(response(all));check(!(await p)&&reader.state().closed&&state().length===0,'close prevents late results');
 check(!(await reader.refresh(ids)),'closed reader cannot fetch');
 for(const base of ['https://evil.test','//evil.test','/../secret','/base?x=1']){let threw=false;try{R.createReader({base});}catch{threw=true;}check(threw,'reject arbitrary endpoint');}
 check(!/localStorage|sessionStorage|document\.cookie|innerHTML/.test(fs.readFileSync(path.join(root,'aurora-widget-reader.js'),'utf8')),'no persistent or HTML access');
 console.log(n+' comprobaciones Aurora Widget Catalog & Reader P4.7 correctas.');
})().catch(e=>{console.error(e);process.exitCode=1;});
