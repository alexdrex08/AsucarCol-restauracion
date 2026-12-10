(() => {
 const select=document.getElementById('selectTema');
 select?.addEventListener('change',()=>window.AuroraNotifications.show('warning','Usa el botón «Guardar preferencias» para aplicar los cambios de tema.'));
})();
