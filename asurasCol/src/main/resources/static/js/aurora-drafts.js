/* Drafts outside Workspace: in-memory baselines only; no personal data in storage. */
(()=>{
 'use strict';
 const baselines=new WeakMap(),extras=new WeakMap(),skipped=new WeakSet();
 const controls='input:not([type=hidden]):not([type=submit]):not([type=button]):not([type=reset]):not([type=image]),select,textarea';
 function scopes(root=document){return [...root.querySelectorAll('[data-ag-draft],form[method=post i]')].filter(el=>(!window.AuroraWorkspace?.enabled||!el.closest('[data-ag-window]'))&&!el.parentElement?.closest('[data-ag-draft]')&&!el.matches('#azoe-form,#asuras-chat-form')&&(el.matches('[data-ag-draft]')||el.querySelector(controls)||el.elements?.length));}
 function signature(el){const fields=el.tagName==='FORM'?[...el.elements].filter(f=>f.matches?.(controls)):[...el.querySelectorAll(controls)];return JSON.stringify([fields.map(f=>[f.name||f.id||'',f.type,['checkbox','radio'].includes(f.type)?f.checked:f.type==='file'?[...f.files].map(x=>[x.name,x.size,x.lastModified]):f.multiple&&f.tagName==='SELECT'?[...f.selectedOptions].map(x=>x.value):f.value]),extras.get(el)?.()??null]);}
 function mount(root=document){for(const el of scopes(root))if(!baselines.has(el))baselines.set(el,signature(el));}
 function extra(el,fn){if(!el)return;extras.set(el,fn);if(!baselines.has(el))baselines.set(el,signature(el));else{const old=JSON.parse(baselines.get(el));old[1]=fn()??null;baselines.set(el,JSON.stringify(old));}}
 function saved(el){if(el){baselines.set(el,signature(el));}}
 function dirty(){return scopes().some(el=>!skipped.has(el)&&baselines.has(el)&&signature(el)!==baselines.get(el));}
 function skip(el){if(!el)return;skipped.add(el);setTimeout(()=>skipped.delete(el),1500);}
 // Let native POST continue after validation. A canceled or AJAX submit stays dirty.
 window.addEventListener('submit',e=>{if(!e.defaultPrevented&&e.target?.method?.toLowerCase()==='post')skip(e.target);});
 document.addEventListener('aurora:confirmed-submit',e=>skip(e.detail?.form));
 window.addEventListener('beforeunload',e=>{if(dirty()&&!window.AuroraConfirm?.leaving()){e.preventDefault();e.returnValue='';}});
 window.AuroraDrafts=Object.freeze({mount,extra,saved,dirty});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>mount(),{once:true});else mount();
 window.AuroraConfirm?.registerDirty(dirty);
})();
