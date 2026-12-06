(() => {
    const form=document.getElementById('marcacion-exportar');if(!form)return;
    const tipo=document.getElementById('export-tipo');
    function actualizar(){
        form.querySelectorAll('[data-export-tipos]').forEach(el=>{
            const activo=el.dataset.exportTipos.split(' ').includes(tipo.value);
            el.classList.toggle('d-none',!activo);
            el.querySelectorAll('input').forEach(input=>{input.disabled=!activo;input.required=activo;});
        });
    }
    tipo.addEventListener('change',actualizar);actualizar();
})();
