/* P4.1: in-memory pilot; no business writes or persistence. */
(()=>{
'use strict';
const launch=document.getElementById('ag-home-launch'),d=document.getElementById('ag-home-control');
if(!launch||!d||typeof d.showModal!=='function')return;
const $=s=>d.querySelector(s),grid=$('[data-hws-grid]'),cat=$('[data-hws-catalog]'),opts=$('[data-hws-options]'),edit=$('[data-hws-edit]'),status=$('[data-hws-status]');
const demo=document.body.hasAttribute('data-hws-preview');
const available=()=>[['restauraciones','Restauraciones','Gestiona registros y estados.'],['marcaciones','Marcaciones','Consulta y registra marcaciones.'],['clientes','Clientes','Consulta clientes autorizados.']].flatMap(([id,title,description])=>{
 const base=(document.getElementById('azoe-root')?.dataset.base||'/').replace(/\/$/,'');
 const a=[...document.querySelectorAll('#sidebar-wrapper a[href],.asuras-glass-nav a[href]')].find(x=>demo?x.dataset.previewModule===id:x.origin===location.origin&&x.pathname===base+'/'+id&&!x.search&&!x.hash);
 return a?[{id,title,description,href:a.href}]:[];
});
let saved=[],draft=[],editing=false,closing=false;
const button=(label,fn,disabled=false)=>{const x=document.createElement('button');x.type='button';x.textContent=label;x.disabled=disabled;x.addEventListener('click',fn);return x};
function render(){
 const items=available(),list=editing?draft:saved;
 grid.replaceChildren();opts.replaceChildren();cat.hidden=!editing;edit.textContent=editing?'Guardar distribución':'Editar widgets';
 if(!list.length){const e=document.createElement('div');e.className='hws-empty';e.textContent='Tu espacio está vacío. Añade los accesos que necesites.';if(!editing)e.append(button('Añadir widgets',begin));grid.append(e);}
 for(const [i,w] of list.entries()){
 const item=items.find(x=>x.id===w.id);if(!item)continue;
 const c=document.createElement('article');c.className='hws-widget';c.dataset.size=w.size;const h=document.createElement('h3');h.textContent=item.title;c.append(h);
 if(w.size==='M'){const p=document.createElement('p');p.textContent=item.description;c.append(p);}
 if(editing){const a=document.createElement('div');a.className='hws-actions';a.append(button(w.size==='S'?'Ampliar':'Reducir',()=>{w.size=w.size==='S'?'M':'S';render();edit.focus()}),button('Subir',()=>{[draft[i-1],draft[i]]=[draft[i],draft[i-1]];render();edit.focus()},i===0),button('Bajar',()=>{[draft[i],draft[i+1]]=[draft[i+1],draft[i]];render();edit.focus()},i===list.length-1),button('Quitar',()=>{draft.splice(i,1);render();edit.focus()}));c.append(a)}
 else{const a=document.createElement('a');a.href=item.href;a.textContent='Abrir '+item.title;a.addEventListener('click',e=>{if(demo){e.preventDefault();status.textContent='Destino simulado: '+item.title;return;}d.close()});c.append(a)}
 grid.append(c);}
 if(editing){for(const item of items)opts.append(button('Añadir '+item.title,()=>{draft.push({id:item.id,size:'S'});render();edit.focus()},draft.some(w=>w.id===item.id)));
 opts.append(button('Cancelar edición',()=>{draft=[];editing=false;render();edit.focus();status.textContent='Edición cancelada.'}));}
}
function begin(){draft=saved.map(w=>({...w}));editing=true;render();opts.querySelector('button:not(:disabled)')?.focus()}
edit.addEventListener('click',()=>{if(!editing){begin();return;}saved=draft.map(w=>({...w}));draft=[];editing=false;render();edit.focus();status.textContent='Guardado temporalmente en esta página.'});
async function close(){if(closing||!d.open)return;closing=true;try{if(editing&&JSON.stringify(saved)!==JSON.stringify(draft)){const ok=window.AuroraConfirm?.ask?await window.AuroraConfirm.ask('Cambios sin guardar','¿Cerrar Home sin guardar la distribución?'):window.confirm('¿Cerrar Home sin guardar la distribución?');if(!ok)return;}draft=[];editing=false;d.close()}finally{closing=false}}
launch.addEventListener('click',()=>{if(d.open){close();return;}if(document.querySelector('dialog[open],.modal.show'))return;render();status.textContent='';d.showModal();launch.setAttribute('aria-expanded','true');edit.focus()});
d.querySelectorAll('[data-hws-close]').forEach(x=>x.addEventListener('click',close));
d.addEventListener('cancel',e=>{e.preventDefault();close()});
d.addEventListener('click',e=>{if(e.target!==d)return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()});
d.addEventListener('close',()=>{launch.setAttribute('aria-expanded','false');launch.focus({preventScroll:true})});
})();
