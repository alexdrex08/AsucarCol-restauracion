/* Sprint 6.2 P1: layout geometry only; illustrative types, not a production widget catalog. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/aurora-layout-model.js'),'utf8');
const w={};new Function('window',src)(w);const m=w.AuroraLayoutModel;
let n=0;const check=(v,msg)=>{assert.ok(v,msg);n++};
const ok=(r,msg)=>{check(r.ok,msg+': '+JSON.stringify(r.error));return r.value};
const bad=(r,code,msg=code)=>{check(!r.ok&&r.error.code===code,msg+': '+JSON.stringify(r));return r.error};
const section=(id,extra={})=>({id,summaryRenderer:id+'-summary',fullRenderer:id+'-full',minW:1,minH:1,maxW:8,maxH:6,minInstances:0,maxInstances:null,...extra});
const home={id:'home-workspace',schemaVersion:1,placementPolicy:'bounded',sections:[section('counter',{maxW:3,maxH:2}),section('chart',{minW:2,maxW:8,maxH:4,allowedShapes:[{w:2,h:1},{w:4,h:2},{w:8,h:3}]})]};
const page={id:'work-view',schemaVersion:1,placementPolicy:'scroll',sections:[section('form',{minW:3,minH:2,maxW:32,minInstances:1,maxInstances:1}),section('table',{minW:2,minH:1,maxW:32,minInstances:1,maxInstances:1})]};
const bounded={columns:8,rows:6},scroll={columns:32,rows:null};
const cell=(instanceId,sectionType,x,y,w,h)=>({instanceId,sectionType,x,y,w,h});
const candidate=(surfaceId,placements,patch={})=>({schemaVersion:1,surfaceId,baseRevision:0,viewportClass:'wide',placements,...patch});
const hc=(ps,patch={})=>candidate(home.id,ps,patch);
const pc=(ps,patch={})=>candidate(page.id,ps,patch);
const a=cell('a','counter',0,0,1,1),b=cell('b','chart',1,0,4,2),c=cell('c','counter',0,1,1,1);
const form=cell('form-instance','form',0,40,24,2),table=cell('table-instance','table',0,42,32,1);

check(m.version===1&&Object.isFrozen(m),'versioned frozen API');
const d=ok(m.defineSurface(home),'home descriptor');
check(d!==home&&d.sections!==home.sections&&d.sections[0]!==home.sections[0],'descriptor copied');
check(Object.isFrozen(d)&&Object.isFrozen(d.sections)&&Object.isFrozen(d.sections[1].allowedShapes)&&Object.isFrozen(d.sections[1].allowedShapes[0]),'deep freeze');
check(ok(m.defineSurface(page),'scroll descriptor').placementPolicy==='scroll','separate surface policies');
ok(m.defineSurface({...home,sections:[]}),'empty descriptor');
for(const patch of [{schemaVersion:0},{schemaVersion:2},{id:'http://example.test'},{id:''},{id:'a'.repeat(81)},{placementPolicy:'free'},{sections:null},{ownerId:'account-fixture'}])bad(m.defineSurface({...home,...patch}),'invalid-surface');
bad(m.defineSurface({...home,sections:[home.sections[0],home.sections[0]]}),'duplicate-section');
for(const patch of [{id:''},{summaryRenderer:'https://example.test'},{fullRenderer:'<script>'},{extra:'private'},{typeId:'unexpected'}])bad(m.defineSurface({...home,sections:[{...home.sections[0],...patch}]}),'invalid-section');
for(const patch of [{minW:0},{minH:-1},{maxW:0},{maxH:0},{maxW:.5},{minW:4,maxW:3},{maxH:Infinity},{minW:'1'}])bad(m.defineSurface({...home,sections:[{...home.sections[0],...patch}]}),'invalid-limits');
for(const patch of [{minInstances:-1},{maxInstances:0},{maxInstances:1,minInstances:2},{maxInstances:1.5}])bad(m.defineSurface({...home,sections:[{...home.sections[0],...patch}]}),'invalid-cardinality');
for(const allowedShapes of [[],null,[{w:0,h:1}],[{w:9,h:1}],[{w:1,h:1,html:'fake'}],[{w:1,h:1},{w:1,h:1}]])bad(m.defineSurface({...home,sections:[{...home.sections[0],allowedShapes}]}),'invalid-shapes');
let touched=false;const accessor={...home};Object.defineProperty(accessor,'id',{get(){touched=true;return home.id},enumerable:true});
bad(m.defineSurface(accessor),'invalid-surface');check(!touched,'descriptor getter never called');

ok(m.validateGrid(home,bounded),'bounded grid');
ok(m.validateGrid(home,{columns:1,rows:0}),'empty usable vertical space');
ok(m.validateGrid(page,scroll),'scroll grid no artificial row limit');
for(const grid of [{columns:0,rows:6},{columns:2.1,rows:6},{columns:8,rows:-1},{columns:8,rows:null},{columns:8,rows:6,viewportPixels:300}])bad(m.validateGrid(home,grid),'invalid-grid');
bad(m.validateGrid(page,{columns:8,rows:6}),'invalid-grid');

ok(m.validatePlacement(home,bounded,a),'counter');
ok(m.validatePlacement(home,bounded,b),'horizontal chart');
ok(m.validatePlacement(home,bounded,cell('edge','chart',0,3,8,3)),'fits exactly');
bad(m.validatePlacement(home,bounded,cell('bad','chart',0,0,3,2)),'shape-not-allowed');
bad(m.validatePlacement(home,bounded,cell('bad','chart',0,0,1,1)),'shape-outside-limits');
bad(m.validatePlacement(home,bounded,cell('bad','counter',0,0,4,1)),'shape-outside-limits');
bad(m.validatePlacement(home,bounded,cell('bad','counter',8,0,1,1)),'out-of-bounds');
bad(m.validatePlacement(home,bounded,cell('bad','counter',0,6,1,1)),'out-of-bounds');
bad(m.validatePlacement(home,bounded,cell('bad','counter',0,0,1,1.5)),'invalid-placement');
bad(m.validatePlacement(home,bounded,{...a,x:-1}),'invalid-placement');
bad(m.validatePlacement(home,bounded,{...a,x:Number.MAX_SAFE_INTEGER}),'invalid-placement');
bad(m.validatePlacement(home,bounded,{...a,y:NaN}),'invalid-placement');
bad(m.validatePlacement(home,bounded,{...a,instanceId:''}),'invalid-placement');
bad(m.validatePlacement(home,bounded,{...a,sectionType:'unknown'}),'unknown-section');
bad(m.validatePlacement(home,bounded,{...a,data:'fake record'}),'invalid-placement');
ok(m.validatePlacement(page,scroll,form),'scroll preserves content below first viewport');
ok(m.validatePlacement(page,scroll,table),'width greater than 16 permitted by descriptor');
bad(m.validatePlacement(page,scroll,{...table,x:1}),'out-of-bounds');

check(m.overlaps(a,b)===false,'horizontal contact');
check(m.overlaps(a,c)===false,'vertical contact');
check(m.overlaps(a,{...a})===true,'same rectangle overlaps');
check(m.overlaps(a,{...b,x:0})===true,'partial collision');
check(m.overlaps(a,{x:0,y:0,w:0,h:1})===null,'invalid geometry distinguishable');
check(m.overlaps(null,b)===null,'missing rect invalid');
const valid=hc([a,b,c]);const original=JSON.stringify(valid),v=ok(m.validateCandidate(home,bounded,valid),'valid candidate');
check(JSON.stringify(valid)===original,'candidate not mutated');
check(Object.isFrozen(v)&&Object.isFrozen(v.placements)&&v.placements.every(Object.isFrozen),'candidate snapshot frozen');
check(v.placements[0]!==a&&v.placements!==valid.placements,'no shared mutable references');
assert.throws(()=>{v.placements[0].x=9},TypeError);n++;
ok(m.validateCandidate(home,bounded,hc([])),'initial Home empty');
ok(m.validateCandidate(home,{columns:1,rows:0},hc([])),'zero rows empty valid');
bad(m.validateCandidate(home,{columns:1,rows:0},hc([a])),'out-of-bounds');
ok(m.validateCandidate(page,scroll,pc([form,table])),'required work sections retained');
bad(m.validateCandidate(page,scroll,pc([table])),'missing-required-section');
bad(m.validateCandidate(page,scroll,pc([form,table,{...form,instanceId:'form-2',y:49}])),'section-cardinality');
bad(m.validateCandidate(home,bounded,hc([a,{...c,instanceId:'a'}])),'duplicate-instance');
const col=bad(m.validateCandidate(home,bounded,hc([a,{...b,x:0}])),'collision');
check(col.index===1&&col.otherIndex===0,'stable collision indexes');
bad(m.validateCandidate(home,bounded,hc([a,{...a,instanceId:'d',w:0}])),'invalid-placement');
const stale=hc([a],{baseRevision:47});
check(ok(m.validateCandidate(home,bounded,stale),'revision syntax only').baseRevision===47,'revision preserved, no persistence claim');
for(const patch of [{surfaceId:page.id},{schemaVersion:2},{baseRevision:-1},{baseRevision:1.5},{baseRevision:'1'},{viewportClass:'https://example.test'},{placements:null},{ownerId:'some-account'},{params:{spv:'fixture'}}])bad(m.validateCandidate(home,bounded,hc([a],patch)),'invalid-candidate');
const many=Array.from({length:15},(_,i)=>cell('i-'+i,'counter',i%5,Math.floor(i/5),1,1));
check(ok(m.validateCandidate(home,{columns:5,rows:3},hc(many)),'no global twelve-widget limit').placements.length===15,'all instances kept');
bad(m.validateCandidate(home,{columns:4,rows:3},hc(many)),'out-of-bounds');
check(JSON.stringify(hc(many))===JSON.stringify(candidate(home.id,many)),'failed validation never changes caller data');

 // Independent discrete-cell oracle. Deterministic 2D cases, no randomness/time.
 const occupies=r=>{const set=new Set();for(let x=r.x;x<r.x+r.w;x++)for(let y=r.y;y<r.y+r.h;y++)set.add(x+','+y);return set};
 for(let x=0;x<4;x++)for(let y=0;y<4;y++)for(let wi=1;wi<=3;wi++)for(let he=1;he<=3;he++){
   const r={x,y,w:wi,h:he},fixed={x:2,y:2,w:2,h:2};
   const other=occupies(fixed),expected=[...occupies(r)].some(k=>other.has(k));
   check(m.overlaps(r,fixed)===expected&&m.overlaps(fixed,r)===expected,'oracle overlap '+JSON.stringify(r));
 }
check(!/localStorage|sessionStorage|fetch\s*\(|document\.|innerHTML|eval\s*\(/.test(src),'pure model source');
console.log(n+' comprobaciones Aurora Layout Model P1 correctas (esquemas y geometría, sin DOM, red ni DB).');
