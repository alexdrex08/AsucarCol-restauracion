/* Aurora Layout Placement v1 (6.2 P2)
 * Deterministic, bounded reflow with a pinned requested rectangle. Pure geometry.
 * A transaction represents one gesture, not saving the user's layout.
 */
(()=>{
 'use strict';
 const model=window.AuroraLayoutModel;
 if(!model||model.version!==1)return;
 const MAX=Number.MAX_SAFE_INTEGER,LOCAL_WORK=10000,REFLOW_WORK=50000,EXACT_CELLS=256n;
 const own=(o,k)=>Object.hasOwn(o,k);
 const fields=(o,required,optional=[])=>{
   if(!o||typeof o!=='object'||![Object.prototype,null].includes(Object.getPrototypeOf(o))||!required.every(k=>own(o,k)))return false;
   const allowed=new Set([...required,...optional]);
   return Reflect.ownKeys(o).every(k=>typeof k==='string'&&allowed.has(k)&&own(Object.getOwnPropertyDescriptor(o,k),'value'));
 };
 const pass=value=>Object.freeze({ok:true,value});
 const fail=(code,fallback=null,error)=>Object.freeze({ok:false,error:Object.freeze({...(error||{}),code}),fallback});
 const compare=(a,b)=>a<b?-1:a>b?1:0;
 const reading=(a,b)=>compare(a.y,b.y)||compare(a.x,b.x)||compare(a.instanceId,b.instanceId);
 const area=p=>BigInt(p.w)*BigInt(p.h);
 const largest=(a,b)=>compare(area(b),area(a))||reading(a,b);
 const same=(a,b)=>a&&b&&a.sectionType===b.sectionType&&a.x===b.x&&a.y===b.y&&a.w===b.w&&a.h===b.h;
 const spend=b=>{if(b.left===0){b.exhausted=true;return false;}b.left--;return true;};
 const budget=left=>({left,exhausted:false});
 const inside=(v,max)=>Math.min(max,Math.max(0,v));
 function fits(rect,placed,work){
   if(!spend(work))return false;
   for(const p of placed){if(!spend(work))return false;if(model.overlaps(rect,p)!==false)return false;}
   return true;
 }
 // For compact finite grids enumerate all origins; otherwise use preferred,
 // grid edges and the edges of already placed rectangles. No iteration across
 // massive coordinate ranges. Search order is stable across repeated calls.
 function options(p,grid,placed,work){
   if(!spend(work))return null;
   const maxX=grid.columns-p.w,maxY=grid.rows===null?MAX-p.h:grid.rows-p.h;
   if(maxX<0||maxY<0)return null;
   const px=inside(p.x,maxX),py=inside(p.y,maxY);
   const xs=new Set([0,px,maxX]),ys=new Set([0,py]);
   if(grid.rows!==null)ys.add(maxY);
   if(grid.rows!==null&&(BigInt(maxX)+1n)*(BigInt(maxY)+1n)<=EXACT_CELLS){
     for(let x=0;x<=maxX;x++)xs.add(x);
     for(let y=0;y<=maxY;y++)ys.add(y);
   }else{
     for(const q of placed){
       if(!spend(work))return null;
       xs.add(inside(q.x+q.w,maxX));xs.add(inside(q.x-p.w,maxX));
       ys.add(inside(q.y+q.h,maxY));ys.add(inside(q.y-p.h,maxY));
     }
   }
   // Merge rows of sorted horizontal origins with a small min-heap. This
   // yields nearest origins lazily instead of materializing a whole x/y product.
   const xOrder=[...xs].sort((a,b)=>compare(Math.abs(a-px),Math.abs(b-px))||compare(a,b));
   const heap=[],order=(a,b)=>compare(a.distance,b.distance)||compare(a.y,b.y)||compare(a.x,b.x);
   const node=(y,i)=>({y,i,x:xOrder[i],distance:BigInt(Math.abs(xOrder[i]-px))+BigInt(Math.abs(y-py))});
   function push(v){
     let i=heap.length;heap.push(v);
     while(i>0){const parent=(i-1)>>1;if(order(heap[parent],heap[i])<=0)break;[heap[parent],heap[i]]=[heap[i],heap[parent]];i=parent;}
   }
   function pop(){
     const top=heap[0],tail=heap.pop();if(!heap.length)return top;
     heap[0]=tail;let i=0;
     for(;;){let k=i,l=2*i+1,r=l+1;if(l<heap.length&&order(heap[l],heap[k])<0)k=l;if(r<heap.length&&order(heap[r],heap[k])<0)k=r;if(k===i)break;[heap[k],heap[i]]=[heap[i],heap[k]];i=k;}
     return top;
   }
   for(const y of ys){if(!spend(work))return null;push(node(y,0));}
   return {next(){
     if(!heap.length||!spend(work))return null;
     const a=pop();if(a.i+1<xOrder.length)push(node(a.y,a.i+1));
     return {...p,x:a.x,y:a.y};
   }};

 }
 function localPack(target,others,grid,work){
   const fixed=[target],displaced=[];
   for(const p of others){
     if(!spend(work))return null;
     (model.overlaps(p,target)?displaced:fixed).push(p);
   }
   // The initial arrangement was valid: cards not hit by target are fixed.
   for(const p of displaced.sort(reading)){
     const opts=options(p,grid,fixed,work);let next;
     do{next=opts?.next();if(!next)return null;}while(!fits(next,fixed,work)&&!work.exhausted);
     if(work.exhausted)return null;
     fixed.push(next);
   }
   return fixed;
 }
 // Iterative backtracking, largest area first, no recursion over user sections.
 // Stops at a finite computation budget. Failure is not proof of impossibility
 // in large grids where origins are edge-derived.
 function fullPack(target,others,grid,work){
   const queue=others.slice().sort(largest),placed=[target],stack=[];
   let depth=0;
   while(depth>=0){
     if(depth===queue.length)return placed;
     if(!spend(work))return null;
     if(!stack[depth])stack[depth]={origins:options(queue[depth],grid,placed,work)};
     if(work.exhausted)return null;
     const next=stack[depth].origins?.next();
     if(next){
       if(fits(next,placed,work)){placed.push(next);depth++;}
       if(work.exhausted)return null;
     }else{
       stack.pop();depth--;if(depth>=0)placed.pop();
     }
   }
   return null;
 }
 function ready(surface,grid,current){
   const s=model.defineSurface(surface);if(!s.ok)return fail(s.error.code,null,s.error);
   const g=model.validateGrid(s.value,grid);if(!g.ok)return fail(g.error.code,null,g.error);
   const c=model.validateCandidate(s.value,g.value,current);if(!c.ok)return fail('invalid-base',null,c.error.code==='invalid-base'?undefined:{detail:c.error.code});
   return pass(Object.freeze({surface:s.value,grid:g.value,candidate:c.value}));
 }
 function result(base,candidate,strategy){
   const old=new Map(base.placements.map(p=>[p.instanceId,p])),next=new Map(candidate.placements.map(p=>[p.instanceId,p]));
   const changes=[...candidate.placements.filter(p=>!same(old.get(p.instanceId),p)).map(p=>p.instanceId),...base.placements.filter(p=>!next.has(p.instanceId)).map(p=>p.instanceId)];
   return pass(Object.freeze({candidate,strategy,changedInstances:Object.freeze(changes)}));
 }
 function propose(surface,grid,current,op){
   const start=ready(surface,grid,current);if(!start.ok)return start;
   const {candidate:base,surface:s,grid:g}=start.value;
   if(!op||typeof op!=='object'||!own(op,'kind')||!own(Object.getOwnPropertyDescriptor(op,'kind'),'value'))return fail('invalid-operation',base);
   const kind=op.kind;
   const required={move:['kind','instanceId','x','y'],resize:['kind','instanceId','w','h'],add:['kind','placement'],remove:['kind','instanceId']};
   if(typeof kind!=='string'||!own(required,kind)||!fields(op,required[kind],kind==='resize'?['x','y']:[]))return fail('invalid-operation',base);
   if(kind==='resize'&&own(op,'x')!==own(op,'y'))return fail('invalid-operation',base);
   const original=base.placements.find(p=>p.instanceId===op.instanceId);
   if(kind!=='add'&&!original)return fail('unknown-instance',base);
   let target=null,desired;
   if(kind==='remove'){
     desired=base.placements.filter(p=>p!==original);
   }else{
     const raw=kind==='add'?op.placement:kind==='move'?{...original,x:op.x,y:op.y}:{...original,w:op.w,h:op.h,...(own(op,'x')?{x:op.x,y:op.y}:{})};
     const validated=model.validatePlacement(s,g,raw);
     if(!validated.ok)return fail(validated.error.code,base,validated.error);
     target=validated.value;
     if(kind==='add'&&base.placements.some(p=>p.instanceId===target.instanceId))return fail('duplicate-instance',base);
     desired=kind==='add'?[...base.placements,target]:base.placements.map(p=>p===original?target:p);
   }
   const direct=model.validateCandidate(s,g,{...base,placements:desired});
   if(direct.ok)return result(base,direct.value,'direct');
   if(direct.error.code!=='collision'||!target)return fail(direct.error.code,base,direct.error);
   if(g.rows!==null&&desired.reduce((sum,p)=>sum+area(p),0n)>BigInt(g.columns)*BigInt(g.rows))return fail('no-space',base);
   const others=desired.filter(p=>p!==target),local=budget(LOCAL_WORK),global=budget(REFLOW_WORK);
   let packed=localPack(target,others,g,local),strategy='local-reflow';
   if(!packed){packed=fullPack(target,others,g,global);strategy='full-reflow';}
   if(!packed)return fail(global.exhausted?'search-budget-exhausted':'no-placement-found',base);
   const byId=new Map(packed.map(p=>[p.instanceId,p]));
   const final=model.validateCandidate(s,g,{...base,placements:desired.map(p=>byId.get(p.instanceId))});
   if(!final.ok)return fail('internal-invalid-layout',base);
   return result(base,final.value,strategy);
 }
 function beginTransaction(surface,grid,current){
   const start=ready(surface,grid,current);if(!start.ok)return start;
   const {surface:s,grid:g,candidate:initial}=start.value;
   let lastValid=initial,phase='editing';
   function preview(op){
     if(phase!=='editing')return fail('transaction-closed',lastValid);
     // Every pointer sample is relative to the original gesture, avoiding drift.
     const proposed=propose(s,g,initial,op);
     if(proposed.ok){lastValid=proposed.value.candidate;return proposed;}
     return fail(proposed.error.code,lastValid,proposed.error);
   }
   function drop(){if(phase!=='editing')return fail('transaction-closed',lastValid);phase='dropped';return pass(lastValid);}
   function cancel(){if(phase!=='editing')return fail('transaction-closed',lastValid);phase='cancelled';lastValid=initial;return pass(initial);}
   return pass(Object.freeze({preview,drop,cancel,state:()=>Object.freeze({phase,initial,lastValid})}));
 }
 window.AuroraLayoutPlacement=Object.freeze({version:1,propose,beginTransaction});
})();
