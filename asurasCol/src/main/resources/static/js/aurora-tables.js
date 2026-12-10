/* Native table scrolling also works without JS. Enhance keyboard access
   on existing wrappers; never clone rows, change records or bind scroll events. */
(()=>{
 'use strict';
 const selector='.table-responsive,.table-responsive-premium';
 function mount(root=document){
   const regions=[...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)];
   for(const el of regions){
     if(!el.hasAttribute('tabindex'))el.setAttribute('tabindex','0');
     if(!el.hasAttribute('role'))el.setAttribute('role','region');
     if(!el.hasAttribute('aria-label')&&!el.hasAttribute('aria-labelledby')){
       const card=el.closest('.card');
       const heading=card?.querySelector('.card-header h2,.card-header h3,.card-header h4,.card-header h5,.card-header h6,.card-header');
       const name=heading?.textContent.trim().replace(/\s+/g,' ');
       el.setAttribute('aria-label',name?name+' — tabla desplazable':'Tabla desplazable horizontalmente');
     }
   }
 }
 window.AuroraTables=Object.freeze({mount});mount();
})();
