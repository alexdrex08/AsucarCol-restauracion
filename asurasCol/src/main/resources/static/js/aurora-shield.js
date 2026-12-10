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
 function submitForm(input,fields={}){
   const url=new URL(input,window.location.href);
   if(url.origin!==window.location.origin||url.username||url.password)throw Error('Operación no permitida.');
   const token=document.querySelector('meta[name="asuras-csrf"]')?.content;
   const name=document.querySelector('meta[name="asuras-csrf-param"]')?.content;
   if(!token||!name)throw Error('No se pudo verificar la sesión. Recarga la página.');
   const form=document.createElement('form');form.method='post';form.action=url.href;form.hidden=true;
   for(const [key,value] of Object.entries({...fields,[name]:token})){
      const field=document.createElement('input');field.type='hidden';field.name=key;field.value=String(value??'');form.append(field);
   }
   document.body.append(form);form.requestSubmit();
 }
 window.AuroraShield=Object.freeze({request,submitForm});
})();
