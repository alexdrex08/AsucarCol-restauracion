/* 6.2 P2 — pure placement, reflow and gesture transaction regression.
 * Illustrative descriptors; independent compact-grid packing oracle. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js',n),'utf8');
const w={};for(const n of ['aurora-layout-model.js','aurora-layout-placement.js'])new Function('window',read(n))(w);
const model=w.AuroraLayoutModel,engine=w.AuroraLayoutPlacement;let n=0;
const check=(condition,msg)=>{assert.ok(condition,msg);n++};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const t=(id,extra={})=>({id,summaryRenderer:id+'-summary',fullRenderer:id+'-full',minW:1,minH:1,maxW:32,maxH:32,minInstances:0,maxInstances:null,...extra});
const surface=(policy='bounded',sections=[t('widget')])=>({id:'sample',schemaVersion:1,placementPolicy:policy,sections});
const s=surface(),grid={columns:5,rows:3};
const cell=(id,x,y,w=1,h=1,type='widget')=>({instanceId:id,sectionType:type,x,y,w,h});
const cand=(placements,patch={})=>({schemaVersion:1,surfaceId:'sample',baseRevision:9,viewportClass:'desktop',placements,...patch});
const base=cand([cell('a',0,0),cell('b',1,0),cell('c',4,2)]);
const move=(id,x,y)=>({kind:'move',instanceId:id,x,y});
const resize=(id,w,h,extra={})=>({kind:'resize',instanceId:id,w,h,...extra});
const at=(c,id)=>c.placements.find(p=>p.instanceId===id);
function ok(r,spec,g,expected,msg){
 check(r.ok,msg+': '+JSON.stringify(r.error));
 const c=r.value.candidate;check(model.validateCandidate(spec,g,c).ok,msg+' valid output');
 check(c.baseRevision===expected.baseRevision&&c.viewportClass===expected.viewportClass&&c.surfaceId===expected.surfaceId,msg+' metadata preserved');
 check(Object.isFrozen(c)&&Object.isFrozen(c.placements)&&c.placements.every(Object.isFrozen)&&Object.isFrozen(r.value.changedInstances),msg+' frozen result');
 return c;
}
function bad(r,code,fallback,msg=code){
 check(!r.ok&&r.error.code===code,msg+' '+JSON.stringify(r.error));
 check(same(r.fallback,fallback),msg+' fallback unchanged');
 return r;
}
check(engine.version===1&&Object.isFrozen(engine),'pure versioned API');
const initial=JSON.stringify(base);
let r=engine.propose(s,grid,base,move('a',0,1)),c=ok(r,s,grid,base,'direct move');
check(r.value.strategy==='direct'&&at(c,'a').y===1&&same(at(c,'b'),at(base,'b')),'direct move no neighboring changes');
check(same(r.value.changedInstances,['a']),'changes report only moved instance');
r=engine.propose(s,grid,base,move('a',0,0));c=ok(r,s,grid,base,'no-op');
check(r.value.changedInstances.length===0&&same(c,base),'no-op stable');
r=engine.propose(s,grid,base,move('a',1,0));c=ok(r,s,grid,base,'local reflow');
check(r.value.strategy==='local-reflow'&&at(c,'a').x===1&&at(c,'b').x===0&&at(c,'b').y===0,'nearest deterministic position and target pinned');
check(same(at(c,'c'),at(base,'c'))&&same(r.value.changedInstances,['a','b']),'unaffected instance retained');
check(same(r,engine.propose(s,grid,base,move('a',1,0))),'identical input produces identical result');
r=engine.propose(s,grid,base,resize('a',2,2));c=ok(r,s,grid,base,'resize reflow');
check(at(c,'a').x===0&&at(c,'a').y===0&&at(c,'a').w===2&&at(c,'a').h===2,'resize anchors original corner');
check(same(at(c,'c'),at(base,'c'))&&at(c,'b').w===1&&at(c,'b').h===1,'neighbors retain size');
r=engine.propose(s,grid,base,resize('a',2,1,{x:2,y:1}));c=ok(r,s,grid,base,'resize opposite handles');
check(at(c,'a').x===2&&at(c,'a').y===1&&at(c,'a').w===2,'explicit anchor accepted');
check(JSON.stringify(base)===initial,'input not mutated');

const packed=cand([cell('target',0,0),cell('wide',0,1,2,1),cell('one',2,0),cell('two',3,1)]),tight={columns:4,rows:2};
r=engine.propose(s,tight,packed,resize('target',2,2));c=ok(r,s,tight,packed,'full reflow needed');
check(r.value.strategy==='full-reflow'&&at(c,'target').x===0&&at(c,'target').w===2&&at(c,'target').h===2,'fallback full reflow pins target');
check(at(c,'wide').w===2&&c.placements.length===4&&c.placements.map(x=>x.instanceId).join()===packed.placements.map(x=>x.instanceId).join(),'all IDs, dimensions and array order retained');
check(same(r,engine.propose(s,tight,packed,resize('target',2,2))),'full reflow deterministic');

const filled=cand([cell('a',0,0),cell('b',1,0)]),small={columns:2,rows:1};
bad(engine.propose(s,small,filled,resize('a',2,1)),'no-space',filled);
const split=cand([cell('a',0,0,1,2),cell('b',1,0,2,1)]),splitGrid={columns:3,rows:2};
bad(engine.propose(s,splitGrid,split,move('a',1,0)),'no-placement-found',split,'space exists by area but not requested geometry');
for(const [op,code] of [[move('a',5,0),'out-of-bounds'],[move('a',-1,0),'invalid-placement'],[move('a',.2,0),'invalid-placement'],[resize('a',0,1),'invalid-placement'],[resize('a',33,1),'shape-outside-limits'],[resize('a',2,1,{x:1}),'invalid-operation'],[{kind:'swap',instanceId:'a'},'invalid-operation'],[move('ghost',0,0),'unknown-instance'],[{...move('a',1,0),ownerId:'fixture'},'invalid-operation'],[null,'invalid-operation'],[{kind:'constructor'},'invalid-operation']])bad(engine.propose(s,grid,base,op),code,base);
let touched=false;const getter=move('a',1,0);Object.defineProperty(getter,'x',{get(){touched=true;return 1},enumerable:true});
bad(engine.propose(s,grid,base,getter),'invalid-operation',base);check(!touched,'operation getters not executed');
bad(engine.propose(s,grid,cand([cell('a',0,0),cell('b',0,0)]),move('a',2,0)),'invalid-base',null);
const strict=surface('bounded',[t('widget',{allowedShapes:[{w:1,h:1},{w:2,h:1}]})]);
bad(engine.propose(strict,grid,base,resize('a',1,2)),'shape-not-allowed',base);
const empty=cand([]);r=engine.propose(s,grid,empty,{kind:'add',placement:cell('new',0,0)});c=ok(r,s,grid,empty,'add initial widget');
check(c.placements.length===1&&same(r.value.changedInstances,['new']),'add tracked');
bad(engine.propose(s,{columns:5,rows:0},empty,{kind:'add',placement:cell('new',0,0)}),'out-of-bounds',empty);
r=engine.propose(s,grid,base,{kind:'add',placement:cell('new',1,0)});c=ok(r,s,grid,base,'add reflow');
check(c.placements.length===4&&at(c,'new').x===1&&at(c,'new').y===0,'new placement pinned');
bad(engine.propose(s,grid,base,{kind:'add',placement:cell('a',3,0)}),'duplicate-instance',base);
bad(engine.propose(s,grid,base,{kind:'add',placement:cell('new',0,0,1,1,'unknown')}),'unknown-section',base);
const capped=surface('bounded',[t('widget',{maxInstances:3})]);
bad(engine.propose(capped,grid,base,{kind:'add',placement:cell('new',3,0)}),'section-cardinality',base);
r=engine.propose(s,grid,base,{kind:'remove',instanceId:'b'});c=ok(r,s,grid,base,'remove optional');
check(c.placements.length===2&&!at(c,'b')&&same(at(c,'c'),at(base,'c'))&&same(r.value.changedInstances,['b']),'remove cannot move others');
const mandatory=surface('bounded',[t('widget',{minInstances:3})]);
bad(engine.propose(mandatory,grid,base,{kind:'remove',instanceId:'b'}),'missing-required-section',base);

const scrolling=surface('scroll'),scrollGrid={columns:2,rows:null},scrollBase=cand([cell('a',0,0,2,1),cell('b',0,1,2,1),cell('c',0,500,2,1)]);
r=engine.propose(scrolling,scrollGrid,scrollBase,resize('a',2,3));c=ok(r,scrolling,scrollGrid,scrollBase,'scroll extends on reflow');
check(at(c,'a').h===3&&at(c,'b').y===3&&at(c,'c').y===500,'no finite height imposed, neighbor kept');
const hugeGrid={columns:Number.MAX_SAFE_INTEGER,rows:Number.MAX_SAFE_INTEGER},hugeBase=cand([cell('a',0,0),cell('b',1,0)]);
c=ok(engine.propose(s,hugeGrid,hugeBase,move('a',1,0)),s,hugeGrid,hugeBase,'huge coordinates edge search');
check(at(c,'b').x===0,'not iterating across massive grid');

const dense=cand(Array.from({length:400},(_,i)=>cell('dense-'+i,i%40,Math.floor(i/40))));
c=ok(engine.propose(s,{columns:40,rows:10},dense,move('dense-0',1,0)),s,{columns:40,rows:10},dense,'dense synthetic geometry');
check(c.placements.length===400&&at(c,'dense-1').x===0,'nearest vacant cell found without a fixed widget-count limit');
const sparse=cand(Array.from({length:100},(_,i)=>cell('sparse-'+i,i*2,i*2)));
c=ok(engine.propose(s,{columns:200,rows:200},sparse,move('sparse-0',2,2)),s,{columns:200,rows:200},sparse,'sparse synthetic geometry');
check(c.placements.length===100&&at(c,'sparse-0').x===2,'lazy origin ordering avoids huge cartesian enumeration');
// All rows have odd fragments around a pinned vertical strip; exhaustive
// attempts can hit the work budget. Do not claim a mathematical no-solution.
const hard=cand([cell('strip',0,0,1,5),...Array.from({length:10},(_,i)=>cell('domino-'+i,1+2*(i%2),Math.floor(i/2),2,1))]);
bad(engine.propose(s,{columns:5,rows:5},hard,move('strip',1,0)),'search-budget-exhausted',hard,'work budget limits difficult packing without mutation');


let tx=engine.beginTransaction(s,grid,base);check(tx.ok&&Object.isFrozen(tx.value),'begin gesture');tx=tx.value;
const first=tx.preview(move('a',1,0));check(first.ok,'valid preview');
const last=first.value.candidate;bad(tx.preview(move('a',99,0)),'out-of-bounds',last,'invalid preview exposes latest valid candidate');
check(same(tx.state().lastValid,last)&&tx.state().phase==='editing','invalid preview does not replace last valid');
const dropped=tx.drop();check(dropped.ok&&same(dropped.value,last)&&tx.state().phase==='dropped','drop returns last valid not rejected target');
bad(tx.preview(move('a',0,1)),'transaction-closed',last);bad(tx.cancel(),'transaction-closed',last);bad(tx.drop(),'transaction-closed',last);
tx=engine.beginTransaction(s,grid,base).value;const intermediate=tx.preview(move('a',1,0));check(intermediate.ok,'preview changes neighbors');
const final=tx.preview(move('a',0,1));check(final.ok&&same(final,engine.propose(s,grid,base,move('a',0,1))),'preview always relative to starting gesture, no drift');
check(same(tx.cancel().value,base)&&tx.state().phase==='cancelled','cancel restores all original sections');
tx=engine.beginTransaction(s,grid,base).value;bad(tx.preview(move('a',-1,0)),'invalid-placement',base);check(same(tx.drop().value,base),'all invalid previews drop original');
bad(engine.beginTransaction(s,grid,cand([cell('a',0,0),cell('b',0,0)])),'invalid-base',null);
const x=engine.beginTransaction(s,grid,base).value,y=engine.beginTransaction(s,grid,base).value;x.preview(move('a',1,0));check(same(y.state().lastValid,base),'independent gestures have no shared state');

// Compact-grid independent occupancy oracle with fixed target; deterministic fixtures.
let seed=20261216;const roll=k=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%k};
const g={columns:4,rows:3};const cells=p=>{const keys=[];for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++)keys.push(y*g.columns+x);return keys};
const places=(p)=>{const out=[];for(let y=0;y<=g.rows-p.h;y++)for(let x=0;x<=g.columns-p.w;x++)out.push({...p,x,y});return out};
const fits=(p,set)=>cells(p).every(v=>!set.has(v));
const merge=(set,p)=>new Set([...set,...cells(p)]);
function oracle(items,set){if(!items.length)return true;for(const q of places(items[0]))if(fits(q,set)&&oracle(items.slice(1),merge(set,q)))return true;return false;}
for(let i=0;i<120;i++){
 const original=[],occupied=new Set();for(let j=0;j<4;j++){
  const p=cell('i-'+j,0,0,1+roll(2),1+roll(2)),fitsList=places(p).filter(v=>fits(v,occupied));
  if(!fitsList.length)continue;const q=fitsList[roll(fitsList.length)];original.push(q);for(const k of cells(q))occupied.add(k);
 }
 const b=cand(original),target=original[0],nw=1+roll(3),nh=1+roll(2),nx=roll(g.columns-nw+1),ny=roll(g.rows-nh+1);
 const desired={...target,x:nx,y:ny,w:nw,h:nh},op=resize(target.instanceId,nw,nh,{x:nx,y:ny});
 const feasible=oracle(original.slice(1),new Set(cells(desired)));
 const a=engine.propose(s,g,b,op),repeat=engine.propose(s,g,b,op);
 check(a.ok===feasible,'matches independent exact oracle '+i+' '+JSON.stringify(a.error));
 check(same(a,repeat),'oracle deterministic '+i);
 if(a.ok){
  check(model.validateCandidate(s,g,a.value.candidate).ok,'oracle result valid '+i);
  check(same(at(a.value.candidate,target.instanceId),desired),'target pinned '+i);
  check(original.slice(1).every(q=>at(a.value.candidate,q.instanceId).w===q.w&&at(a.value.candidate,q.instanceId).h===q.h),'no resize of neighbors '+i);
 }else check(same(a.fallback,b),'oracle failure keeps original '+i);
}
check(!/localStorage|sessionStorage|fetch\s*\(|document\.|innerHTML|eval\s*\(/.test(read('aurora-layout-placement.js')),'no DOM, storage or network');
console.log(n+' comprobaciones Aurora Layout Placement P2 correctas (reflow y transacciones, sin DOM/red/DB).');
