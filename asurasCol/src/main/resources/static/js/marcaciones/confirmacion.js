(() => {
  const error=document.getElementById('marcacion-confirmacion-error');
  const showError=()=>{if(error){error.textContent='No se pudo comprobar el registro. Recarga la página y vuelve a intentar.';error.classList.remove('d-none');error.scrollIntoView({block:'nearest'});}};
  const hidden=(form,name,value)=>{
    let field=form.querySelector('input[name="'+name+'"]');
    if(!field){field=document.createElement('input');field.type='hidden';field.name=name;form.appendChild(field);}
    field.value=value==null?'':String(value);
  };
  document.querySelectorAll('form[data-confirmacion]').forEach(form=>{
    let busy=false;
    form.addEventListener('submit',async event=>{
      event.preventDefault(); if(busy)return; busy=true;
      const tipo=form.dataset.confirmacion, data=new FormData(form);
      const submit=form.querySelector('button[type="submit"]');
      if(submit)submit.disabled=true;
      if(error)error.classList.add('d-none');
      const release=()=>{busy=false;if(submit)submit.disabled=false;};
      try{
        const endpoint=new URL(form.action,location.href);
        endpoint.pathname=endpoint.pathname.replace(/\/(dia|presupuesto|asesor)$/,'/confirmacion');
        endpoint.search=new URLSearchParams({tipo,fecha:data.get(tipo==='presupuesto'?'inicio':'fecha'),codigo:data.get('codigo')||''}).toString();
        const response=await fetch(endpoint,{credentials:'same-origin',headers:{Accept:'application/json'},cache:'no-store'});
        if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))throw Error();
        const estado=await response.json();
        const enviar=()=>{
          // Si se editaron campos durante la consulta/modal, volver a comprobar.
          const actual=new FormData(form);
          if([...data].some(([k,v])=>actual.get(k)!==v)){release();showError();return;}
          hidden(form,'idConfirmado',estado.id);hidden(form,'versionConfirmada',estado.version);
          hidden(form,'confirmado',tipo==='presupuesto'?'true':'false');
          document.dispatchEvent(new CustomEvent("aurora:confirmed-submit",{detail:{form}}));
          HTMLFormElement.prototype.submit.call(form);
        };
        if(estado.id==null && tipo!=='presupuesto'){enviar();return;}
        const titulo=tipo==='presupuesto'?'Confirmar presupuesto':'Reemplazar registro';
        const detalle=tipo==='presupuesto'?'Se recalcularán las metas y los indicadores de la semana y del periodo.':'Se sustituirán las cantidades guardadas, no se sumarán.';
        const modal=document.getElementById('modalConfirmacion');
        modal.addEventListener('hidden.bs.modal',release,{once:true});
        mostrarModalConfirmacion(titulo,detalle,'warning',enviar,'Confirmar');
        // El fragmento común usa innerHTML; insertar datos variables solo como texto.
        const cuerpo=document.getElementById('modalConfirmacionBody');
        const p=document.createElement('p');p.className='mt-2 mb-0';
        p.textContent=(estado.detalle?estado.detalle+' ':'')+(tipo==='presupuesto'?'Nuevo presupuesto: '+data.get('valor')+'.':tipo==='dia'?'Nuevas cantidades: A '+data.get('cantidadA')+', B '+data.get('cantidadB')+'.':'Nuevo registro: '+data.get('marcaciones')+' marcaciones y '+data.get('facturas')+' facturas.');
        cuerpo.appendChild(p);
      }catch(e){release();showError();}
    });
  });
})();
