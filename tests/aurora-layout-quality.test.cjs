/* 6.2 P5: deterministic integrated contracts, real modules, synthetic transport. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../asurasCol/src/main/resources/static/js');
let checks=0;
const check=(condition,message)=>{assert.ok(condition,message);checks++;};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const window={location:{href:'https://local.test/asuras/principal',origin:'https://local.test'}};
const metas={'asuras-continuity-scope':'scope-a','asuras-shell-account':'account-a','asuras-csrf':'csrf-test','asuras-csrf-header':'X-CSRF-TOKEN'};
const document={querySelector(s){const key=/meta\[name="([^"]+)"\]/.exec(s)?.[1];return metas[key]?{content:metas[key]}:null;},getElementById(){return {dataset:{base:'/asuras'}};}};
const requests=[];
const fetch=(url,options)=>{const d={url,options};requests.push(d);return new Promise((resolve,reject)=>{d.resolve=resolve;d.reject=reject;});};
for(const file of ['aurora-layout-model.js','aurora-layout-placement.js','aurora-layout-editor.js','aurora-widget-catalog.js','aurora-shield.js','aurora-widget-reader.js'])new Function('window','document','fetch',fs.readFileSync(path.join(dir,file),'utf8'))(window,document,fetch);
const M=window.AuroraLayoutModel,E=window.AuroraLayoutPlacement,A=window.AuroraLayoutEditor,C=window.AuroraWidgetCatalog,R=window.AuroraWidgetReader;
const allTypes=C.descriptors.map(d=>d.typeId),types=allTypes.slice(0,3),[today,budget,progress]=types;
const surface={id:'home-workspace',schemaVersion:1,placementPolicy:'bounded',sections:C.layoutSections()};
const grid={columns:6,rows:4},empty={schemaVersion:1,surfaceId:surface.id,baseRevision:23,viewportClass:'desktop',placements:[]};
const at=(c,id)=>c.placements.find(p=>p.instanceId===id);
const placement=(id,type,x,y,w,h)=>({instanceId:id,sectionType:type,x,y,w,h});
const add=p=>({kind:'add',placement:p});
const session= A.createSession(surface,grid,empty).value;
check(session.open().ok,'open empty Home');
for(const p of [placement('day',today,0,0,1,1),placement('budget',budget,1,0,2,1),placement('progress',progress,3,0,3,2)])
 check(session.perform(add(p)).ok,'add real catalog type');
check(session.start('move','day').ok,'gesture over actual catalogue');check(session.preview(1,0).ok,'catalogue collision reflow');
const valid=session.state().candidate;
check(!session.preview(99,0).ok&&equal(session.state().candidate,valid),'invalid preview retains last valid');
check(session.drop().ok&&session.state().candidate.placements.length===3,'drop retains all widgets');
check(!session.perform({kind:'resize',instanceId:'day',w:1,h:2}).ok,'actual allowed shapes respected');
check(session.cancel().ok&&equal(session.state().candidate,empty),'entire edit rollback to empty Home');
check(session.open().ok,'new edit');
check(session.perform(add(placement('day',today,0,0,1,1))).ok,'first widget');
check(!session.perform(add(placement('day',budget,1,0,2,1))).ok,'duplicate instance rejected');
check(session.perform(add(placement('day-alt',today,1,0,1,1))).ok,'same type independent instances');
check(session.perform({kind:'resize',instanceId:'day',w:2,h:1}).ok,'valid actual type resize with reflow');
check(at(session.state().candidate,'day').w===2&&session.state().candidate.placements.length===2,'resize keeps neighbor');
check(session.perform({kind:'remove',instanceId:'day-alt'}).ok&&session.state().candidate.placements.length===1,'remove only requested instance');
check(session.apply().ok,'apply memory only');
check(session.state().base.baseRevision===23,'revision unchanged until server persistence');
check(C.validateInstance({instanceId:'day',typeId:today,parameters:{}}).ok,'layout identity corresponds to catalogue');
check(!C.validateInstance({instanceId:'day',typeId:today,parameters:{owner:'another'}}).ok,'cannot introduce owner into layout instance');
const independent=A.createSession(surface,grid,empty).value;
check(independent.state().candidate.placements.length===0,'separate layout session');

function scenario(seed){
 let state=seed,serial=0,accepted=0,rejected=0;
 const random=n=>{state=(Math.imul(1664525,state)+1013904223)>>>0;return state%n;};
 const editor=A.createSession(surface,grid,empty).value;editor.open();
 for(let i=0;i<120;i++){
   const before=editor.state().candidate,kind=random(4),all=before.placements,p=all[random(Math.max(1,all.length))];
   let op;
   if(kind===0||!p){const type=allTypes[random(allTypes.length)],shapes=C.get(type).dimensionConstraints.allowedShapes,shape=shapes[random(shapes.length)];
     op=add(placement('w-'+serial++,type,random(8)-1,random(6)-1,shape.w,shape.h));}
   else if(kind===1)op={kind:'move',instanceId:p.instanceId,x:random(8)-1,y:random(6)-1};
   else if(kind===2)op={kind:'resize',instanceId:p.instanceId,w:random(5),h:random(4)};
   else op={kind:'remove',instanceId:p.instanceId};
   const direct=E.propose(surface,grid,before,op),actual=editor.perform(op),after=editor.state().candidate;
   check(equal(direct,actual),'editor and placement agree '+i);
   check(M.validateCandidate(surface,grid,after).ok,'every committed draft valid '+i);
   check(after.baseRevision===empty.baseRevision,'revision stable '+i);
   if(actual.ok){
     accepted++;
     const expected=op.kind==='add'?all.length+1:op.kind==='remove'?all.length-1:all.length;
     check(after.placements.length===expected,'no lost widget '+i);
   }else{rejected++;check(equal(before,after),'failure atomic '+i);}
 }
 check(accepted>0&&rejected>0,'exercise success and failure');
 const final=editor.apply().value;check(M.validateCandidate(surface,grid,final).ok,'applied candidate valid');
 return final;
}
const run1=scenario(20261218),run2=scenario(20261218);
check(equal(run1,run2),'seeded edits deterministic');
check(empty.placements.length===0,'original unchanged');

const daily=(state='ready',value=0,reason=null,date='2026-12-18')=>({typeId:today,state,value,reason,from:date,through:date,registeredDays:null});
const weekly=(typeId,state='ready',value=100,reason=null,registeredDays=null,from='2026-12-13',through='2026-12-19')=>({typeId,state,value,reason,from,through,registeredDays});
const b=weekly(budget),p=weekly(progress,'ready',100,null,2);
const good=[daily(),b,p],validate=values=>R.validateResponse(values.map(v=>v.typeId),{values});
check(!!validate(good),'coherent batch');
for(const values of [
 [daily('ready',0,null,'2026-12-20'),b,p],
 [b,weekly(progress,'ready',100,null,2,'2026-12-20','2026-12-26')],
 [weekly(budget,'ready',0),p],
 [weekly(budget,'empty',null,'missing-budget'),p],
 [b,weekly(progress,'unavailable',null,'missing-budget',2)],
 [daily(),weekly(progress,'empty',null,'no-records',0)],
 [daily('empty',null,'no-record'),weekly(progress,'ready',100,null,6)],
 [daily(),weekly(progress,'ready',100,null,7)],
 [daily('unavailable',null,'store-not-configured'),b]
])check(!validate(values),'incoherent batch rejected');
check(!!validate([weekly(budget,'ready',0),weekly(progress,'unavailable',null,'zero-budget',2)]),'zero budget consistent');
check(!!validate([daily('empty',null,'no-record'),b,weekly(progress,'empty',null,'no-records',0)]),'all no recorded days coherent');
check(!!validate([daily('unavailable',null,'store-not-configured'),weekly(budget,'unavailable',null,'store-not-configured'),weekly(progress,'unavailable',null,'store-not-configured')]),'unconfigured store consistent');
const res=(values,status=200,extra={})=>({ok:status===200,status,redirected:false,headers:{get:()=> 'application/json'},json:async()=>({values}),...extra});
(async()=>{
 const reader=R.createReader({base:'/asuras'});
 const latest=()=>requests.at(-1);
 let q=reader.refresh(types);
 check(latest().url==='https://local.test/asuras/api/aurora/widgets/read','actual Shield uses same-origin endpoint');
 check(latest().options.headers.get('X-CSRF-TOKEN')==='csrf-test'&&latest().options.credentials==='same-origin'&&latest().options.cache==='no-store','actual Shield CSRF and no-store');
 check(!latest().options.body.has('account')&&latest().options.body.get('scope')==='scope-a','scope only');
 latest().resolve(res(good));check(await q&&reader.state().values.length===3,'actual reader and Shield ready');
 const shown=R.present(today,reader.state().values[0]);check(shown.valueText==='0'&&shown.state==='ready','real zero display');
 reader.markStale();check(reader.state().values.every(v=>v.state==='stale'),'invalidation marks stale only');
 const count=requests.length;delete metas['asuras-csrf'];check(!(await reader.refresh(types))&&requests.length===count&&reader.state().values.every(v=>v.value===null),'missing CSRF no request, no stale data');
 metas['asuras-csrf']='csrf-again';
 q=reader.refresh(types);const old=latest();metas['asuras-shell-account']='account-b';metas['asuras-continuity-scope']='scope-b';check(reader.state().values.length===0&&old.options.signal.aborted,'identity change aborts');
 check(!(await q),'cancel settles even when transport never resolves');
 old.resolve(res(good));check(reader.state().values.length===0,'old transport cannot restore value');
 q=reader.refresh(types);latest().resolve(res(good,200,{redirected:true}));check(!(await q)&&reader.state().values.every(v=>v.value===null),'Shield login redirect cannot display values');
 q=reader.refresh(types);latest().resolve(res([daily(),weekly(budget,'ready',0),p]));check(!(await q)&&reader.state().values.every(v=>v.reason==='invalid-response'),'inconsistent server batch is error');
 q=reader.refresh(types);latest().resolve(res(good));check(await q,'explicit retry recovers');
 reader.close();check(reader.state().closed&&reader.state().values.length===0,'teardown clears');
 const timed=R.createReader({base:'/asuras',timeoutMs:15});
 q=timed.refresh(types);const late=latest();check(!(await q)&&late.options.signal.aborted,'HTTP deadline terminates ignored transport');
 check(timed.state().values.every(v=>v.reason==='read-timeout'&&v.value===null),'timeout distinct no fake zero');
 check(R.present(today,timed.state().values[0]).detail.includes('tardó'),'timeout human readable');
 late.resolve(res(good));check(timed.state().values[0].reason==='read-timeout','late data cannot overwrite timeout');
 q=timed.refresh(types);latest().resolve(res(good,200,{json:()=>new Promise(()=>{})}));check(!(await q)&&timed.state().values[0].reason==='read-timeout','deadline includes JSON body');
 q=timed.refresh(types);latest().resolve(res(good));check(await q&&timed.state().values.every(v=>v.state==='ready'),'recovery after timeout');
 q=timed.refresh(types);const cancelled=latest();timed.clear();check(!(await q)&&cancelled.options.signal.aborted&&timed.state().values.length===0,'clear settles in-flight read');
 timed.close();
 for(const timeoutMs of [0,-1,60001,0.5,NaN,'15'])assert.throws(()=>R.createReader({timeoutMs}),TypeError),checks++;
 console.log(checks+' comprobaciones Aurora Layout Quality P5 correctas (edición integrada, transporte simulado y plazos).');
})().catch(e=>{console.error(e);process.exitCode=1;});
