(() => {
 const mes=document.getElementById('periodo'),sem=document.getElementById('semana');
 mes?.addEventListener('change',()=>{if(sem)sem.value='';});
 for(const a of document.querySelectorAll('[data-glass-open]'))a.addEventListener('click',()=>{const d=document.getElementById(a.dataset.glassOpen);if(d)d.open=true;});
 const a=document.getElementById('cantidadA'),b=document.getElementById('cantidadB'),out=document.getElementById('marcacion-total-preview');
 const actualizar=()=>{if(!out)return;const x=Number(a?.value),y=Number(b?.value);out.textContent=Number.isInteger(x)&&Number.isInteger(y)&&x>=0&&y>=0&&x<=1000000&&y<=1000000?'$ '+new Intl.NumberFormat('es-CO').format(x*15000+y*27000):'—';};
 a?.addEventListener('input',actualizar);b?.addEventListener('input',actualizar);actualizar();
})();