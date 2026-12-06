(() => {
 'use strict';
 // Native details remain usable without script; do not clone/move any form.
 const reduce=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const animations=new WeakMap();
 for(const details of document.querySelectorAll('details.glass-disclosure, details.analytics-detail, details.ag-analytics-note')){
   const summary=details.querySelector(':scope > summary');
   const body=details.querySelector(':scope > .glass-disclosure-body, :scope > .ag-motion-body');
   if(!summary||!body||typeof body.animate!=='function')continue;
   const stop=()=>{const old=animations.get(details);if(old){old.cancel();animations.delete(details);}};
   summary.addEventListener('click',e=>{
     if(e.target.closest('a,button,input,select,textarea'))return;
     stop();
     if(!details.open||reduce())return;
     // Defer native close only for a short exit animation.
     e.preventDefault();
     const a=body.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-4px)'}],{duration:140,easing:'ease-in',fill:'none'});
     animations.set(details,a);
     a.onfinish=()=>{if(animations.get(details)!==a)return;animations.delete(details);if(body.contains(document.activeElement))summary.focus();details.open=false;};
   });
   details.addEventListener('toggle',()=>{
     stop();
     if(details.open&&!reduce()){
       const a=body.animate([{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'cubic-bezier(.2,.75,.25,1)'});
       animations.set(details,a);a.onfinish=()=>{if(animations.get(details)===a)animations.delete(details);};
     }
   });
 }
 for(const button of document.querySelectorAll('[data-ag-step]')){
   const input=document.getElementById(button.dataset.agTarget);
   if(!(input instanceof HTMLInputElement)||input.type!=='number')continue;
   button.addEventListener('click',()=>{
     if(input.disabled||input.readOnly)return;
     const min=input.min===''?0:Number(input.min),max=input.max===''?Number.MAX_SAFE_INTEGER:Number(input.max);
     const value=input.value===''?0:input.valueAsNumber;
     if(!Number.isFinite(value))return;
     input.value=String(Math.min(max,Math.max(min,Math.trunc(value)+Number(button.dataset.agStep))));
     input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
   });
 }
 // Ring clamps its graphic, but actual text retains values above 100%.
 for(const ring of document.querySelectorAll('[data-ag-progress]')){
   const number=ring.dataset.agProgress;
   const fill=ring.querySelector('.ag-ring-fill');
   if(!fill||number==null||number.trim()==='')continue;
   const raw=Number(number);
   if(Number.isFinite(raw))fill.setAttribute('stroke-dasharray',Math.max(0,Math.min(100,raw))+' 100');
 }
})();