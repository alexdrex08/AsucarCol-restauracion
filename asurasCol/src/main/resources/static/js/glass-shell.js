(() => {
 const b=document.getElementById('asuras-theme-toggle');
 const sync=()=>{const dark=document.documentElement.dataset.theme==='dark';if(b){b.querySelector('i').className='fa-solid '+(dark?'fa-moon':'fa-sun');b.setAttribute('aria-label',dark?'Cambiar a tema claro':'Cambiar a tema oscuro');b.setAttribute('aria-pressed',String(dark));}};
 new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});sync();
 b?.addEventListener('click',()=>{const tema=document.documentElement.dataset.theme==='dark'?'claro':'oscuro';if(window.MedicolombiaTheme)window.MedicolombiaTheme.guardar(tema);else {if(tema==='oscuro')document.documentElement.dataset.theme='dark';else delete document.documentElement.dataset.theme;}b.classList.remove('glass-drop');void b.offsetWidth;b.classList.add('glass-drop');});
 const toggle=document.getElementById('sidebarToggle'),side=document.getElementById('sidebar-wrapper');
 const update=()=>{const open=window.innerWidth<992?document.body.classList.contains('show-sidebar'):!document.body.classList.contains('toggled');if(toggle)toggle.setAttribute('aria-expanded',String(open));if(side){side.inert=!open;side.setAttribute('aria-hidden',String(!open));}};
 new MutationObserver(update).observe(document.body,{attributes:true,attributeFilter:['class']});update();window.addEventListener('resize',update);
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('show-sidebar')){document.body.classList.remove('show-sidebar');toggle?.focus();}});
})();