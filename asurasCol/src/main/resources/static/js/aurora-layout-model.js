/* Aurora Layout Model v1 (6.2 P1)
 * Pure geometry and schema validation. No DOM, storage, queries, account data,
 * renderer execution or automatic placement. P2 owns moves and reflow.
 */
(()=>{
 'use strict';
 const VERSION=1;
 const record=o=>o!==null&&typeof o==='object'&&(Object.getPrototypeOf(o)===Object.prototype||Object.getPrototypeOf(o)===null);
 const own=(o,k)=>Object.hasOwn(o,k);
 const fields=(o,required,optional=[])=>{
   if(!record(o)||!required.every(k=>own(o,k)))return false;
   const allowed=new Set([...required,...optional]);
   return Reflect.ownKeys(o).every(k=>typeof k==='string'&&allowed.has(k)&&Object.getOwnPropertyDescriptor(o,k)?.get===undefined&&Object.getOwnPropertyDescriptor(o,k)?.set===undefined);
 };
 const token=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(v);
 const nonnegative=v=>Number.isSafeInteger(v)&&v>=0;
 const positive=v=>nonnegative(v)&&v>0;
 const success=value=>Object.freeze({ok:true,value});
 const failure=(code,index,otherIndex)=>Object.freeze({ok:false,error:Object.freeze({code,...(index===undefined?{}:{index}),...(otherIndex===undefined?{}:{otherIndex})})});
 const freezeList=a=>Object.freeze(a.map(v=>Object.freeze(v)));
 const shape=(o)=>fields(o,['w','h'])&&positive(o.w)&&positive(o.h);
 const dims=(s,w,h)=>positive(w)&&positive(h)&&w>=s.minW&&w<=s.maxW&&h>=s.minH&&h<=s.maxH;
 const allowedShape=(s,w,h)=>dims(s,w,h)&&(!s.allowedShapes||s.allowedShapes.some(d=>d.w===w&&d.h===h));

 function defineSurface(raw){
   if(!fields(raw,['id','schemaVersion','placementPolicy','sections'])||!token(raw.id)||raw.schemaVersion!==VERSION||!['bounded','scroll'].includes(raw.placementPolicy)||!Array.isArray(raw.sections))return failure('invalid-surface');
   const sections=[],seen=new Set();
   for(let i=0;i<raw.sections.length;i++){
     const s=raw.sections[i];
     if(!fields(s,['id','summaryRenderer','fullRenderer','minW','minH','maxW','maxH','minInstances','maxInstances'],['allowedShapes'])||!token(s.id)||!token(s.summaryRenderer)||!token(s.fullRenderer))return failure('invalid-section',i);
     if(seen.has(s.id))return failure('duplicate-section',i);
     if(!positive(s.minW)||!positive(s.minH)||!positive(s.maxW)||!positive(s.maxH)||s.maxW<s.minW||s.maxH<s.minH)return failure('invalid-limits',i);
     if(!nonnegative(s.minInstances)||!(s.maxInstances===null||(positive(s.maxInstances)&&s.maxInstances>=s.minInstances)))return failure('invalid-cardinality',i);
     let allowedShapes;
     if(own(s,'allowedShapes')){
       if(!Array.isArray(s.allowedShapes)||!s.allowedShapes.length)return failure('invalid-shapes',i);
       const used=new Set(),shapes=[];
       for(const d of s.allowedShapes){
         if(!shape(d)||!dims(s,d.w,d.h))return failure('invalid-shapes',i);
         const key=d.w+':'+d.h;if(used.has(key))return failure('invalid-shapes',i);
         used.add(key);shapes.push({w:d.w,h:d.h});
       }
       allowedShapes=freezeList(shapes);
     }
     seen.add(s.id);
     sections.push({id:s.id,summaryRenderer:s.summaryRenderer,fullRenderer:s.fullRenderer,minW:s.minW,minH:s.minH,maxW:s.maxW,maxH:s.maxH,minInstances:s.minInstances,maxInstances:s.maxInstances,...(allowedShapes?{allowedShapes}:{})});
   }
   return success(Object.freeze({id:raw.id,schemaVersion:VERSION,placementPolicy:raw.placementPolicy,sections:freezeList(sections)}));
 }

 function gridFor(surface,grid){
   if(!fields(grid,['columns','rows'])||!positive(grid.columns))return failure('invalid-grid');
   if(surface.placementPolicy==='bounded'?!nonnegative(grid.rows):grid.rows!==null)return failure('invalid-grid');
   return success(Object.freeze({columns:grid.columns,rows:grid.rows}));
 }
 function rectangle(p){
   return nonnegative(p?.x)&&nonnegative(p?.y)&&positive(p?.w)&&positive(p?.h)&&Number.isSafeInteger(p.x+p.w)&&Number.isSafeInteger(p.y+p.h);
 }
 // Half-open rectangles [x,x+w) x [y,y+h). Touching edges is not overlap.
 // Null means invalid geometry, never "safe to place".
 function overlaps(a,b){
   if(!rectangle(a)||!rectangle(b))return null;
   return a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
 }
 function placementFor(types,grid,p,index){
   if(!fields(p,['instanceId','sectionType','x','y','w','h'])||!token(p.instanceId)||!token(p.sectionType)||!rectangle(p))return failure('invalid-placement',index);
   const s=types.get(p.sectionType);if(!s)return failure('unknown-section',index);
   if(!dims(s,p.w,p.h))return failure('shape-outside-limits',index);
   if(!allowedShape(s,p.w,p.h))return failure('shape-not-allowed',index);
   if(p.x+p.w>grid.columns||(grid.rows!==null&&p.y+p.h>grid.rows))return failure('out-of-bounds',index);
   return success(Object.freeze({instanceId:p.instanceId,sectionType:p.sectionType,x:p.x,y:p.y,w:p.w,h:p.h}));
 }
 function validateGrid(surface,grid){
   const schema=defineSurface(surface);return schema.ok?gridFor(schema.value,grid):schema;
 }
 function validatePlacement(surface,grid,p){
   const schema=defineSurface(surface);if(!schema.ok)return schema;
   const limits=gridFor(schema.value,grid);if(!limits.ok)return limits;
   return placementFor(new Map(schema.value.sections.map(s=>[s.id,s])),limits.value,p);
 }
 function validateCandidate(surface,grid,raw){
   const schema=defineSurface(surface);if(!schema.ok)return schema;
   const s=schema.value,limits=gridFor(s,grid);if(!limits.ok)return limits;
   if(!fields(raw,['schemaVersion','surfaceId','baseRevision','viewportClass','placements'])||raw.schemaVersion!==VERSION||raw.surfaceId!==s.id||!nonnegative(raw.baseRevision)||!token(raw.viewportClass)||!Array.isArray(raw.placements))return failure('invalid-candidate');
   const types=new Map(s.sections.map(t=>[t.id,t])),instances=new Set(),counts=new Map(),placements=[];
   for(let i=0;i<raw.placements.length;i++){
     const r=placementFor(types,limits.value,raw.placements[i],i);if(!r.ok)return r;
     const p=r.value;if(instances.has(p.instanceId))return failure('duplicate-instance',i);
     instances.add(p.instanceId);const count=(counts.get(p.sectionType)||0)+1;counts.set(p.sectionType,count);
     const t=types.get(p.sectionType);if(t.maxInstances!==null&&count>t.maxInstances)return failure('section-cardinality',i);
     placements.push(p);
   }
   for(let i=0;i<s.sections.length;i++)if((counts.get(s.sections[i].id)||0)<s.sections[i].minInstances)return failure('missing-required-section',i);
   for(let i=0;i<placements.length;i++)for(let j=0;j<i;j++)if(overlaps(placements[i],placements[j]))return failure('collision',i,j);
   return success(Object.freeze({schemaVersion:VERSION,surfaceId:s.id,baseRevision:raw.baseRevision,viewportClass:raw.viewportClass,placements:Object.freeze(placements)}));
 }

 window.AuroraLayoutModel=Object.freeze({version:VERSION,defineSurface,validateGrid,validatePlacement,validateCandidate,overlaps});
})();
