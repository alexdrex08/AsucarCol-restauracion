/* Azoe navigation — fixed internal destinations, only existing rendered menu links. */
(()=>{
 'use strict';
 const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 const catalog=[
 ['inicio','Inicio','/principal','inicio|principal|pagina principal|home|portada'],
 ['dashboard','Dashboard','/dashboard','dashboard|dasboard|dashbord|tablero|panel de control'],
 ['restauraciones','Restauraciones','/restauraciones','restauraciones|lista de restauraciones|listado de restauraciones'],
 ['nueva','Nueva restauración','/restauraciones/nueva','nueva restauracion|crear restauracion'],
 ['clientes','Clientes','/clientes','clientes|lista de clientes'],
 ['marcaciones','Marcaciones','/marcaciones','marcaciones|ventas de marcaciones'],
 ['reportes','Reportes','/reportes/principal','reportes|informes|vista principal de reportes'],
 ['reporte-general','Reporte general','/reportes/general','reporte general|informe general|reportes generales'],
 ['perfil','Perfil','/perfil','perfil|mi perfil|perfil de usuario'],
 ['config-perfil','Configuración del perfil','/configuracion/perfil','configuracion del perfil|configuracion de perfil|configuracion personal|mi configuracion|mis preferencias|personal|del perfil|de perfil|perfil'],
 ['config-general','Configuración general','/configuracion/sistema','configuracion general|configuracion global|configuracion del sistema|parametros del sistema|parametros|general|global|del sistema|sistema'],
 ['aurora','Personaliza Aurora Glass','/configuracion/cristal-sense','aurora glass|personaliza aurora glass|personalizacion|personalizacion de aurora glass|cristal sense|configuracion de aurora glass|aurora'],
 ['usuarios','Usuarios','/usuarios','usuarios|usuarios y roles|lista de usuarios|equipo'],
 ['nuevo-usuario','Registrar usuario','/usuarios/nuevo','nuevo usuario|registrar usuario|crear usuario']
 ].map(([id,title,route,a])=>({id,title,route,aliases:a.split('|')}));
 const config=['config-perfil','config-general','aurora'];
 let pending=null;
 function links(base){
  const prefix=String(base||'/').replace(/\/$/,'');
  if(prefix&&!/^\/(?:[a-zA-Z0-9_.-]+\/)*[a-zA-Z0-9_.-]+$/.test(prefix))return [];
  const menu=Array.from(document.querySelectorAll('#sidebar-wrapper a[href], .asuras-glass-nav a[href]'));
  return catalog.map(item=>{
   const pathname=prefix+item.route;
   const anchor=menu.find(a=>a.origin===window.location.origin&&a.pathname===pathname&&!a.search&&!a.hash&&!a.hasAttribute('download')&&(!a.target||a.target==='_self'));
   return anchor?{...item,anchor,pathname}:null;
  }).filter(Boolean);
 }
 const reply=(mensaje,items=[],target=null)=>({titulo:'Navegación de Asuras',mensaje,datos:[],opciones:items.map((x,i)=>({numero:i+1,etiqueta:x.title,valor:'Elegir destino '+x.id})),sugerencias:[],enlaces:[],pedirFecha:false,navegacion:target});
 function choose(item){pending=null;if(window.location.pathname===item.pathname)return reply('Ya estás en '+item.title+'.');return reply('Vamos a '+item.title+'.',[],item.anchor);}
 function handle(question,base='/'){
  let n=norm(question).replace(/^(?:(?:azoe|hola|por favor|oye|bien|listo) )+/,'').replace(/ por favor$/,'');
  const available=links(base);
  if(pending){
   if(/^(?:cancelar|cancela|no|no gracias|mejor no|dejalo)$/.test(n)){pending=null;return reply('De acuerdo, seguimos en esta página.');}
   const chosen=n.match(/^elegir destino ([a-z0-9 ]+)$/);
   const num=n.match(/^(?:opcion |la |el )?([1-9]|primera|primero|segunda|segundo|tercera|tercero)$/);
   const ord={primera:1,primero:1,segunda:2,segundo:2,tercera:3,tercero:3};
   let item=chosen?pending.find(x=>norm(x.id)===chosen[1]):num?pending[(ord[num[1]]||Number(num[1]))-1]:pending.find(x=>x.aliases.includes(n)||norm(x.title)===n);
   if(item){const live=available.find(x=>x.id===item.id);pending=null;return live?choose(live):reply('Ese apartado ya no está disponible en el menú.');}
   if(chosen||num)return reply('Elige uno de los destinos disponibles.',pending);
   pending=null;
  }
  if(/^elegir destino\b/.test(n))return reply('Esa selección ya no está activa. Dime a qué apartado quieres ir.');
  const m=n.match(/^(?:(?:puedes|podrias) (?:llevarme|ir|navegar)|(?:quiero|quisiera|necesito) ir|vamos|vayamos|ir|ve|vete|llevame|navega|dirigeme|regresemos|volvamos|regresa|vuelve|cambia de pagina) (?:a|al|hacia) (.+)$/);
  const abrir=n.match(/^(?:abre|abrir) (.+)$/);
  if(!m&&!abrir)return null;
  const q=(m?m[1]:abrir[1]).replace(/^(?:la |el |los |las )/,'').replace(/^(?:pagina|apartado|modulo|seccion) (?:de |del )?/,'').replace(/^(?:la |el |los |las )/,'');
  if(/^(?:ver|consultar|buscar|revisar|registrar|cambiar|abrir|cerrar|minimizar|restaurar|maximizar|centrar|mostrar|crear)\b/.test(q)&&q!=='crear restauracion'&&q!=='registrar usuario')return null;
  if(abrir&&!catalog.some(x=>x.aliases.includes(q))&&!['configuracion','ajustes','preferencias'].includes(q))return null;
  if(['configuracion','ajustes','preferencias'].includes(q)){
   pending=available.filter(x=>config.includes(x.id));
   return pending.length?reply('¿A cuál configuración quieres ir?',pending):reply('No hay opciones de configuración disponibles en este menú.');
  }
  const matches=catalog.filter(x=>x.aliases.includes(q));
  const match=matches.find(x=>x.id==='perfil')||matches[0];
  if(match){const live=available.find(x=>x.id===match.id);return live?choose(live):reply('Ese apartado no está disponible desde tu menú actual.');}
  return reply('No identifiqué ese apartado. Puedes pedirme ir a Inicio, Dashboard, Restauraciones, Clientes, Marcaciones, Reportes, Perfil o Configuración.');
 }
 window.AzoeNavigation=Object.freeze({handle,reset(){pending=null;}});
})();
