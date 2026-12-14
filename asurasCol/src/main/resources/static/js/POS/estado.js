// =============================================
// ESTADO CENTRAL DE LA VENTA
// =============================================
const venta = {
    items: [],      // { idProducto, nombreProducto, cantidad, precioUnitario, subtotal }
    cliente: null,  // { id, nombreCliente, identificacion }
    medioPago: null // 'EFECTIVO' | 'TARJETA'
};

function fmt(num) {
    return Number(num).toLocaleString('es-CO');
}
// Preserve cart and selected customer/payment even if search inputs were cleared.
document.addEventListener('DOMContentLoaded',()=>window.AuroraDrafts?.extra(document.querySelector('[data-ag-draft]'),()=>[venta.items.map(x=>[x.idProducto,x.cantidad,x.precioUnitario]),venta.cliente?.id??null,venta.medioPago]));
