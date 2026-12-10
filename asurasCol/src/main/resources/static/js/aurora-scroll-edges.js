
(() => {
 'use strict';
 const instances=new WeakMap();
 const stats={active:0,checks:0,writes:0,childScans:0};
 function mount(frame){
   if(!(frame instanceof HTMLElement))return null;
   if(instances.has(frame))return instances.get(frame);
   const viewport=frame.querySelector(':scope > [data-ag-scroll]');
   if(!(viewport instanceof HTMLElement))return null;
   const axis=frame.dataset.agAxis==='x'?'x':'y';
   const edges=axis==='x'?['left','right']:['top','bottom'];
   const overlays=edges.map(edge=>{
     const el=document.createElement('div');
     el.className='ag-edge-overlay';el.dataset.edge=edge;el.dataset.active='false';
     el.setAttribute('aria-hidden','true');
     for(let i=0;i<3;i++)el.append(document.createElement('span'));
     frame.append(el);return el;
   });
   let pending=0,disposed=false,observed=new Set(),childrenDirty=false;
   const update=()=>{
     pending=0;if(disposed)return;
     if(childrenDirty){childrenDirty=false;observeChildren();}
     stats.checks++;
     const size=axis==='x'?viewport.clientWidth:viewport.clientHeight;
     const extent=axis==='x'?viewport.scrollWidth:viewport.scrollHeight;
     const max=Math.max(0,extent-size);
     const pos=axis==='x'?viewport.scrollLeft:viewport.scrollTop;
     // iOS rubber-band scrolling and fractional CSS pixels must not flicker at the edges.
     const offset=Math.min(max,Math.max(0,pos));
     const available=size>0&&max>2;
     const before=available&&offset>2,after=available&&max-offset>2;
     for(const [i,value] of [before,after].entries()){const next=String(value);if(overlays[i].dataset.active!==next){overlays[i].dataset.active=next;stats.writes++;}}
   };
   const refresh=()=>{if(!disposed&&!pending)pending=requestAnimationFrame(update);};
   const ro=typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;
   const observeChildren=()=>{
     if(!ro)return;
     stats.childScans++;
     const current=new Set(viewport.children);
     for(const old of observed)if(!current.has(old))ro.unobserve(old);
     for(const child of current)if(!observed.has(child))ro.observe(child);
     observed=current;
   };
   if(ro){ro.observe(frame);ro.observe(viewport);observeChildren();}
   const mo=new MutationObserver(records=>{if(records.some(r=>r.type==='childList'&&r.target===viewport))childrenDirty=true;refresh();});
   mo.observe(viewport,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden','class','style']});
   viewport.addEventListener('scroll',refresh,{passive:true});
   viewport.addEventListener('load',refresh,true);
   window.addEventListener('resize',refresh,{passive:true});
   frame.classList.add('ag-edge-ready');
   const api={refresh,destroy(){
     if(disposed)return;disposed=true;stats.active--;
     if(pending)cancelAnimationFrame(pending);
     ro?.disconnect();mo.disconnect();
     viewport.removeEventListener('scroll',refresh);viewport.removeEventListener('load',refresh,true);window.removeEventListener('resize',refresh);
     overlays.forEach(el=>el.remove());frame.classList.remove('ag-edge-ready');instances.delete(frame);
   }};
   instances.set(frame,api);stats.active++;refresh();return api;
 }
 function scan(root=document){
   if(root instanceof HTMLElement&&root.matches('[data-ag-scroll-edge]'))mount(root);
   root.querySelectorAll('[data-ag-scroll-edge]').forEach(mount);
 }
 // Workspace may mount/release windows without altering the scroll manager.
 window.AuroraScrollEdges=Object.freeze({mount,scan,diagnostics:()=>({...stats}),refresh:frame=>instances.get(frame)?.refresh(),destroy:frame=>instances.get(frame)?.destroy()});
 scan();
})();
