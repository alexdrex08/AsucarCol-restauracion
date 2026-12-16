/* P4.1 local destination search. No network, storage, or independent router. */
(()=>{
 'use strict';
 const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 function search(destinations,term,limit=10){
   const q=norm(String(term??'').slice(0,100));if(!q)return destinations.slice(0,limit);
   const words=q.split(' ');
   return destinations.map((d,i)=>{
     const all=[norm(d.label),...d.aliases.map(norm)];
     return {d,i,rank:all.includes(q)?0:all.some(s=>s.startsWith(q))?1:words.every(w=>all.some(s=>s.includes(w)))?2:3};
   }).filter(x=>x.rank<3).sort((a,b)=>a.rank-b.rank||a.i-b.i).slice(0,limit).map(x=>x.d);
 }
 function entries(registry,base,origin,anchors,homeControl){
   const links=Array.from(anchors);
   return registry.menuDestinations({base,origin,anchors:links,homeControl}).flatMap(d=>{
     const resolved=registry.resolve(d.id,{},base);
     const control=d.strategy==='surface'?homeControl:links.find(a=>a.dataset.agDestination===d.id&&a.origin===origin&&a.pathname===resolved.path&&!a.search&&!a.hash&&!a.username&&!a.password&&!a.hasAttribute('download')&&(!a.target||a.target==='_self'));
     return control?[{...d,control}]:[];
   });
 }
 window.AuroraGlobalSearch=Object.freeze({search,entries});
 if(typeof document==='undefined')return;
 function init(){
   const launch=document.getElementById('ag-search-launch'),registry=window.AuroraNavigationRegistry;
   if(!launch||!registry||document.getElementById('ag-global-search'))return;
   const d=document.createElement('dialog');if(typeof d.showModal!=='function')return;
   d.id='ag-global-search';d.setAttribute('aria-labelledby','ag-search-title');
   const heading=document.createElement('div');heading.className='ag-search-heading';
   const h=document.createElement('h2');h.id='ag-search-title';h.textContent='Buscar en Asuras';
   const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Cerrar búsqueda');heading.append(h,close);
   const label=document.createElement('label');label.htmlFor='ag-search-input';label.textContent='Buscar destinos y funciones';
   const input=document.createElement('input');input.id='ag-search-input';input.type='search';input.maxLength=100;input.autocomplete='off';input.placeholder='Ej. marcaciones, perfil, reportes';
   const status=document.createElement('p');status.setAttribute('role','status');
   const list=document.createElement('div');list.dataset.agSearchResults='';list.setAttribute('aria-label','Destinos');
   d.append(heading,label,input,status,list);document.body.append(d);
   const base=launch.dataset.base||'/';
   const available=()=>entries(registry,base,location.origin,document.querySelectorAll('.asuras-glass-nav a[data-ag-destination],#sidebar-wrapper a[data-ag-destination]'),document.getElementById('ag-home-launch'));
   const blocked=()=>!!document.querySelector('.modal.show,.modal[aria-modal="true"],dialog[open]')||!!window.AuroraBusiness?.busy?.();
   let prior=null;
   function hide(restore=true){
     if(!d.open)return;
     const focus=prior?.isConnected?prior:launch;prior=null;d.close();
     launch.setAttribute('aria-expanded','false');input.value='';list.replaceChildren();status.textContent='';
     if(restore)focus.focus({preventScroll:true});
   }
   function render(){
     const q=input.value,results=search(available(),q);list.replaceChildren();
     status.textContent=results.length?results.length+' destinos disponibles':(/\d/.test(q)?'La búsqueda de SPV y documentos aún no está disponible.':'No se encontraron destinos.');
     for(const result of results){
       const button=document.createElement('button');button.type='button';button.textContent=result.label;
       button.addEventListener('click',()=>{
         const fresh=available().find(x=>x.id===result.id);if(!fresh||!fresh.control.isConnected){render();return;}
         hide(false);launch.focus({preventScroll:true});
         // Original server-rendered control: AuroraConfirm and Core retain ownership.
         fresh.control.click();
       });list.append(button);
     }
   }
   function open(){
     if(d.open||blocked())return false;
     prior=document.activeElement;input.value='';render();
     try{d.showModal();launch.setAttribute('aria-expanded','true');input.focus({preventScroll:true});return true;}
     catch(e){prior=null;return false;}
   }
   launch.hidden=false;launch.addEventListener('click',open);close.addEventListener('click',()=>hide());
   input.addEventListener('input',render);
   d.addEventListener('cancel',e=>{e.preventDefault();hide()});
   d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)hide();});
   d.addEventListener('keydown',e=>{
     const items=[...list.querySelectorAll('button')];if(!items.length)return;
     const i=items.indexOf(document.activeElement);
     if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();items[i<0?(e.key==='ArrowDown'?0:items.length-1):(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus();}
     else if(e.key==='Enter'&&e.target===input){e.preventDefault();items[0].click();}
   });
   document.addEventListener('keydown',e=>{
     if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==='k'){
       if(blocked())return;e.preventDefault();open();
     }
   });
   document.addEventListener('show.bs.modal',()=>hide(false));
   window.addEventListener('pagehide',()=>hide(false));
   window.addEventListener('pageshow',e=>{if(e.persisted)hide(false);});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
