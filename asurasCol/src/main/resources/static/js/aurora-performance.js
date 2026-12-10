/* Local aggregate timings; no telemetry transmission, persistence or new requests. */
(()=>{
 'use strict';
 const samples=new Map(),MAX=40;
 function start(kind){
   if(!['navigation','remote-open','live-sync'].includes(kind))return ()=>{};
   const t=performance.now();let done=false;
   return ()=>{if(done)return;done=true;const ms=Math.max(0,performance.now()-t);const values=samples.get(kind)||[];values.push(ms);if(values.length>MAX)values.shift();samples.set(kind,values);};
 }
 function diagnostics(){
   const timing={};for(const [kind,values] of samples){const sorted=[...values].sort((a,b)=>a-b);timing[kind]={count:values.length,meanMs:Math.round(values.reduce((a,b)=>a+b,0)/values.length),p95Ms:Math.round(sorted[Math.ceil(sorted.length*.95)-1]),maxMs:Math.round(sorted.at(-1))};}
   return {timing,textures:window.AuroraTextures?.diagnostics(),scrollEdges:window.AuroraScrollEdges?.diagnostics(),optics:window.AuroraOptics?.diagnostics(),core:window.AuroraCore?.diagnostics(),workspace:window.AuroraWorkspace?.diagnostics(),notifications:window.AuroraNotifications?.diagnostics()};
 }
 window.AuroraPerformance=Object.freeze({start,diagnostics,reset:()=>samples.clear()});
})();
