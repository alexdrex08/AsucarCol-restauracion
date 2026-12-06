(() => {
    const form=document.getElementById('asuras-chat-form');if(!form)return;
    const input=document.getElementById('asuras-chat-pregunta'), log=document.getElementById('asuras-chat-log');
    const sugerencias=document.getElementById('asuras-chat-sugerencias'),estado=document.getElementById('asuras-chat-estado');
    const limpiar=document.getElementById('asuras-chat-limpiar'),enviar=form.querySelector('button[type="submit"]');
    let contexto=null,ocupado=false;
    function mensaje(clase,texto){
        const el=document.createElement('div');el.className=clase;el.textContent=texto;log.appendChild(el);log.scrollTop=log.scrollHeight;return el;
    }
    function sugerir(lista){
        sugerencias.replaceChildren();
        for(const texto of lista){const b=document.createElement('button');b.type='button';b.className='btn btn-outline-secondary btn-sm';b.textContent=texto;sugerencias.appendChild(b);}
    }
    sugerencias.addEventListener('click',e=>{
        const b=e.target.closest('button');if(!b||ocupado)return;
        input.value=b.textContent;form.requestSubmit();
    });
    limpiar.addEventListener('click',()=>{
        if(ocupado)return;contexto=null;log.replaceChildren();mensaje('asuras-chat-respuesta','Conversación nueva. ¿Qué deseas consultar?');estado.textContent='';input.value='';input.focus();
    });
    form.addEventListener('submit',async e=>{
        e.preventDefault();if(ocupado)return;
        const pregunta=input.value.trim();if(!pregunta)return;
        ocupado=true;enviar.disabled=true;limpiar.disabled=true;
        mensaje('asuras-chat-pregunta',pregunta);input.value='';estado.textContent='Consultando registros…';
        try{
            const datos=new FormData(form);
            const csrf=[...form.querySelectorAll('input[type="hidden"]')].find(x=>x.name==='_csrf');
            const headers={'Content-Type':'application/json','Accept':'application/json'};
            if(csrf)headers['X-CSRF-TOKEN']=csrf.value;
            const resp=await fetch(form.action,{method:'POST',credentials:'same-origin',headers,cache:'no-store',body:JSON.stringify({pregunta,periodo:datos.get('periodo'),contexto})});
            if(!resp.ok||!resp.headers.get('content-type')?.includes('application/json'))throw Error();
            const result=await resp.json();
            const box=mensaje('asuras-chat-respuesta','');
            const titulo=document.createElement('strong');titulo.textContent=result.titulo;box.appendChild(titulo);
            const p=document.createElement('p');p.textContent=result.mensaje;box.appendChild(p);
            if(result.datos.length){const dl=document.createElement('dl');dl.className='asuras-chat-datos';
                for(const d of result.datos){const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=d.etiqueta;dd.textContent=d.valor;dl.append(dt,dd);}box.appendChild(dl);}
            contexto=result.contexto;sugerir(result.sugerencias);log.scrollTop=log.scrollHeight;estado.textContent='';
        }catch(error){mensaje('asuras-chat-respuesta','No se pudo consultar la información. Comprueba la sesión o recarga la página y vuelve a intentar.');estado.textContent='Consulta no completada.';}
        finally{ocupado=false;enviar.disabled=false;limpiar.disabled=false;input.focus({preventScroll:true});}
    });
})();
