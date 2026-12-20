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
   let obsolete=false;
   const retire=()=>{obsolete=true;instance.hide();};
   // Bootstrap ignores hide() during its entry transition; retry once it settles.
   modal.addEventListener('shown.bs.modal',()=>{if(obsolete||window.AuroraContinuity?.isRevoked?.())retire();},{once:true});
   document.addEventListener('aurora:layout-session-revoked',retire,{once:true});
   window.addEventListener('pagehide',retire,{once:true});
   modal.addEventListener('hidden.bs.modal',()=>{
     delete modal.dataset.agNewsActive;
     if(obsolete||window.AuroraContinuity?.isRevoked?.()||document.querySelector('.modal.show,dialog[open]'))return;
     if(previous&&previous!==document.body&&previous.isConnected){previous.focus({preventScroll:true});return;}
     const heading=document.querySelector('main[data-ag-view="inicio"] h1');
     if(heading){heading.setAttribute('tabindex','-1');heading.focus({preventScroll:true});}
   },{once:true});
   // A back/forward cache may retain the open Bootstrap instance from the old document.
   window.addEventListener('pageshow',event=>{if(event.persisted)retire();});
   let openingEvent;
   modal.addEventListener('show.bs.modal',event=>{openingEvent=event;},{once:true});
   modal.dataset.agNewsActive='true';
   try{instance.show();}catch(error){delete modal.dataset.agNewsActive;return;}
   if(openingEvent?.defaultPrevented)delete modal.dataset.agNewsActive;
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',show,{once:true});else show();
})();
