/* Aurora Navigation Registry v1. Declarative contract, no navigation or authorization side effects. */
(()=>{
 'use strict';
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const normalize=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
 const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o};
 const rows=[
 ['inicio','Inicio','general','/principal','inicio','partial','inicio|principal|pagina principal|portada'],
 ['dashboard','Dashboard','compatibilidad','/dashboard','dashboard','partial','dashboard|dasboard|dashbord|tablero|panel de control',true],
 ['home-workspace','Home Workspace','general',null,null,'surface','home|home workspace|centro de control'],
 ['restauraciones','Restauraciones','operacion','/restauraciones','restauraciones','partial','restauraciones|lista de restauraciones|listado de restauraciones'],
 ['nueva-restauracion','Nueva restauración','operacion','/restauraciones/nueva',null,'full','nueva restauracion|crear restauracion'],
 ['restauracion-detalle','Ficha de restauración','operacion','/restauraciones/{id}','restauracion-detalle','partial',''],
 ['restauracion-gestion','Gestionar restauración','operacion','/restauraciones/{id}/gestion',null,'full',''],
 ['clientes','Clientes','operacion','/clientes','clientes','partial','clientes|lista de clientes'],
 ['cliente-detalle','Ficha de cliente','operacion','/clientes/{id}',null,'full',''],
 ['marcaciones','Marcaciones','operacion','/marcaciones','marcaciones','partial','marcaciones|ventas de marcaciones'],
 ['reportes','Reportes','analisis','/reportes/principal','reportes','partial','reportes|informes|vista principal de reportes'],
 ['reporte-general','Reporte general','analisis','/reportes/general','reportes-general','partial','reporte general|informe general|reportes generales'],
 ['exportaciones','Exportaciones','analisis','/exportaciones','exportaciones','partial','exportaciones|exportar a excel'],
 ['perfil','Mi perfil','cuenta','/perfil',null,'full','perfil|mi perfil|perfil de usuario'],
 ['config-perfil','Mi configuración','cuenta','/configuracion/perfil',null,'full','configuracion del perfil|configuracion de perfil|configuracion personal|mi configuracion|mis preferencias|personal|del perfil|de perfil'],
 ['config-general','Configuración general','administracion','/configuracion/sistema',null,'full','configuracion general|configuracion global|configuracion del sistema|parametros del sistema|parametros|general|global|del sistema|sistema'],
 ['aurora','Personaliza Aurora Glass','cuenta','/configuracion/cristal-sense',null,'full','aurora glass|personaliza aurora glass|personalizacion|personalizacion de aurora glass|cristal sense|configuracion de aurora glass|aurora'],
 ['usuarios','Usuarios','administracion','/usuarios',null,'full','usuarios|usuarios y roles|lista de usuarios|equipo'],
 ['nuevo-usuario','Registrar usuario','administracion','/usuarios/nuevo',null,'full','nuevo usuario|registrar usuario|crear usuario'],
 ['nosotros','Acerca de Asuras','general','/nosotros','nosotros','partial','nosotros|acerca de asuras']
 ];
 const catalog=freeze(rows.map(([id,label,group,path,view,strategy,a,legacy])=>({id,label,group,path,view,strategy,aliases:a?a.split('|'):[],legacy:!!legacy,capabilityId:'nav.'+id,paramSchema:{path:path?.includes('{id}')?['id']:[],query:id==='marcaciones'?['periodo','semana']:id==='exportaciones'?['modulo']:[]},presentationModes:strategy==='surface'?['overlay']:['page']})));
 const byId=new Map(catalog.map(d=>[d.id,d]));
 const describe=id=>byId.get(id==='nueva'?'nueva-restauracion':id)||null;
 function basePath(base){
   if(typeof base!=='string')return null;
   if(base===''||base==='/')return '';
   const p=base.endsWith('/')?base.slice(0,-1):base;
   return /^\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(p)&&!p.split('/').some(x=>x==='.'||x==='..')?p:null;
 }
 function positiveId(v){
   if(typeof v==='number'&&!Number.isSafeInteger(v))return null;
   if(typeof v!=='number'&&typeof v!=='string')return null;
   const s=String(v);
   return /^[1-9]\d{0,18}$/.test(s)&&(s.length<19||s<='9223372036854775807')?s:null;
 }
 function queryValue(k,v){
   if(typeof v!=='string'&&typeof v!=='number')return null;
   const s=String(v);
   if(k==='periodo')return /^(?:20\d\d|2100)-(?:0[1-9]|1[0-2])$/.test(s)?s:null;
   if(k==='semana')return /^[1-6]?$/.test(s)?s:null;
   if(k==='modulo')return ['restauraciones','clientes','marcaciones'].includes(s)?s:null;
   return null;
 }
 function resolve(id,parameters={},base='/'){
   const d=describe(id),prefix=basePath(base);
   if(!d||prefix===null||!parameters||typeof parameters!=='object'||Array.isArray(parameters))return null;
   const keys=Object.keys(parameters),allowed=[...d.paramSchema.path,...d.paramSchema.query];
   if(keys.some(k=>!allowed.includes(k)))return null;
   if(d.strategy==='surface')return keys.length?null:Object.freeze({id:d.id,strategy:'surface',action:'home-workspace'});
   let p=d.path;
   if(d.paramSchema.path.length){const n=own(parameters,'id')?positiveId(parameters.id):null;if(n===null)return null;p=p.replace('{id}',n);}
   const q=[];
   for(const k of d.paramSchema.query)if(own(parameters,k)){const v=queryValue(k,parameters[k]);if(v===null)return null;q.push(encodeURIComponent(k)+'='+encodeURIComponent(v));}
   return Object.freeze({id:d.id,strategy:d.strategy,view:d.view,path:prefix+p+(q.length?'?'+q.join('&'):'')});
 }
 function parseQuery(search){
   const params=Object.create(null);
   if(!search)return params;
   if(typeof search!=='string'||!search.startsWith('?')||search.length>512)return null;
   try{for(const pair of search.slice(1).split('&')){
     const i=pair.indexOf('='),k=decodeURIComponent((i<0?pair:pair.slice(0,i)).replace(/\+/g,' ')),v=decodeURIComponent((i<0?'':pair.slice(i+1)).replace(/\+/g,' '));
     if(!k||own(params,k))return null;params[k]=v;
   }}catch(e){return null}
   return params;
 }
 // The input is a parsed URL, not an arbitrary navigation instruction.
 function classify(url,base,origin){
   const prefix=basePath(base);
   if(prefix===null||!url||typeof origin!=='string'||!/^https?:\/\/[^/]+$/.test(origin)||url.origin!==origin||url.hash||url.username||url.password||typeof url.pathname!=='string'||!url.pathname.startsWith(prefix+'/'))return null;
   const p=url.pathname.slice(prefix.length),params=parseQuery(url.search);
   if(!params)return null;
   for(const d of catalog){
     if(!d.path)continue;
     if(d.paramSchema.path.length){
       const [before,after]=d.path.split('{id}');
       if(!p.startsWith(before)||!p.endsWith(after)||p.length<=before.length+after.length)continue;
       const raw=p.slice(before.length,after?-after.length:undefined);
       if(!positiveId(raw)||own(params,'id'))continue;
       const result=resolve(d.id,{...params,id:raw},base);if(result)return result;
     }else if(p===d.path)return resolve(d.id,params,base);
   }
   return null;
 }
 function aliases(term,{includeLegacy=false}={}){
   const q=normalize(term);if(!q)return [];
   return catalog.filter(d=>(includeLegacy||!d.legacy)&&(d.aliases.includes(q)||normalize(d.label)===q));
 }
 // Presentation eligibility only, from server-rendered links; NOT authorization.
 function menuDestinations({base='/',origin,anchors=[],homeControl=null,includeLegacy=false}={}){
   if(basePath(base)===null||typeof origin!=='string'||!/^https?:\/\/[^/]+$/.test(origin))return [];
   const links=Array.from(anchors);
   return catalog.filter(d=>{
     if(d.legacy&&!includeLegacy)return false;
     if(d.strategy==='surface')return !!(homeControl?.id==='ag-home-launch'&&homeControl.isConnected&&!homeControl.disabled&&!homeControl.hidden);
     if(d.paramSchema.path.length)return false;
     const target=resolve(d.id,{},base);
     return links.some(a=>a&&a.origin===origin&&a.pathname===target.path&&!a.search&&!a.hash&&!a.username&&!a.password&&!a.hasAttribute?.('download')&&(!a.target||a.target==='_self'));
   });
 }
 const partialRoutes=freeze(Object.fromEntries(catalog.filter(d=>d.strategy==='partial'&&!d.paramSchema.path.length).map(d=>[d.path,d.view])));
 window.AuroraNavigationRegistry=Object.freeze({version:1,catalog,describe,resolve,classify,aliases,menuDestinations,partialRoutes});
})();
