/* Sprint 6.3 closing gate: real catalogue/geometry/preferences, synthetic transport. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../asurasCol/src/main/resources/static/js'),window={};
const run=f=>new Function('window',fs.readFileSync(path.join(dir,f),'utf8'))(window);
for(const f of ['aurora-layout-model.js','aurora-layout-placement.js','aurora-widget-catalog.js','aurora-layout-preferences.js','aurora-widget-reader.js','aurora-home-widgets.js','aurora-navigation-registry.js','aurora-global-search.js'])run(f);
const P=window.AuroraLayoutPreferences,W=window.AuroraHomeWidgets,M=window.AuroraLayoutModel,C=window.AuroraWidgetCatalog;
let n=0;const check=(v,m)=>{assert.ok(v,m);n++;};
const id=i=>'w-00000000-0000-4000-8000-'+String(i).padStart(12,'0');
const clone=v=>JSON.parse(JSON.stringify(v));
const home='home-workspace',favorites='home-favorites',shortcuts='home-shortcuts',operational='inicio-modulos',marking='marcaciones-resumen';
const p=(i,sectionType,x,y,w,h)=>({instanceId:id(i),sectionType,x,y,w,h});
const board=[p(1,W.PHOTO,0,0,4,1),p(2,P.CUSTOM,4,0,2,1),p(3,'marcaciones-hoy',6,0,1,1),p(4,'restauraciones-pendientes',7,0,1,1),p(5,'marcaciones-ventas-semana',0,1,3,2),p(6,'restauraciones-recientes',3,1,3,2),p(7,'restauraciones-por-estado',6,1,2,2),p(8,P.CUSTOM,0,3,1,1),p(9,'marcaciones-meta-pendiente',1,3,2,1),p(10,'clientes-acceso',3,3,2,1),p(11,'marcaciones-comparativa-semanal',5,3,2,1),p(12,'restauraciones-acceso',7,3,1,1)];
const candidate=(revision,placements=board)=>({...W.empty(revision),placements:clone(placements)});
const bindings=[{instanceId:id(2),target:'record:restauracion-detalle:42:2790'},{instanceId:id(8),target:'nav:reporte-general'}];
const fav=['marcaciones-hoy','restauraciones-por-estado'];
const metadata=(surfaceId,revision,placements)=>({schemaVersion:1,surfaceId,baseRevision:revision,viewportClass:'desktop',placements});
function aggregate(revision){
 return {schemaVersion:1,revision,layouts:{[home]:candidate(revision),[favorites]:metadata(favorites,revision,fav.map((t,x)=>({instanceId:t,sectionType:t,x,y:0,w:1,h:1}))),[shortcuts]:metadata(shortcuts,revision,bindings.map((p,x)=>({instanceId:p.instanceId,sectionType:p.target,x,y:0,w:1,h:1}))),[operational]:P.defaultCandidate(operational,revision),[marking]:P.defaultCandidate(marking,revision)}};
}
check(W.fitted(candidate(0)),'completely occupied mixed desktop grid');
check(!!P.validateSnapshot(aggregate(1)),'all five surfaces accepted');
check(W.categories.flatMap(c=>c.types).length===22&&new Set(W.categories.flatMap(c=>c.types)).size===22,'unique gallery catalogue');
for(const d of [...C.descriptors,...P.shortcuts,P.photo,P.custom]){
 for(const s of d.dimensionConstraints.allowedShapes){
  const sample=candidate(0,[p(1,d.typeId,0,0,s.w,s.h)]);
  check(W.fitted(sample),'catalogue shape fits '+d.typeId);
  for(const [w,h,touch] of [[320,560,true],[375,660,true],[844,220,true],[820,1080,true],[1180,730,true],[1366,600,false],[1920,900,false]]){
   const g=W.viewport(w,h,8,touch),pages=W.project(sample.placements,g),v=pages[0].placements[0],rect=W.rect(v,g);
   check(pages.length===1&&v.instanceId===id(1)&&v.x+v.w<=g.columns&&v.y+v.h<=g.rows&&rect.width>0&&rect.height>0,'shape visible '+d.typeId+' '+w+'×'+h);
  }
 }
}
const original=JSON.stringify(board);
for(const width of [320,375,430,568,667,768,820,1024,1180,1366,1920])for(const height of [180,240,450,690,1024]){
 const geometry=W.viewport(width,height,8,width<1200),pages=W.project(board,geometry),all=pages.flatMap(p=>p.placements);
 check(all.length===board.length&&new Set(all.map(p=>p.instanceId)).size===board.length,'all mixed widgets exactly once');
 for(const page of pages){const used=new Set();for(const v of page.placements){check(v.x+v.w<=page.columns&&v.y+v.h<=page.rows,'no clipped cell');for(let y=v.y;y<v.y+v.h;y++)for(let x=v.x;x<v.x+v.w;x++){const key=x+':'+y;check(!used.has(key),'no overlapping cell');used.add(key);}}}
 check(JSON.stringify(board)===original,'projection never rewrites canonical coordinates');
}
const response=(body,status=200)=>({ok:status===200,status,redirected:false,headers:{get:()=> 'application/json'},json:async()=>body});
(async()=>{
 let session={scope:'s-a',account:'a'},state=aggregate(7),writes=0,mutate=null,last=null;
 const request=async(url,opts)=>{
  if(opts.method==='GET')return response(clone(state));
  writes++;last=opts;
  const body=JSON.parse(opts.body instanceof FormData?opts.body.get('layout'):opts.body);
  if(body.baseRevision!==state.revision)return response(null,409);
  const revision=state.revision+1;
  const next=url.endsWith('/reset')?{schemaVersion:1,revision,layouts:{}}:clone(state);
  next.revision=revision;
  if(!url.endsWith('/reset')){
   for(const c of Object.values(next.layouts))c.baseRevision=revision;
   next.layouts[body.candidate.surfaceId]={...body.candidate,baseRevision:revision};
   if(body.favorites!==undefined)next.layouts[favorites]=metadata(favorites,revision,body.favorites.map((t,x)=>({instanceId:t,sectionType:t,x,y:0,w:1,h:1})));
   if(body.candidate.surfaceId===home){
    if(body.shortcuts?.length)next.layouts[shortcuts]=metadata(shortcuts,revision,body.shortcuts.map((p,x)=>({instanceId:p.instanceId,sectionType:p.target,x,y:0,w:1,h:1})));else delete next.layouts[shortcuts];
   }
  }
  if(mutate){const change=mutate;mutate=null;return response(change(next));}
  state=next;return response(clone(state));
 };
 const client=P.createClient({identity:()=>session,request});
 check((await client.load()).ok,'complete snapshot loaded');
 const initial=clone(state);
 const file=new Blob(['synthetic'],{type:'image/png'});
 const updated=[{...bindings[0],target:'nav:marcaciones'},bindings[1]];
 const mixed=await client.save(candidate(state.revision),new Map([[id(1),file]]),['marcaciones-hoy'],updated);
 check(mixed.ok&&last.body instanceof FormData,'one multipart commit for picture, shortcuts and favorites');
 check(Object.keys(state.layouts).length===5&&state.layouts[marking].placements.length===3,'other surfaces preserved');
 check(P.shortcutsOf(mixed.snapshot)[0].target==='nav:marcaciones'&&P.favoritesOf(mixed.snapshot).join()==='marcaciones-hoy','confirmed collections');
 check(JSON.stringify(initial.layouts[operational].placements)===JSON.stringify(state.layouts[operational].placements),'operational unchanged');
 const badBefore=writes;
 for(const bad of [null,[],[bindings[0]],bindings.map(p=>({...p,url:'https://invalid.test'}))])check((await client.save(candidate(state.revision),new Map(),undefined,bad)).code==='invalid-candidate','invalid binding rejected before request');
 check(writes===badBefore,'no invalid writes transmitted');
 for(const change of [
  next=>{delete next.layouts[home];delete next.layouts[shortcuts];return next;},
  next=>{delete next.layouts[favorites];return next;},
  next=>{next.layouts[shortcuts].placements[0].sectionType='nav:perfil';return next;},
  next=>{next.layouts[home].placements[2].sectionType='restauraciones-pendientes';return next;},
  next=>{delete next.layouts[marking];return next;},
  next=>{next.layouts[marking].placements[0].x=2;next.layouts[marking].placements[2].x=0;return next;},
 ]){
  mutate=change;
  const result=await client.save(P.defaultCandidate(operational,state.revision));
  check(!result.ok&&result.code==='invalid-response'&&client.state().status==='uncertain','incorrect aggregate acknowledgement rejected');
  check((await client.save(P.defaultCandidate(operational,state.revision))).code==='reload-required','no blind retry');
  check((await client.load()).ok,'explicit reconciliation');
 }
 const changedHome=candidate(state.revision,board.filter(p=>p.sectionType!==P.CUSTOM));
 check((await client.save(changedHome,new Map(),undefined,[])).ok&&!state.layouts[shortcuts],'remove all bindings atomically');
 check(Object.hasOwn(state.layouts,favorites)&&Object.hasOwn(state.layouts,marking),'removing shortcuts preserves other collections');
 check((await client.resetAll(false)).code==='confirmation-required','reset requires consent');
 check((await client.resetAll(true)).ok&&Object.keys(state.layouts).length===0,'reset deletes all surfaces');
 session={scope:'s-b',account:'b'};check(client.state().snapshot===null,'account switch clears snapshot');client.close();
 console.log(n+' comprobaciones Aurora Workspace Quality & Regression P5 correctas (geometría y transporte simulado).');
})().catch(e=>{console.error(e);process.exitCode=1;});
