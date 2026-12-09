/* Explicit name preference intents, independent of business operations. */
(()=>{
 'use strict';
 const normalize=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[¡!¿?.,;:]+$/,'').replace(/\s+/g,' ');
 const valid=s=>typeof s==='string'&&s.trim().length<=60&&/\p{L}/u.test(s)&&/^[\p{L}\p{M}\p{N} .’'_-]+$/u.test(s.trim());
 function parse(q,awaiting=false){
   const raw=String(q||'').trim(),n=normalize(raw);
   if(/^(?:usar (?:mi |el )?(?:nombre|usuario) del sistema|usuario del sistema|nombre del sistema|llamame (?:por )?mi nombre del sistema)$/.test(n))return {mode:'system'};
   if(/^(?:preguntar(?:me)? despues|preguntame despues|mas tarde|ahora no)$/.test(n))return awaiting?{mode:'later'}:null;
   if(/^(?:escribir (?:mi )?(?:nombre|alias)(?: o alias)?|llamame de (?:otra|ota) (?:forma|manera)|quiero cambiar (?:mi )?(?:nombre|nombr|alias|forma de trato)|cambiar (?:mi )?(?:nombre|alias)|llamame|mejor dime|ahora me llamo)$/.test(n))return {mode:'ask'};
   const m=raw.match(/^(?:azoe[, ]+)?(?:ll[aá]mame|mejor dime|ahora me llamo|a partir de ahora ll[aá]mame|mi (?:nuevo )?(?:nombre|alias) es|quiero que me llames|dime a partir de ahora|quiero cambiar mi (?:nombre|alias) a|puedes llamarme|me puedes llamar)[,:]?\s+(.+)$/iu);
   const command=/^(?:hola|buenas|buenos dias|buenas tardes|gracias|si|no|ok|vale|listo|perfecto|cancelar|cancela|ayuda|(?:abre|abrir|cierra|cerrar|minimiza|minimizar|restaura|maximiza|centra|consulta|consultar|busca|buscar|muestra|ver|dime|cuanto|cuantos|cuanta|cuantas|que|quien|como|cuando|donde|registra|cambia|guarda|exporta|hoy|ayer|spv|cliente|clientes|restauracion|restauraciones|marcaciones|ventanas|mis|vamos|llevame|ir|navega|confirmar|confirmo|estado|presupuesto|historial|informacion|guias|registro|ventas|vendi|necesito|quiero|ubica|localiza|encuentra|actualiza|modifica|cambiar|cambiale|cambialo|cambiala|pasar|pasa|pasalo|pasala|muevelo|muevela|el estado|el historial|las guias|mi saldo|los datos)\b.*)$/;
   if(m){const alias=m[1].trim().replace(/[!?.]+$/,'');if(command.test(normalize(alias)))return null;return valid(alias)?{mode:'alias',alias}:{mode:'invalid'};}
   if(!awaiting||command.test(n)||/\d{4,}/.test(raw)||/[?¿]/.test(raw)||n.split(' ').length>5||/\b(?:spv|marcaciones|restauraciones|clientes|presupuesto|ventanas|hoy|ayer|semana|mes|historial|estado|ventas|vendi|cuanto|cuantos|cuantas|consulta|consultar|abre|abrir|cierra|cerrar|minimiza|confirmar|por favor|me falta|me ayudas|me puedes|cambialo|cambiala|cambiale|pasalo|pasala|muevelo|muevela)\b/.test(n))return null;
   return valid(raw)?{mode:'alias',alias:raw}:null;
 }
 window.AzoeTrato=Object.freeze({parse,valid});
})();
