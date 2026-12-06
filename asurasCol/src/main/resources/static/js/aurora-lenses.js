/* Original Aurora lens field. References: shuding/liquid-glass, glass-refraction.
   Generates only a mathematical displacement texture; never captures page pixels. */
(() => {
 'use strict';
 const ns='http://www.w3.org/2000/svg';
 const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 function field(x,y,w,h,r){
   // Signed distance to a rounded rectangle. The normal is evaluated at each sample.
   const d=(a,b)=>{
     const u=Math.abs(a-w/2)-(w/2-r),v=Math.abs(b-h/2)-(h/2-r);
     return Math.hypot(Math.max(u,0),Math.max(v,0))+Math.min(Math.max(u,v),0)-r;
   };
   const depth=-d(x,y),band=Math.min(12,h*.28);
   const t=clamp(1-depth/band,0,1);
   const amount=t*t*(3-2*t);
   const dx=d(x+.5,y)-d(x-.5,y),dy=d(x,y+.5)-d(x,y-.5);
   const len=Math.hypot(dx,dy)||1;
   return [Math.round(128+112*amount*dx/len),Math.round(128+112*amount*dy/len)];
 }
 const svg=(tag,attrs={})=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
 const instances=new WeakMap();let sequence=0;
 const reduced=()=>['(prefers-reduced-transparency: reduce)','(prefers-contrast: more)','(forced-colors: active)'].some(q=>matchMedia(q).matches);
 function mount(el){
   if(instances.has(el))return instances.get(el);
   let raf=0,dead=false,defsRoot=null,key='',lastPointer=null;
   const id='ag-lens-'+(++sequence);
   const senseUpdate=()=>{const map=defsRoot?.querySelector('feDisplacementMap');if(map)map.setAttribute('scale',String(2+10*(window.AuroraCristalSense?.actual()??50)/100));};
   const clear=()=>{defsRoot?.remove();defsRoot=null;el.style.removeProperty('backdrop-filter');el.style.removeProperty('-webkit-backdrop-filter');el.classList.remove('ag-lens-refracted');key='';};
   const refresh=()=>{
     if(dead||raf)return;
     raf=requestAnimationFrame(()=>{
       raf=0;
       if(lastPointer){
         const box=el.getBoundingClientRect();
         if(box.width&&box.height){
           el.style.setProperty('--ag-light-x',clamp((lastPointer.x-box.left)/box.width*100,0,100)+'%');
           el.style.setProperty('--ag-light-y',clamp((lastPointer.y-box.top)/box.height*100,0,100)+'%');
         }
       }
       // SVG backdrop URLs are not consistently rendered by all engines.
       // Restrict the experiment to small surfaces on Chromium; retain CSS fallback elsewhere.
       if(reduced()||!/(Chrome|Chromium|Edg)\//.test(navigator.userAgent)||!CSS.supports('backdrop-filter','url(#'+id+') blur(2px)')){if(defsRoot)clear();return;}
       const w=Math.round(el.offsetWidth),h=Math.round(el.offsetHeight);
       if(w<20||h<20||w>260||h>100){if(defsRoot)clear();return;}
       const size=w+'x'+h;if(size===key)return;
       clear();
       try{
         const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
         const ctx=canvas.getContext('2d');if(!ctx)return;
         const image=ctx.createImageData(w,h);
         const radius=Math.min(h/2,w/2,22);
         for(let y=0;y<h;y++)for(let x=0;x<w;x++){
           const [red,green]=field(x+.5,y+.5,w,h,radius),i=(y*w+x)*4;
           image.data[i]=red;image.data[i+1]=green;image.data[i+2]=128;image.data[i+3]=255;
         }
         ctx.putImageData(image,0,0);
         defsRoot=svg('svg',{width:0,height:0,'aria-hidden':'true',focusable:'false',class:'ag-lens-defs'});
         const defs=svg('defs'),filter=svg('filter',{id,x:0,y:0,width:w,height:h,filterUnits:'userSpaceOnUse',primitiveUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'});
         const texture=svg('feImage',{x:0,y:0,width:w,height:h,preserveAspectRatio:'none',result:'field'});
         texture.setAttribute('href',canvas.toDataURL('image/png'));
         filter.append(texture,svg('feDisplacementMap',{in:'SourceGraphic',in2:'field',scale:2+10*(window.AuroraCristalSense?.actual()??50)/100,xChannelSelector:'R',yChannelSelector:'G'}));
         defs.append(filter);defsRoot.append(defs);document.body.append(defsRoot);
         el.style.setProperty('backdrop-filter','url(#'+id+') blur(var(--ag-sense-button-blur,5px)) saturate(var(--ag-sense-saturation,125%))');
         el.classList.add('ag-lens-refracted');key=size;
       }catch(e){clear();}
     });
   };
   const move=e=>{if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches||reduced())return;lastPointer={x:e.clientX,y:e.clientY};refresh();};
   const reset=()=>{lastPointer=null;el.style.removeProperty('--ag-light-x');el.style.removeProperty('--ag-light-y');};
   const queries=['(prefers-reduced-transparency: reduce)','(prefers-contrast: more)','(forced-colors: active)','(prefers-reduced-motion: reduce)'].map(q=>matchMedia(q));
   const preferences=()=>{reset();refresh();};
   queries.forEach(q=>q.addEventListener?.('change',preferences));
   const ro=typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;ro?.observe(el);
   el.classList.add('ag-lens');document.addEventListener('aurora:sense-change',senseUpdate);
   el.addEventListener('pointermove',move,{passive:true});el.addEventListener('pointerleave',reset);
   refresh();
   const api={refresh,destroy(){dead=true;document.removeEventListener('aurora:sense-change',senseUpdate);if(raf)cancelAnimationFrame(raf);ro?.disconnect();queries.forEach(q=>q.removeEventListener?.('change',preferences));el.removeEventListener('pointermove',move);el.removeEventListener('pointerleave',reset);reset();clear();el.classList.remove('ag-lens');instances.delete(el);}};
   instances.set(el,api);return api;
 }
 function scan(root=document){root.querySelectorAll('[data-ag-lens],#azoe-launch,#asuras-theme-toggle').forEach(mount);}
 window.AuroraLenses=Object.freeze({mount,scan,field,destroy:el=>instances.get(el)?.destroy()});scan();
})();