// =============================================
// CORREOS
// POST /api/correos
// =============================================
async function agregarCorreo() {
    const correo = document.getElementById('inputCorreo').value.trim();
    const idTipoCorreo = document.getElementById('selectTipoCorreo').value;

    if (!correo) { mostrarMensaje('Ingresa un correo electrónico.', 'danger'); return; }
    if (!idTipoCorreo) { mostrarMensaje('Selecciona el tipo de correo.', 'danger'); return; }

    try {
        await postAPI('/api/correos', {
            correoElectronico: correo,
            idCliente: CLIENTE_ID,
            idProveedor: null,
            idTipoCorreo: parseInt(idTipoCorreo)
        });
        cerrarModal('modalCorreo');
        window.AuroraNotifications.reloadSuccess('correoAgregado');
    } catch (e) {
        mostrarMensaje('Error al agregar el correo: ' + e.message, 'danger');
    }
}

// DELETE /api/correos/{id}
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
