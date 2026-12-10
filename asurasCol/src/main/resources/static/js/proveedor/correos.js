// =============================================
// CORREOS
// =============================================
async function agregarCorreo() {
    const correo = document.getElementById('inputCorreo').value.trim();
    const idTipo = parseInt(document.getElementById('selectTipoCorreo').value);
    if (!correo) { mostrarMensaje('Ingresa un correo.', 'danger'); return; }
    if (!idTipo) { mostrarMensaje('Selecciona el tipo.', 'danger'); return; }
    try {
        await postAPI('/api/correos', {
            correoElectronico: correo,
            idCliente: null,
            idProveedor: PROVEEDOR_ID,
            idTipoCorreo: idTipo
        });
        cerrarModal('modalCorreo');
        window.AuroraNotifications.reloadSuccess('correoAgregado');
    } catch (e) { mostrarMensaje('Error: ' + e.message, 'danger'); }
}

async function eliminarCorreo(id) {
    mostrarModalConfirmacion(
        'Eliminar correo',
        '¿Estás seguro de que deseas eliminar este correo? Esta acción no se puede deshacer.',
        'danger',
        async function () {
            try {
                await deleteAPI(`/api/correos/${id}`);
                window.AuroraNotifications.reloadSuccess('correoEliminado');
            } catch (e) {
                mostrarMensaje('Error al eliminar.', 'danger');
            }
        },
        'Sí, eliminar'
    );
}
