/* One server-issued login notice. No browser storage, analytics or client preference writes. */
(() => {
 'use strict';
 function show(){
   const modal=document.getElementById('ag-news-modal');
   if(!modal||modal.dataset.agNewsAuto!=='true')return;
   // Consume the document's signal before trying; bfcache or duplicate initialization cannot replay it.
   modal.dataset.agNewsAuto='false';
   if(!document.querySelector('main[data-ag-view="inicio"]')||
      document.querySelector('.modal.show,dialog[open]')||
      window.AuroraContinuity?.isRevoked?.()||window.AuroraBusiness?.busy?.()||
      window.AuroraDrafts?.dirty?.()||window.AuroraOperationalLayout?.dirty?.()||
      window.AuroraCore?.recoveryOffer?.()||window.AuroraCore?.diagnostics?.()?.recovering)return;
   const Modal=window.bootstrap?.Modal;
   if(typeof Modal?.getOrCreateInstance!=='function')return;
   const instance=Modal.getOrCreateInstance(modal);
   const previous=document.activeElement;
   modal.addEventListener('hidden.bs.modal',()=>{
     if(window.AuroraContinuity?.isRevoked?.())return;
     if(previous&&previous!==document.body&&previous.isConnected){previous.focus({preventScroll:true});return;}
     const heading=document.querySelector('main[data-ag-view="inicio"] h1');
     if(heading){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}
   },{once:true});
   // A back/forward cache may retain the open Bootstrap instance from the old document.
   window.addEventListener('pageshow',event=>{if(event.persisted)instance.hide();});
   instance.show();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',show,{once:true});else show();
})();
