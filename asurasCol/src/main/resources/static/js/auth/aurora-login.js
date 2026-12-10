/* Progressive enhancement of Spring Security form login. Only a server-confirmed
   204 + explicit acceptance header can trigger the success transition. */
(()=>{
 'use strict';
 const form=document.getElementById('aurora-login-form');
 if(!form||!window.fetch||!window.FormData||!window.URLSearchParams)return;
 const submit=form.querySelector('button[type="submit"]'),status=document.getElementById('aurora-login-status');
 let pending=false;
 const accepted=res=>res.status===204&&res.headers.get('X-Asuras-Login')==='accepted'&&!res.redirected;
 function say(type,message){
   if(window.AuroraNotifications?.show){status.textContent='';window.AuroraNotifications.show(type,message);}
   else{status.classList.remove('visually-hidden');status.textContent=message;}
 }
 function reset(){pending=false;submit.disabled=false;form.removeAttribute('aria-busy');}
 form.addEventListener('submit',async e=>{
   if(e.defaultPrevented)return;
   let endpoint,destination;
   try{endpoint=new URL(form.action,window.location.href);destination=new URL(form.dataset.destination,window.location.href);
     if(endpoint.origin!==window.location.origin||destination.origin!==window.location.origin||!endpoint.pathname.endsWith('/login')||!destination.pathname.endsWith('/principal'))return;
   }catch(err){return;}
   if(pending){e.preventDefault();return;}
   let data;try{data=new URLSearchParams(new FormData(form));}catch(err){return;}
   e.preventDefault();pending=true;
   submit.disabled=true;form.setAttribute('aria-busy','true');
   status.textContent='Verificando credenciales…';
   try{
     const res=await window.fetch(endpoint.href,{method:'POST',body:data,credentials:'same-origin',cache:'no-store',redirect:'error',headers:{'X-Asuras-Login':'transition-v1','Accept':'application/json'}});
     if(!accepted(res)){
       if(res.status===401){
         say('error','Correo o contraseña incorrectos.');
         const password=form.querySelector('input[name="contrasena"]');if(password){password.value='';password.focus();}
       }else if(res.status===403)say('warning','No se pudo verificar el formulario. Recarga la página antes de volver a intentarlo.');
       else say('error','No se pudo verificar el inicio de sesión. Recarga la página antes de intentarlo nuevamente.');
       reset();return;
     }
     status.textContent='Sesión iniciada.';
     const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
     const animation=window.AuroraMotion?.loginExit(document.body,reduced);
     if(animation){
       // A cancelled or stalled animation must not block an authenticated user.
       let timer;try{await Promise.race([animation.finished,new Promise(resolve=>{timer=setTimeout(resolve,400);})]);}
       catch(err){}finally{clearTimeout(timer);}
     }
     window.location.assign(destination.href);
   }catch(err){
     say('error','No se pudo verificar el inicio de sesión. Comprueba la conexión y recarga la página.');
     reset();
   }
 });
 window.addEventListener('pageshow',e=>{if(e.persisted)reset();});
})();
