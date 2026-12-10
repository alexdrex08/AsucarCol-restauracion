
(() => {
 'use strict';
 const mounted=new WeakMap();
 const stats={active:0,checks:0,writes:0};
 function mount(tabs){
   if(mounted.has(tabs))return mounted.get(tabs);
   const pill=document.createElement('li');pill.className='ag-liquid-indicator';pill.setAttribute('aria-hidden','true');pill.setAttribute('role','presentation');tabs.prepend(pill);
   let raf=0,dead=false;const previous={};
   const place=()=>{
     raf=0;if(dead)return;stats.checks++;
     const active=tabs.querySelector('.nav-link.active');
     if(!active||!active.offsetWidth||!tabs.clientWidth){if(tabs.classList.contains('ag-liquid-positioned'))tabs.classList.remove('ag-liquid-positioned');return;}
     const ar=active.getBoundingClientRect(),tr=tabs.getBoundingClientRect();
     for(const [name,value] of Object.entries({x:ar.left-tr.left+tabs.scrollLeft-tabs.clientLeft,y:ar.top-tr.top+tabs.scrollTop-tabs.clientTop,w:ar.width,h:ar.height})){const rounded=Math.round(value*100)/100;if(previous[name]!==rounded){previous[name]=rounded;pill.style.setProperty('--ag-pill-'+name,rounded+'px');stats.writes++;}}
     if(!tabs.classList.contains('ag-liquid-positioned'))tabs.classList.add('ag-liquid-positioned');
   };
   const refresh=()=>{if(!dead&&!raf)raf=requestAnimationFrame(place);};
   const ro=typeof ResizeObserver==='function'?new ResizeObserver(refresh):null;ro?.observe(tabs);
   tabs.querySelectorAll('.nav-link').forEach(b=>ro?.observe(b));
   const mo=new MutationObserver(refresh);mo.observe(tabs,{subtree:true,attributes:true,attributeFilter:['class','aria-selected']});
   tabs.addEventListener('shown.bs.tab',refresh);tabs.addEventListener('scroll',refresh,{passive:true});window.addEventListener('resize',refresh);
   tabs.classList.add('ag-liquid-ready');refresh();
   const api={refresh,destroy(){if(dead)return;dead=true;stats.active--;if(raf)cancelAnimationFrame(raf);ro?.disconnect();mo.disconnect();tabs.removeEventListener('shown.bs.tab',refresh);tabs.removeEventListener('scroll',refresh);window.removeEventListener('resize',refresh);pill.remove();tabs.classList.remove('ag-liquid-ready','ag-liquid-positioned');mounted.delete(tabs);}};
   mounted.set(tabs,api);stats.active++;return api;
 }
 function scan(root=document){if(root.matches?.('[data-ag-liquid-tabs]'))mount(root);root.querySelectorAll('[data-ag-liquid-tabs]').forEach(mount);}
 window.AuroraOptics=Object.freeze({mount,scan,diagnostics:()=>({...stats}),destroy:tabs=>mounted.get(tabs)?.destroy()});scan();
})();
