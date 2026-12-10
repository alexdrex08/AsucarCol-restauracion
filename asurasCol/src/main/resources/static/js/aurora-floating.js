/* Shared geometry for Azoe and future floating surfaces. No user data. */
(() => {
 'use strict';
 function calculate(v,navBottom,buttonHeight,gap=12,bottomInset=0,topInset=0){
   const top=v.top+Math.max(gap,topInset),bottom=Math.max(top,v.top+v.height-Math.max(gap,bottomInset));
   const bound=Math.max(top,Math.min(bottom,navBottom+gap));
   const normalBottom=bottom-buttonHeight-gap;
   const available=normalBottom-bound;
   // On short viewports prioritize the entire chat, not the launcher or navigation.
   const compact=available<300;
   const end=compact?bottom:normalBottom;
   const start=compact?(end-bound>=240?bound:top):bound;
   const height=Math.max(0,Math.min(660,end-start));
   return {top:end-height,bottom:end,height,compact,launcherBottom:bottom};
 }
 // Reserve the actual width of the launcher, its right inset and one gap.
 function dockReserve(launcherWidth,right,gap=8){
   return Math.ceil(Math.max(0,launcherWidth)+Math.max(0,right)+Math.max(0,gap));
 }
 function mount(root){
   const panel=root.querySelector('#azoe-panel'),launcher=root.querySelector('#azoe-launch');
   if(!panel||!launcher)return;
   const nav=document.querySelector('.asuras-glass-nav');
   // Portal the existing nodes, preserving handlers, forms and the session.
   document.body.append(root);
   root.classList.add('ag-floating-ready');
   const probe=document.createElement('span');probe.className='ag-safe-insets';probe.setAttribute('aria-hidden','true');root.append(probe);
   let raf=0,buttonHeight=48,buttonWidth=112,lastReserve=null;
   const update=()=>{
     raf=0;
     const vv=window.visualViewport;
     const v={top:vv?.offsetTop||0,left:vv?.offsetLeft||0,width:vv?.width||document.documentElement.clientWidth,height:vv?.height||window.innerHeight};
     const rect=nav?.getBoundingClientRect();
     const navBottom=rect&&rect.bottom>v.top&&rect.top<v.top+v.height?rect.bottom:v.top-12;
     if(launcher.offsetHeight>0)buttonHeight=launcher.offsetHeight;
     if(launcher.offsetWidth>0)buttonWidth=launcher.offsetWidth;
     const gap=v.width<576?8:12;
     const safe=getComputedStyle(probe);
     const g=calculate(v,navBottom,buttonHeight,gap,parseFloat(safe.paddingBottom)||0,parseFloat(safe.paddingTop)||0);
     const width=Math.max(0,Math.min(420,v.width-Math.max(gap,parseFloat(safe.paddingRight)||0)-Math.max(gap,parseFloat(safe.paddingLeft)||0)));
     const right=Math.max(0,document.documentElement.clientWidth-v.left-v.width)+Math.max(gap,parseFloat(safe.paddingRight)||0);
     for(const [name,value] of Object.entries({top:g.top,height:g.height,right,width,'launch-bottom':Math.max(0,window.innerHeight-g.launcherBottom)})){
       root.style.setProperty('--ag-float-'+name,value+'px');
     }
     const reserve=dockReserve(buttonWidth,right,gap);
     if(lastReserve!==reserve){document.documentElement.style.setProperty('--ag-dock-reserve',reserve+'px');lastReserve=reserve;}
     root.classList.toggle('ag-floating-compact',g.compact);
     window.AuroraScrollEdges?.refresh(panel.querySelector('.azoe-scroll-frame'));
     window.AuroraScrollEdges?.refresh(panel.querySelector('.azoe-suggestion-frame'));
   };
   const refresh=()=>{if(!raf)raf=requestAnimationFrame(update);};
   if(typeof ResizeObserver==='function'){
     const ro=new ResizeObserver(refresh);if(nav)ro.observe(nav);ro.observe(launcher);
   }
   new MutationObserver(refresh).observe(panel,{attributes:true,attributeFilter:['hidden']});
   window.addEventListener('resize',refresh,{passive:true});window.addEventListener('scroll',refresh,{passive:true});
   window.visualViewport?.addEventListener('resize',refresh,{passive:true});
   window.visualViewport?.addEventListener('scroll',refresh,{passive:true});
   nav?.addEventListener('shown.bs.collapse',refresh);nav?.addEventListener('hidden.bs.collapse',refresh);
   update();
 }
 window.AuroraFloating=Object.freeze({calculate,dockReserve,mount});
 const root=document.getElementById('azoe-root');if(root)mount(root);
})();