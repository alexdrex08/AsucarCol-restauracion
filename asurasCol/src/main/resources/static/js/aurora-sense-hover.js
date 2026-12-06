/* One active decorative lens at a time. Foreground and controls remain untouched. */
(() => {
 'use strict';
 const ns='http://www.w3.org/2000/svg';
 const selector='.ag-window-header,.ag-workspace-dock,.ag-window-content .btn,main .btn,main .card,main .ag-budget-item,main .ag-week-compare,main [data-ag-sense-surface],.azoe-icon,.azoe-chip,.azoe-choice,.glass-quicklinks .btn';
 const excluded='.ag-lens,:disabled,.disabled,[aria-disabled="true"],.btn-close,.btn-link';
 const media=['(prefers-reduced-motion: reduce)','(prefers-reduced-transparency: reduce)','(prefers-contrast: more)','(forced-colors: active)'].map(q=>matchMedia(q));
 const disabled=()=>media.some(q=>q.matches);
 const create=(tag,attrs={})=>{const node=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>node.setAttribute(k,String(v)));return node;};
 let active=null,svgRoot=null,filterMap=null,ro=null,raf=0,point=null,seq=0,dirty=false;
 function clearFilter(){
   svgRoot?.remove();svgRoot=null;filterMap=null;
   if(active){active.classList.remove('ag-sense-refraction');active.style.removeProperty('--ag-sense-filter');}
 }
 function reset(){
   clearFilter();ro?.disconnect();ro=null;
   if(active){active.classList.remove('ag-sense-lit');active.style.removeProperty('--ag-light-x');active.style.removeProperty('--ag-light-y');}
   active=null;
 }
 function build(){
   clearFilter();
   if(!active||active.matches('.ag-window-header,.ag-workspace-dock')||disabled()||!window.AuroraLenses?.field||!/(Chrome|Chromium|Edg)\//.test(navigator.userAgent)||!CSS.supports('backdrop-filter','url(#ag-test) blur(5px)'))return;
   // Avoid nested backdrop roots, clipped content, large full-page containers and sticky controls.
   if(!active.matches('.btn,.azoe-icon,.azoe-chip,.azoe-choice')&&active.parentElement?.closest('.card,.glass-disclosure'))return;
   const w=active.offsetWidth,h=active.offsetHeight;
   if(w<20||h<20||w>1000||h>700)return;
   const cs=getComputedStyle(active);
   if(cs.position==='sticky'||cs.position==='fixed')return;
   const id='ag-sense-hover-'+(++seq);
   try{
     const canvas=document.createElement('canvas');
     const factor=Math.min(1,240/w,160/h),tw=Math.max(1,Math.round(w*factor)),th=Math.max(1,Math.round(h*factor));
     canvas.width=tw;canvas.height=th;const ctx=canvas.getContext('2d');if(!ctx)return;
     const img=ctx.createImageData(tw,th),radius=Math.min(w/2,h/2,parseFloat(cs.borderTopLeftRadius)||12);
     for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
       const [red,green]=window.AuroraLenses.field((x+.5)*w/tw,(y+.5)*h/th,w,h,radius);
       const i=(y*tw+x)*4;img.data[i]=red;img.data[i+1]=green;img.data[i+2]=128;img.data[i+3]=255;
     }
     ctx.putImageData(img,0,0);
     svgRoot=create('svg',{width:0,height:0,'aria-hidden':'true',focusable:'false',class:'ag-lens-defs'});
     const defs=create('defs'),filter=create('filter',{id,x:0,y:0,width:w,height:h,filterUnits:'userSpaceOnUse',primitiveUnits:'userSpaceOnUse','color-interpolation-filters':'sRGB'});
     const map=create('feImage',{width:w,height:h,preserveAspectRatio:'none',result:'map'});map.setAttribute('href',canvas.toDataURL('image/png'));
     filterMap=create('feDisplacementMap',{in:'SourceGraphic',in2:'map',scale:2+10*(window.AuroraCristalSense?.actual()??50)/100,xChannelSelector:'R',yChannelSelector:'G'});
     filter.append(map,filterMap);defs.append(filter);svgRoot.append(defs);document.body.append(svgRoot);
     const small=active.matches('.btn,.azoe-icon,.azoe-chip,.azoe-choice');
     active.style.setProperty('--ag-sense-filter','url(#'+id+') blur(var(--ag-sense-'+(small?'button-blur':'blur')+')) saturate(var(--ag-sense-saturation,125%))');
     active.classList.add('ag-sense-refraction');
   }catch(e){clearFilter();}
 }
 function draw(){
   raf=0;
   if(disabled()||!point){reset();return;}
   const target=point.target instanceof Element?point.target.closest(selector):null;
   const next=target&&!target.matches(excluded)?target:null;
   if(next!==active){
     reset();active=next;
     if(active){
       active.classList.add('ag-sense-lit');dirty=true;
       if(typeof ResizeObserver==='function'){ro=new ResizeObserver(()=>{dirty=true;queue();});ro.observe(active);}
     }
   }
   if(!active)return;
   if(!active.isConnected){reset();return;}
   const rect=active.getBoundingClientRect();if(!rect.width||!rect.height){reset();return;}
   const bound=v=>Math.max(0,Math.min(100,v));
   active.style.setProperty('--ag-light-x',bound((point.x-rect.left)/rect.width*100)+'%');
   active.style.setProperty('--ag-light-y',bound((point.y-rect.top)/rect.height*100)+'%');
   if(dirty){dirty=false;build();}
 }
 function queue(){if(!raf)raf=requestAnimationFrame(draw);}
 document.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;point={target:e.target,x:e.clientX,y:e.clientY};queue();},{passive:true});
 document.addEventListener('pointerout',e=>{if(!e.relatedTarget){point=null;queue();}});
 window.addEventListener('blur',()=>{point=null;queue();});
 window.addEventListener('scroll',()=>{if(active){point=null;queue();}},{capture:true,passive:true});
 document.addEventListener('aurora:sense-change',()=>{if(filterMap)filterMap.setAttribute('scale',String(2+10*(window.AuroraCristalSense?.actual()??50)/100));});
 media.forEach(q=>q.addEventListener?.('change',()=>{point=null;queue();}));
})();