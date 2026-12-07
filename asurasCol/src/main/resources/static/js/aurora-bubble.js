/* Bubble Pop: decorative, data-free glass silhouette. Never copies the window's content. */
(() => {
 'use strict';
 const active=new Set();
 function particles(rect,count=20){
   const result=[],w=rect.width,h=rect.height,p=2*(w+h);
   if(!(w>0&&h>0))return result;
   for(let i=0;i<count;i++){
     const d=p*(i+.5)/count;let x,y;
     if(d<w){x=d;y=0;}else if(d<w+h){x=w;y=d-w;}else if(d<2*w+h){x=2*w+h-d;y=h;}else{x=0;y=p-d;}
     const vx=x-w/2,vy=y-h/2,len=Math.hypot(vx,vy)||1,travel=16+(i%5)*6;
     result.push({x,y,dx:vx/len*travel,dy:vy/len*travel,size:2+(i%3)*1.4,delay:(i%4)*12});
   }return result;
 }
 function cancelAll(){for(const finish of [...active])finish();}
 function pop(layer,rect,z){
   if(!layer||!rect||!Number.isFinite(rect.width)||!Number.isFinite(rect.height)||rect.width<=0||rect.height<=0||matchMedia('(prefers-reduced-motion: reduce), (forced-colors: active)').matches)return false;
   // At most two bursts (e.g. dock + window), evict oldest on rapid actions.
   if(active.size>=2)[...active][0]();
   const wrap=document.createElement('div');wrap.className='ag-bubble-pop';wrap.inert=true;wrap.setAttribute('aria-hidden','true');
   Object.assign(wrap.style,{left:rect.left+'px',top:rect.top+'px',width:rect.width+'px',height:rect.height+'px',zIndex:z||'1'});
   const skin=document.createElement('div');skin.className='ag-bubble-skin';wrap.append(skin);
   for(const p of particles(rect,matchMedia('(pointer: coarse)').matches?12:20)){
     const dot=document.createElement('i');dot.className='ag-bubble-particle';
     Object.assign(dot.style,{left:p.x+'px',top:p.y+'px',width:p.size+'px',height:p.size+'px'});
     dot.style.setProperty('--ag-pop-x',p.dx+'px');dot.style.setProperty('--ag-pop-y',p.dy+'px');dot.style.animationDelay=p.delay+'ms';wrap.append(dot);
   }
   layer.append(wrap);
   const measure=window.AuroraGenie?.measure?.('bubble');
   let timer;const finish=()=>{if(!active.delete(finish))return;clearTimeout(timer);wrap.remove();measure?.();};
   active.add(finish);timer=setTimeout(finish,440);
   wrap.addEventListener('animationend',e=>{if(e.target===skin)finish();});
   return true;
 }
 window.addEventListener?.('pagehide',cancelAll);
 window.AuroraBubble=Object.freeze({pop,particles,cancelAll});
})();