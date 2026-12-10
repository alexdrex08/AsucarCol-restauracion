/* Shared lifecycle for view and window effects. Ownership stays with Core/Workspace. */
(()=>{
 'use strict';
 const entries=()=>[['[data-ag-scroll-edge]',window.AuroraScrollEdges],['[data-ag-liquid-tabs]',window.AuroraOptics],['[data-ag-lens]',window.AuroraLenses]];
 function mount(root,{view=false}={}){
   if(!root)return;
   window.AuroraComponents?.mount(root);
   if(view)window.AuroraBusiness?.mount(root);
   for(const [,manager] of entries())manager?.scan(root);
   if(view)window.AuroraDashboard?.mount(root);
 }
 function dispose(root,{view=false}={}){
   if(!root)return;
   if(view)window.AuroraDashboard?.dispose(root);
   for(const [selector,manager] of entries()){
     if(root.matches?.(selector))manager?.destroy(root);
     root.querySelectorAll(selector).forEach(el=>manager?.destroy(el));
   }
   for(const [selector,type] of [['[data-bs-toggle="tab"]','Tab'],['[data-bs-toggle="collapse"],.collapse','Collapse'],['[data-bs-toggle="dropdown"]','Dropdown'],['[data-bs-toggle="tooltip"]','Tooltip']]){
     const nodes=new Set([...(root.matches?.(selector)?[root]:[]),...root.querySelectorAll(selector)]);
     for(const el of nodes)window.bootstrap?.[type]?.getInstance(el)?.dispose();
   }
 }
 window.AuroraLifecycle=Object.freeze({mount,dispose});
})();
