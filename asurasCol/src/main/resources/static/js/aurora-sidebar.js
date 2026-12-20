/* Immersive Sidebar — Aurora Floating. One controller; original navigation DOM. */
(() => {
 'use strict';
 const D=()=>document;
 function init(){
   const doc=D(),side=doc.getElementById('sidebar-wrapper'),toggle=doc.getElementById('sidebarToggle');
   if(!side||!toggle||doc.getElementById('ag-sidebar-dialog'))return;
   const body=doc.body,root=doc.documentElement;
   const dialog=doc.createElement('dialog');dialog.id='ag-sidebar-dialog';dialog.setAttribute('aria-label','Menú lateral de Asuras');dialog.setAttribute('aria-modal','true');
   const scrim=doc.createElement('div');scrim.className='ag-sidebar-scrim';scrim.setAttribute('aria-hidden','true');
   const fog=doc.createElement('div');fog.className='ag-sidebar-fog';fog.setAttribute('aria-hidden','true');
   for(let i=1;i<=3;i++){const band=doc.createElement('span');band.className='ag-sidebar-band ag-sidebar-band-'+i;fog.append(band);}
   const closeButton=side.querySelector('[data-ag-sidebar-close]');
   if(!closeButton)return;
   dialog.append(scrim,fog,side);body.append(dialog);
   body.classList.remove('show-sidebar','toggled');root.classList.add('ag-sidebar-ready');
   toggle.setAttribute('aria-controls',dialog.id);toggle.setAttribute('aria-expanded','false');toggle.setAttribute('aria-haspopup','dialog');
   for(const a of side.querySelectorAll('[data-bs-toggle="collapse"][aria-controls]')){const group=doc.getElementById(a.getAttribute('aria-controls'));if(group)a.setAttribute('aria-expanded',String(group.classList.contains('show')));}
   let phase='closed',timer=0,frame=0,prior=null,fallback=false,observer=null,stopMeasure=null,restoreOnClose=true;
   const preserved=new Map();
   const reduced=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
   const modalOpen=()=>!!doc.querySelector('.modal.show,.modal[aria-modal="true"],dialog[open]:not(#ag-sidebar-dialog),[data-ag-news-active="true"]');
   function disableBackground(){
     for(const el of body.children){if(el===dialog||/^(SCRIPT|STYLE|LINK|TEMPLATE)$/.test(el.tagName)||preserved.has(el))continue;preserved.set(el,{inert:el.inert,aria:el.getAttribute('aria-hidden')});el.inert=true;el.setAttribute('aria-hidden','true');}
   }
   function restoreBackground(){for(const [el,saved] of preserved){el.inert=saved.inert;if(saved.aria===null)el.removeAttribute('aria-hidden');else el.setAttribute('aria-hidden',saved.aria);}preserved.clear();observer?.disconnect();observer=null;}
   function sync(open){toggle.setAttribute('aria-expanded',String(open));toggle.setAttribute('aria-label',open?'Cerrar menú lateral':'Mostrar menú lateral');root.classList.toggle('ag-sidebar-lock',open);}
   function measure(){stopMeasure?.();stopMeasure=window.AuroraGenie?.measure?.('sidebar')||null;}
   function finishMeasure(){stopMeasure?.();stopMeasure=null;}
   function finishClose(restore=true){
     if(phase==='closed')return;
     clearTimeout(timer);cancelAnimationFrame(frame);timer=frame=0;phase='closed';
     dialog.classList.remove('ag-sidebar-visible');sync(false);
     if(fallback){dialog.removeAttribute('open');restoreBackground();dialog.classList.remove('ag-sidebar-fallback');fallback=false;}
     else if(dialog.open)dialog.close();
     finishMeasure();
     const target=prior;prior=null;
     if(restore&&!modalOpen())(target?.isConnected?target:toggle).focus({preventScroll:true});
   }
   function open(){
     if(phase==='open'||phase==='opening'||modalOpen())return false;
     if(phase==='closing'){clearTimeout(timer);phase='open';dialog.classList.add('ag-sidebar-visible');sync(true);finishMeasure();closeButton.focus({preventScroll:true});return true;}
     prior=doc.activeElement;phase='opening';
     try{if(typeof dialog.showModal!=='function')throw Error('dialog unsupported');dialog.showModal();}
     catch(e){fallback=true;dialog.classList.add('ag-sidebar-fallback');dialog.setAttribute('open','');closeButton.focus({preventScroll:true});disableBackground();if(typeof MutationObserver==='function'){observer=new MutationObserver(disableBackground);observer.observe(body,{childList:true});}}
     sync(true);side.scrollTop=0;closeButton.focus({preventScroll:true});
     // Establish initial style before transitioning; keep geometry of background intact.
     dialog.getBoundingClientRect();measure();
     frame=requestAnimationFrame(()=>{frame=0;if(phase!=='opening')return;dialog.classList.add('ag-sidebar-visible');phase='open';timer=setTimeout(finishMeasure,reduced()?0:280);});
     return true;
   }
   function close(immediate=false,restore=true){
     if(phase==='closed'||phase==='closing'&&!immediate)return false;
     clearTimeout(timer);cancelAnimationFrame(frame);timer=frame=0;finishMeasure();phase='closing';restoreOnClose=restore;dialog.classList.remove('ag-sidebar-visible');
     if(immediate||reduced())finishClose(restore);
     else{measure();timer=setTimeout(()=>finishClose(restore),290); /* fallback when transitionend is unavailable */}
     return true;
   }
   function focusables(){return Array.from(side.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(e=>e.tabIndex>=0&&e.getClientRects().length>0&&!e.closest('[hidden],[inert]'));}
   side.addEventListener('transitionend',e=>{if(phase==='closing'&&e.target===side&&e.propertyName==='opacity')finishClose(restoreOnClose);});
   toggle.addEventListener('click',()=>phase==='closed'?open():close());
   closeButton.addEventListener('click',()=>close());
   scrim.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();close();});
   dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
   dialog.addEventListener('close',()=>{if(!dialog.open&&phase!=='closed')finishClose();});
   dialog.addEventListener('keydown',e=>{
     if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();return;}
     if(e.key===' '&&e.target.matches('a[data-bs-toggle="collapse"]')){e.preventDefault();e.target.click();return;}
     if(e.key!=='Tab')return;
     const items=focusables(),first=items[0]||closeButton,last=items[items.length-1]||closeButton;
     if(e.shiftKey&&(doc.activeElement===first||!side.contains(doc.activeElement))){e.preventDefault();last.focus();}
     else if(!e.shiftKey&&(doc.activeElement===last||!side.contains(doc.activeElement))){e.preventDefault();first.focus();}
   });
   doc.addEventListener('focusin',e=>{if(fallback&&phase!=='closed'&&!side.contains(e.target))closeButton.focus({preventScroll:true});});
   side.addEventListener('click',e=>{
     const a=e.target.closest('a[href]');if(!a||a.hasAttribute('data-bs-toggle')||a.getAttribute('href').startsWith('#')||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
     close(true,false); // real navigation unchanged; collapse groups stay open
   });
   // Bootstrap modals must never be trapped behind the browser top layer.
   doc.addEventListener('show.bs.modal',()=>close(true,false));
   window.addEventListener('pagehide',()=>close(true,false));
   window.addEventListener('pageshow',e=>{if(e.persisted)close(true,false);});
   window.AuroraSidebar=Object.freeze({open,close:()=>close(),isOpen:()=>phase!=='closed'});
 }
 if(typeof document!=='undefined'){if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();}
})();
