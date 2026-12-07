(() => {
 'use strict';
 const form=document.getElementById('ag-customize-form');if(!form)return;
 const slider=form.querySelector('[name="nivel"]'),workspace=form.querySelector('[name="activo"]'),theme=()=>form.querySelector('[name="tema"]:checked')?.value;
 const status=document.getElementById('ag-draft-status'),reset=document.getElementById('ag-customize-reset');
 const values=()=>({nivel:slider.value,activo:workspace.checked,tema:theme()});
 const initial=values();let submitting=false;
 const dirty=()=>{const v=values();return v.nivel!==initial.nivel||v.activo!==initial.activo||v.tema!==initial.tema;};
 function sync(){const changed=dirty();status.textContent=changed?'Cambios sin guardar':'Preferencias guardadas';reset.hidden=!changed;}
 form.addEventListener('input',sync);
 form.addEventListener('change',e=>{if(e.target.name==='tema')window.MedicolombiaTheme?.preview(theme());sync();});
 form.querySelectorAll('[data-ag-sense-preset]').forEach(b=>b.addEventListener('click',()=>queueMicrotask(sync)));
 reset.addEventListener('click',()=>{slider.value=initial.nivel;slider.dispatchEvent(new Event('input',{bubbles:true}));workspace.checked=initial.activo;form.querySelectorAll('[name="tema"]').forEach(x=>x.checked=x.value===initial.tema);window.MedicolombiaTheme?.preview(initial.tema);sync();slider.focus();});
 form.addEventListener('submit',()=>{submitting=true;});
 window.AuroraConfirm?.registerDirty(()=>!submitting&&dirty());
 window.addEventListener('beforeunload',e=>{if(!submitting&&dirty()&&!window.AuroraConfirm?.leaving()){e.preventDefault();e.returnValue='';}});
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
 sync();
})();