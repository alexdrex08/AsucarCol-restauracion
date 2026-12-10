/* Explicit adapter for migrated same-origin writes. Never patch global fetch. */
(()=>{
 'use strict';
 async function request(input,options={}){
   const url=new URL(input,window.location.href),method=String(options.method||'GET').toUpperCase();
   if(url.origin!==window.location.origin||url.username||url.password||!['POST','PUT','PATCH','DELETE'].includes(method))throw Error('Operación no permitida.');
   const token=document.querySelector('meta[name="asuras-csrf"]')?.content;
   const header=document.querySelector('meta[name="asuras-csrf-header"]')?.content;
   if(!token||!header)throw Error('No se pudo verificar la sesión. Recarga la página.');
   const headers=new Headers(options.headers||{});headers.set(header,token);
   const res=await fetch(url.href,{...options,method,headers,credentials:'same-origin',cache:'no-store'});
   const base=document.getElementById('azoe-root')?.dataset.base?.replace(/\/$/,'')||'';
   if(window.AuroraContinuity?.handleResponse?.(res,base))throw Error('Vuelve a iniciar sesión.');
   if(res.redirected)throw Error('La operación no pudo verificarse. Revisa el registro antes de repetir.');
   return res;
 }
 window.AuroraShield=Object.freeze({request});
})();
