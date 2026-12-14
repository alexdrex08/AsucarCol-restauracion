// =============================================
// BÚSQUEDA AJAX DE PRODUCTO
// =============================================


let productoActual = null;
const inputBuscar = document.getElementById('inputBuscarProducto');
const resultados = document.getElementById('resultadosBusqueda');

let debounce, revisionBusqueda=0;
const cerrarBusqueda=()=>window.AuroraSuggestions?window.AuroraSuggestions.hide(resultados):(resultados.style.display='none');
const abrirBusqueda=()=>window.AuroraSuggestions?window.AuroraSuggestions.show(resultados,inputBuscar):(resultados.style.display='block');
inputBuscar.addEventListener('input', function () {
    clearTimeout(debounce);revisionBusqueda++;cerrarBusqueda();
    const q = this.value.trim();
    if (q.length < 2) { cerrarBusqueda(); return; }
    const revision=revisionBusqueda;debounce = setTimeout(() => buscarProducto(q,revision), 300);
});

async function buscarProducto(nombre,revision) {
    try {
        // GET /api/productos/buscar?nombre=...
        const res = await fetch(`/api/productos/buscar?nombre=${encodeURIComponent(nombre)}`);
        if (!res.ok) throw new Error();

        const lista = await res.json();
        if(revision!==revisionBusqueda||inputBuscar.value.trim()!==nombre)return;
        resultados.innerHTML = '';

        if (lista.length === 0) {
            resultados.innerHTML = '<div class="list-group-item text-muted small">Sin resultados</div>';
        } else {

            lista.forEach(p => {
                let vencido = false;

                if (p.fechaExpiracion) {
                    const hoy = new Date();
                    hoy.setHours(0, 0, 0, 0);

                    const fechaExp = new Date(p.fechaExpiracion);
                    fechaExp.setHours(0, 0, 0, 0);

                    vencido = fechaExp < hoy;
                }

                let badgeClase;
                let badgeTexto;

                if (vencido) {
                    badgeClase = "bg-danger";
                    badgeTexto = "VENCIDO";
                } else if (p.stock > 0) {
                    badgeClase = "bg-success";
                    badgeTexto = `Stock: ${p.stock}`;
                } else {
                    badgeClase = "bg-secondary";
                    badgeTexto = "Sin stock";
                }

                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'list-group-item list-group-item-action w-100 text-start';

                const row=document.createElement('div');row.className='d-flex justify-content-between align-items-center';
                const title=document.createElement('span');title.className='fw-bold';title.textContent=p.nombreProducto||'';
                const badge=document.createElement('span');badge.className='badge '+badgeClase+' ms-2';badge.textContent=badgeTexto;
                const lote=document.createElement('small');lote.className='text-muted';lote.textContent=p.lote??'';
                row.append(title,badge);btn.append(row,lote);

                btn.onclick = () => seleccionarProducto(p);

                resultados.appendChild(btn);
            });
        }

        abrirBusqueda();

    } catch (e) {
        console.error('Error buscando producto:', e);
    }
}

function seleccionarProducto(p) {
    productoActual = p;
    inputBuscar.value = p.nombreProducto;
    cerrarBusqueda();
    document.getElementById('nombreProductoSeleccionado').textContent = p.nombreProducto;
    document.getElementById('stockProductoSeleccionado').textContent = p.stock;
    document.getElementById('productoSeleccionado').classList.remove('d-none');

    if (p.precioVenta != null && p.precioVenta > 0) {
        document.getElementById('inputPrecio').value = p.precioVenta;
        console.log("hola mndo");
    }

}

document.addEventListener('click', e => {
    if (!inputBuscar.contains(e.target)&&!resultados.contains(e.target)){clearTimeout(debounce);revisionBusqueda++;cerrarBusqueda();}
});
