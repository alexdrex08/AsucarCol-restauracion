/* Aurora Workspace v2: original live-DOM funnel, inspired by UI Layouts Mac Genie. */
(() => {
 'use strict';
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const active=new Map(),samples=[];
 function measure(kind){
   if(typeof performance==='undefined'||typeof requestAnimationFrame!=='function')return ()=>{};
   const start=performance.now();let prev=start,frames=0,slow=0,worst=0,raf=0,finished=false;
   const tick=now=>{const gap=now-prev;prev=now;if(frames>0){worst=Math.max(worst,gap);if(gap>34)slow++;}frames++;raf=requestAnimationFrame(tick);};
   raf=requestAnimationFrame(tick);
   return ()=>{if(finished)return;finished=true;cancelAnimationFrame(raf);if(document.visibilityState!=='visible')return;samples.push({kind,ms:Math.round(performance.now()-start),frames,slow,worst:Math.round(worst)});if(samples.length>20)samples.shift();};
 }
 function diagnostics(){return {samples:samples.map(s=>({...s})),count:samples.length,slowGaps:samples.reduce((a,s)=>a+s.slow,0),maxGap:Math.max(0,...samples.map(s=>s.worst))};}
 function geometry(from,to,t){
   t=clamp(t,0,1);
   const left=[],right=[],steps=20,cx=to.left+to.width/2,cy=to.top+to.height/2;
   for(let i=0;i<=steps;i++){
     const r=i/steps,delay=(1-r)*.42,phase=smooth(clamp((t-delay)/(1-delay),0,1));
     const y=mix(from.top+r*from.height,cy+(r-.5)*Math.max(2,to.height*.25),smooth(t)),half=Math.max(1,to.width*.16);
     left.push([mix(from.left,cx-half,phase),y]);right.push([mix(from.left+from.width,cx+half,phase),y]);
   }
   const pts=left.concat(right.reverse()),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
   const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(1,Math.max(...xs)-x),h=Math.max(1,Math.max(...ys)-y);
   return {x,y,w,h,clip:'polygon('+pts.map(p=>((p[0]-x)/w*100).toFixed(3)+'% '+((p[1]-y)/h*100).toFixed(3)+'%').join(',')+')'};
 }
 function valid(r){return r&&[r.left,r.top,r.width,r.height].every(Number.isFinite)&&r.width>0&&r.height>0;}
 function cancel(el){const a=active.get(el);if(a){active.delete(el);a.animation.cancel();a.finish();}}
 function cancelAll(){for(const el of [...active.keys()])cancel(el);}
 function play(el,from,to,reverse,done=()=>{}){
   cancel(el);
   if(!el||!valid(from)||!valid(to)||reduced()||typeof el.animate!=='function'||!window.CSS?.supports('clip-path','polygon(0% 0%,100% 0%,100% 100%)')){done();return false;}
   const actual=el.getBoundingClientRect();if(!valid(actual)){done();return false;}
   const frames=[];
   for(let i=0;i<=32;i++){
     const p=i/32,t=reverse?1-p:p,g=geometry(from,to,t);
     frames.push({offset:p,transform:'translate('+(g.x-actual.left)+'px,'+(g.y-actual.top)+'px) scale('+(g.w/actual.width)+','+(g.h/actual.height)+')',clipPath:g.clip,opacity:t>.8?mix(1,.12,(t-.8)/.2):1});
   }
   const oldOrigin=el.style.transformOrigin,oldInert=el.inert;
   el.style.transformOrigin='top left';el.inert=true;el.classList.add('ag-genie-running');
   let finished=false,animation,stopMeasure=()=>{};
   const finish=()=>{if(finished)return;finished=true;stopMeasure();el.classList.remove('ag-genie-running');el.style.transformOrigin=oldOrigin;el.inert=oldInert;done();};
   try{animation=el.animate(frames,{duration:440,easing:'linear',fill:'both'});}catch(e){finish();return false;}
   stopMeasure=measure('genie');active.set(el,{animation,finish});
   animation.onfinish=()=>{if(active.get(el)?.animation!==animation)return;active.delete(el);animation.cancel();finish();};
   animation.oncancel=()=>{if(active.get(el)?.animation===animation){active.delete(el);finish();}};
   return true;
 }
 function magnify(dock){
   let frame=0,point=null;
   const clear=()=>{point=null;if(frame)cancelAnimationFrame(frame);frame=0;dock.querySelectorAll('.ag-dock-icon').forEach(b=>b.style.removeProperty('--ag-dock-scale'));};
   dock.addEventListener('pointermove',e=>{
     if(e.pointerType==='touch'||reduced())return;point=e.clientX;
     if(!frame)frame=requestAnimationFrame(()=>{frame=0;if(point===null)return;const values=[...dock.querySelectorAll('.ag-dock-icon')].map(b=>{const rect=b.getBoundingClientRect(),d=Math.abs(point-rect.left-rect.width/2);return [b,String(1+.38*Math.max(0,1-d/125)**2)];});for(const [b,value] of values)b.style.setProperty('--ag-dock-scale',value);});
   },{passive:true});
   dock.addEventListener('pointerleave',clear);dock.addEventListener('scroll',clear,{passive:true});
   matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',clear);
 }
 window.addEventListener?.('resize',cancelAll,{passive:true});
 window.visualViewport?.addEventListener('resize',cancelAll,{passive:true});
 window.AuroraGenie=Object.freeze({geometry,play,cancel,cancelAll,magnify,measure,diagnostics});
})();