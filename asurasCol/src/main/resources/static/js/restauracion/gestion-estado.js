// ── Acumulativo de fotos (máx 4) ──
const MAX_FOTOS_ESTADO = 4;
const inputFotosEstado = document.getElementById('inputFotosEstado');
let fotosEstadoAcumuladas = [];
document.addEventListener('DOMContentLoaded',()=>window.AuroraDrafts?.extra(document.querySelector('[data-ag-draft]'),()=>fotosEstadoAcumuladas.map(f=>[f.name,f.size,f.lastModified])));
function renderPreviewFotosEstado() {
    const preview = document.getElementById('previewFotosEstado');
    preview.innerHTML = '';
    fotosEstadoAcumuladas.forEach((f, i) => {
        const reader = new FileReader();
        reader.onload = e => {
            const col = document.createElement('div');
            col.className = 'col-3 position-relative';
            col.innerHTML = `
                <img src="${e.target.result}" alt="Vista previa de fotografía" class="img-fluid rounded"
                     style="height:80px; width:100%; object-fit:cover;">
                <button type="button" class="btn btn-sm btn-danger position-absolute top-0 end-0 m-1 p-1 lh-1"
                        style="font-size:0.7rem;" title="Quitar">
                    <i class="fa-solid fa-xmark"></i>
                </button>`;
            col.querySelector('button').addEventListener('click', () => {
                fotosEstadoAcumuladas.splice(i, 1);
                renderPreviewFotosEstado();
            });
            preview.appendChild(col);
        };
        reader.readAsDataURL(f);
    });
}

inputFotosEstado?.addEventListener('change', function () {
    const nuevas = Array.from(this.files);
    let ignoradas = 0, invalidas=0;
    for (const f of nuevas) {
        if(!['image/png','image/jpeg'].includes(f.type)||f.size>15*1024*1024){invalidas++;continue;}
        if (fotosEstadoAcumuladas.length >= MAX_FOTOS_ESTADO) { ignoradas++; continue; }
        fotosEstadoAcumuladas.push(f);
    }
    if(invalidas>0){mostrarMensajeSistema('Fotografías no admitidas','Usa imágenes PNG o JPEG de hasta 15 MB.','warning');}
    else if (ignoradas > 0) {
        mostrarMensajeSistema(
            'Máximo 4 fotos',
            `Solo se permiten hasta ${MAX_FOTOS_ESTADO} fotos. Se ignoraron ${ignoradas} archivo(s).`,
            'warning'
        );
    }
    renderPreviewFotosEstado();
});

document.getElementById('selectEstadoNuevo')?.addEventListener('change', function () {
    const texto = this.options[this.selectedIndex].text;
    const bloqueGuia = document.getElementById('bloqueGuia');
    const inputTransp = document.getElementById('inputTransportadoraEstado');
    if (texto === 'Garantía' || texto === 'Devuelto Taller') {
        const aviso=document.getElementById('avisoGuiaEstado');
        if(aviso)aviso.textContent=texto==='Garantía'?'Garantía requiere una guía si aún no existe.':'La guía es opcional para Devuelto Taller.';
        bloqueGuia.classList.remove('d-none');
        if (inputTransp && !inputTransp.value.trim()) {
            inputTransp.value = 'COORDINADORA';
        }
    } else {
        bloqueGuia.classList.add('d-none');
    }
});

function cambiarEstado() {
    const idEstado = document.getElementById('selectEstadoNuevo').value;
    if (!idEstado) {
        mostrarMensajeSistema('Falta el estado', 'Selecciona un estado antes de continuar.', 'warning');
        return;
    }

    const estadoTexto = document.getElementById('selectEstadoNuevo').options[
        document.getElementById('selectEstadoNuevo').selectedIndex].text;

    if (ESTADO_FINAL) {
        const comentario = document.getElementById('inputComentarioEstado').value.trim();
        if (!comentario) {
            mostrarMensajeSistema(
                'Comentario requerido',
                'Al reabrir una restauración finalizada debes indicar el motivo en el comentario.',
                'warning'
            );
            return;
        }
    }

    const mensaje = ESTADO_FINAL
        ? `¿Reabrir esta restauración del estado <strong>${ESTADO_ACTUAL}</strong> al nuevo estado <strong>${estadoTexto}</strong>? Esta acción quedará registrada en el historial.`
        : `¿Confirmas el cambio al estado <strong>${estadoTexto}</strong>?`;

    mostrarModalConfirmacion(
        'Cambiar estado',
        mensaje,
        ESTADO_FINAL ? 'warning' : 'info',
        async function () {
            const formData = new FormData();
            formData.append('idEstadoNuevo', idEstado);
            formData.append('comentario', document.getElementById('inputComentarioEstado').value || '');

            const guia = document.getElementById('inputGuiaEstado')?.value || '';
            const transportadora = document.getElementById('inputTransportadoraEstado')?.value || '';
            if (['Garantía','Devuelto Taller'].includes(estadoTexto)) {
                if (guia) formData.append('numeroGuia', guia);
                if (transportadora) formData.append('transportadora', transportadora);
            }

            for (let i = 0; i < Math.min(fotosEstadoAcumuladas.length, 4); i++) {
                formData.append('fotos', fotosEstadoAcumuladas[i]);
            }

            try {
                const res = await window.AuroraShield.request(`/api/restauraciones/${RESTAURACION_ID}/estado`, {
                    method: 'POST',
                    body: formData
                });
                const data = await res.json();
                if (!res.ok) throw new Error(data.error || 'Error al cambiar estado');
                window.AuroraDrafts?.saved(document.querySelector('[data-ag-draft]'));
                location.reload();
            } catch (e) {
                mostrarMensajeSistema('Error', e.message, 'danger');
            }
        },
        'Sí, cambiar'
    );
}
function registrarAnotacion() {
    const scope=document.querySelector('[data-ag-draft]');
    const estado=document.getElementById('selectEstadoNuevo');
    const campo=document.getElementById('inputComentarioEstado');
    const texto=campo.value.trim();
    if(estado.value||document.getElementById('inputGuiaEstado')?.value.trim()){
        mostrarMensajeSistema('Anotación independiente','Deja el nuevo estado y la guía sin seleccionar antes de anotar. No se cambiará el estado.','warning');return;
    }
    if(!texto||texto.length>250){mostrarMensajeSistema('Anotación requerida','Escribe entre 1 y 250 caracteres.','warning');campo.focus();return;}
    const fotos=fotosEstadoAcumuladas.slice(0,4);
    mostrarModalConfirmacion('Registrar anotación','¿Confirmas guardar la anotación en el historial sin cambiar el estado actual?','info',async()=>{
        const boton=document.getElementById('btnAnotacion');
        if(boton.disabled)return;boton.disabled=true;
        try{
            const datos=new FormData();datos.append('comentario',texto);fotos.forEach(f=>datos.append('fotos',f));
            const res=await window.AuroraShield.request(`/api/restauraciones/${RESTAURACION_ID}/comentario`,{method:'POST',body:datos});
            const data=await res.json();if(!res.ok)throw new Error(data.error||'No se pudo guardar la anotación');
            window.AuroraDrafts?.saved(scope);location.reload();
        }catch(e){mostrarMensajeSistema('Error',e.message,'danger');boton.disabled=false;}
    },'Sí, anotar');
}
