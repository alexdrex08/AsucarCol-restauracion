/* Account theme: preview only changes DOM; save uses CSRF-protected authenticated endpoint. */
(() => {
 'use strict';
 const actual=()=>document.documentElement.dataset.theme==='dark'?'oscuro':'claro';
 const valid=t=>t==='claro'||t==='oscuro';
 function syncChrome(){const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=actual()==='oscuro'?'#26394e':'#c7d5e2';}
 function preview(t){if(!valid(t))return;document.body.classList.add('tema-cargado');if(t==='oscuro')document.documentElement.dataset.theme='dark';else delete document.documentElement.dataset.theme;syncChrome();document.querySelectorAll('[data-tema-select]').forEach(s=>s.value=t);}
 let saving=false;
 async function guardar(t){
   if(!valid(t)||saving)return false;
   const endpoint=document.querySelector('[data-theme-endpoint]')?.dataset.themeEndpoint;
   if(!endpoint)return false;
   saving=true;
   const old=actual();preview(t);
   try{
     const tokenResponse=await fetch(endpoint,{credentials:'same-origin',cache:'no-store',headers:{Accept:'application/json'}});
     if(!tokenResponse.ok||!tokenResponse.headers.get('content-type')?.includes('application/json'))throw Error('token');
     const csrf=await tokenResponse.json();if(!csrf.header||!csrf.token)throw Error('token');
     const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',[csrf.header]:csrf.token},body:JSON.stringify({valor:t})});
     if(response.status!==204)throw Error('save');
     window.AG_ACCOUNT_THEME=t;return true;
   }catch(e){preview(old);return false;}finally{saving=false;}
 }
 function init(){syncChrome();requestAnimationFrame(()=>requestAnimationFrame(()=>document.body.classList.add('tema-cargado')));document.querySelectorAll('[data-tema-select]').forEach(s=>s.value=actual());}
 window.MedicolombiaTheme={preview,guardar,actual,init};
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();