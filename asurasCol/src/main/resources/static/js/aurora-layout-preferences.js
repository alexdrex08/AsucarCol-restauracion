/* 6.3 P1/P2: server-confirmed layouts only; opt-in adapter, no DOM mounting/storage. */
(()=>{
 'use strict';
 const M=window.AuroraLayoutModel,C=window.AuroraWidgetCatalog;
 if(M?.version!==1||C?.version!==1)return;
 const freeze=Object.freeze,HOME='home-workspace',FAVORITES='home-favorites',GRID=freeze({columns:128,rows:128}),MAX=256;
 const photoType='personal-imagen',CUSTOM='personal-acceso',SHORTCUTS='home-shortcuts';
 const custom=freeze({typeId:CUSTOM,title:'Acceso personalizado',dimensionConstraints:freeze({minW:1,maxW:2,minH:1,maxH:1,allowedShapes:freeze([freeze({w:1,h:1}),freeze({w:2,h:1})])})});
 const photo=freeze({typeId:photoType,title:'Imagen personal',dimensionConstraints:freeze({minW:1,maxW:4,minH:1,maxH:2,allowedShapes:freeze([[1,1],[2,1],[3,1],[4,1],[1,2],[2,2]].map(([w,h])=>freeze({w,h})))})});
 const photoSection=freeze({id:photoType,summaryRenderer:'photo-summary',fullRenderer:'photo-full',...photo.dimensionConstraints,minInstances:0,maxInstances:null});
 const shortcuts=freeze([
   freeze({typeId:'restauraciones-acceso',title:'Restauraciones',path:'/restauraciones',dimensionConstraints:freeze({minW:1,maxW:2,minH:1,maxH:1,allowedShapes:freeze([freeze({w:1,h:1}),freeze({w:2,h:1})])})}),
   freeze({typeId:'restauraciones-nueva-acceso',title:'Nueva restauración',path:'/restauraciones/nueva',dimensionConstraints:freeze({minW:1,maxW:2,minH:1,maxH:1,allowedShapes:freeze([freeze({w:1,h:1}),freeze({w:2,h:1})])})}),
   ...[['marcaciones-acceso','Marcaciones','/marcaciones'],['clientes-acceso','Clientes','/clientes']].map(([typeId,title,path])=>freeze({typeId,title,path,dimensionConstraints:freeze({minW:1,maxW:2,minH:1,maxH:1,allowedShapes:freeze([freeze({w:1,h:1}),freeze({w:2,h:1})])})}))
 ]);
 const shortcutSections=[...shortcuts,custom].map(d=>freeze({id:d.typeId,summaryRenderer:d.typeId+'-summary',fullRenderer:d.typeId+'-full',...d.dimensionConstraints,minInstances:0,maxInstances:null}));
 const surface=freeze({id:HOME,schemaVersion:1,placementPolicy:'bounded',sections:freeze([...C.layoutSections(),photoSection,...shortcutSections])});
 const favoriteTypes=freeze([...C.descriptors.map(d=>d.typeId),...shortcuts.map(d=>d.typeId)]);
 const validFavorites=types=>Array.isArray(types)&&types.length<=32&&Array.from(types).every(t=>favoriteTypes.includes(t))&&new Set(types).size===types.length;
 const favoritesOf=snapshot=>freeze((snapshot?.layouts[FAVORITES]?.placements||[]).map(p=>p.sectionType));
 const favoriteCandidate=(types,revision)=>({schemaVersion:1,surfaceId:FAVORITES,baseRevision:revision,viewportClass:'desktop',placements:types.map((t,x)=>({instanceId:t,sectionType:t,x,y:0,w:1,h:1}))});
 const homeGrid=freeze({columns:8,rows:4});
 const operationGrid=freeze({columns:3,rows:8});
 const groups=freeze({'inicio-modulos':freeze(['restauraciones','marcaciones','clientes','usuarios','parametros']),
   'marcaciones-resumen':freeze(['semana','mes','ritmo'])});
 function descriptor(surfaceId){
   if(surfaceId===HOME)return {surface,grid:GRID};
   if(!Object.hasOwn(groups,surfaceId))return null;
   return {surface:{id:surfaceId,schemaVersion:1,placementPolicy:'bounded',sections:groups[surfaceId].map(id=>({
     id,summaryRenderer:'section-summary',fullRenderer:'section-content',minW:1,maxW:3,minH:1,maxH:2,minInstances:1,maxInstances:1
   }))},grid:operationGrid};
 }
 function defaultCandidate(surfaceId,revision){
   if(!Object.hasOwn(groups,surfaceId)||!rev(revision))return null;
   return candidate({schemaVersion:1,surfaceId,baseRevision:revision,viewportClass:'desktop',
     placements:groups[surfaceId].map((id,i)=>({instanceId:id,sectionType:id,x:i%3,y:Math.floor(i/3),w:1,h:1}))},revision,surfaceId);
 }
 const exact=(o,keys)=>o!==null&&typeof o==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(o))&&
   Reflect.ownKeys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(o,k),'value'));
 const id=/^w-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
 const validId=v=>typeof v==='string'&&v.length===38&&id.test(v);
 const rev=n=>Number.isSafeInteger(n)&&n>=0;
 function candidate(raw,revision,surfaceId){
   const d=descriptor(surfaceId);if(!d)return null;
   if(!exact(raw,['schemaVersion','surfaceId','baseRevision','viewportClass','placements'])||raw.surfaceId!==surfaceId||
      raw.viewportClass!=='desktop'||raw.baseRevision!==revision||!Array.isArray(raw.placements)||raw.placements.length>MAX)return null;
   const checked=M.validateCandidate(d.surface,d.grid,raw);
   if(!checked.ok||checked.value.placements.some(p=>surfaceId===HOME?!validId(p.instanceId):p.instanceId!==p.sectionType))return null;
   return checked.value;
 }
 const navIds=new Set(['inicio','restauraciones','nueva-restauracion','clientes','marcaciones','reportes','reporte-general','exportaciones','perfil','config-perfil','config-general','aurora','usuarios','nuevo-usuario','nosotros']);
 function validTarget(t){
   if(typeof t!=='string')return false;
   if(t.startsWith('nav:'))return navIds.has(t.slice(4));
   const m=/^record:(restauracion-detalle|cliente-detalle):([1-9][0-9]{0,18})(?::([0-9]{4}))?$/.exec(t);
   return !!m&&m[0]===t&&(m[2].length<19||m[2]<='9223372036854775807')&&(m[1]==='restauracion-detalle'?!!m[3]:!m[3]);
 }
 const shortcutsOf=snapshot=>freeze((snapshot?.layouts[SHORTCUTS]?.placements||[]).map(p=>freeze({instanceId:p.instanceId,target:p.sectionType})));
 function validShortcuts(items,home){
   const required=(home?.placements||[]).filter(p=>p.sectionType===CUSTOM).map(p=>p.instanceId);
   return Array.isArray(items)&&items.length===required.length&&items.length<=32&&Array.from(items).every(p=>exact(p,['instanceId','target'])&&required.includes(p.instanceId)&&validTarget(p.target))&&new Set(items.map(p=>p.instanceId)).size===items.length;
 }
 function validateSnapshot(raw){
   if(!exact(raw,['schemaVersion','revision','layouts'])||raw.schemaVersion!==1||!rev(raw.revision)||
      !raw.layouts||typeof raw.layouts!=='object'||!exact(raw.layouts,Object.keys(raw.layouts))||Object.keys(raw.layouts).some(k=>k!==FAVORITES&&k!==SHORTCUTS&&!descriptor(k)))return null;
   const layouts={};
   for(const key of Object.keys(raw.layouts)){if(key===SHORTCUTS){
     const v=raw.layouts[key];
     if(!exact(v,['schemaVersion','surfaceId','baseRevision','viewportClass','placements'])||v.schemaVersion!==1||v.surfaceId!==SHORTCUTS||v.baseRevision!==raw.revision||v.viewportClass!=='desktop'||!Array.isArray(v.placements)||v.placements.length>32||!Array.from(v.placements).every((p,i)=>exact(p,['instanceId','sectionType','x','y','w','h'])&&validId(p.instanceId)&&validTarget(p.sectionType)&&p.x===i&&p.y===0&&p.w===1&&p.h===1))return null;
     layouts[key]=freeze({...v,placements:freeze(v.placements.map(p=>freeze({...p})))});
   }else if(key===FAVORITES){
     const v=raw.layouts[key],types=Array.isArray(v?.placements)?v.placements.map(p=>p?.sectionType):null;
     if(!validFavorites(types)||!exact(v,['schemaVersion','surfaceId','baseRevision','viewportClass','placements']))return null;
     const expected=favoriteCandidate(types,raw.revision);
     if(v.schemaVersion!==1||v.surfaceId!==FAVORITES||v.baseRevision!==raw.revision||v.viewportClass!=='desktop'||v.placements.some((p,i)=>!exact(p,['instanceId','sectionType','x','y','w','h'])||Object.keys(expected.placements[i]).some(k=>p[k]!==expected.placements[i][k])))return null;
     layouts[key]=freeze({...expected,placements:freeze(expected.placements.map(freeze))});
   }else{const v=candidate(raw.layouts[key],raw.revision,key);if(!v)return null;layouts[key]=v;}}
   if(!validShortcuts(shortcutsOf({layouts}),layouts[HOME]))return null;
   return freeze({schemaVersion:1,revision:raw.revision,layouts:freeze(layouts)});
 }
 // A write acknowledges the entire aggregate, not just the edited surface.
 // Unrelated layouts/favorites/shortcuts must survive with only a rebased revision.
 function acknowledges(before,after,body,path){
   if(path==='/reset')return Object.keys(after.layouts).length===0;
   const expected=new Map(Object.entries(before.layouts).map(([key,c])=>[key,c.placements]));
   const surfaceId=body.candidate.surfaceId;
   expected.set(surfaceId,body.candidate.placements);
   if(surfaceId===HOME){
     if(body.favorites!==undefined)expected.set(FAVORITES,favoriteCandidate(body.favorites,after.revision).placements);
     if(body.shortcuts?.length)expected.set(SHORTCUTS,body.shortcuts.map((p,x)=>({instanceId:p.instanceId,sectionType:p.target,x,y:0,w:1,h:1})));
     else expected.delete(SHORTCUTS);
   }
   return expected.size===Object.keys(after.layouts).length&&[...expected].every(([key,placements])=>
     Object.hasOwn(after.layouts,key)&&after.layouts[key].placements.length===placements.length&&placements.every((p,i)=>['instanceId','sectionType','x','y','w','h'].every(k=>p[k]===after.layouts[key].placements[i][k])));
 }
 const meta=()=>({scope:document.querySelector('meta[name="asuras-continuity-scope"]')?.content||'',
   account:document.querySelector('meta[name="asuras-shell-account"]')?.content||''});
 const identityStamp=raw=>raw&&typeof raw.scope==='string'&&raw.scope.length>0&&typeof raw.account==='string'&&raw.account.length>0?
   freeze({scope:raw.scope,account:raw.account}):null;
 const same=(a,b)=>!!a&&!!b&&a.scope===b.scope&&a.account===b.account;
 async function transport(url,opts){
   if(opts.method!=='GET')return window.AuroraShield.request(url,opts);
   const res=await fetch(url,{...opts,credentials:'same-origin',cache:'no-store'});
   const base=document.getElementById('azoe-root')?.dataset.base?.replace(/\/$/,'')||'';
   if(window.AuroraContinuity?.handleResponse?.(res,base))throw Error('session');
   return res;
 }
 const result=(ok,code,snapshot=null)=>freeze({ok,code,snapshot});
 function createClient({base='/',identity=meta,request=transport,timeoutMs=12000}={}){
   if(typeof base!=='string'||!/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]*$/.test(base)||typeof identity!=='function'||
      typeof request!=='function'||!Number.isSafeInteger(timeoutMs)||timeoutMs<1||timeoutMs>60000)throw new TypeError('Invalid layout client');
   const endpoint=base.replace(/\/$/,'')+'/api/aurora/layouts';
   let owner=null,snapshot=null,status='idle',generation=0,pending=null,closed=false;
   function abort(){generation++;pending?.abort();pending=null;}
   function clear(){abort();owner=null;snapshot=null;status='idle';}
   function sync(){let next=null;try{next=identityStamp(identity());}catch{}
     if(!(next===null&&owner===null)&&!same(next,owner)){clear();owner=next;}return next;}
   function state(){if(!closed)sync();return freeze({status:closed?'closed':status,snapshot});}
   async function execute(method,path,body,expected=null,photos=null){
     if(closed)return result(false,'closed');
     const stamp=sync();if(!stamp){status='unavailable';return result(false,'session-unverified');}
     if(pending)return result(false,'busy');
     const previous=snapshot,write=method!=='GET',controller=new AbortController(),gen=++generation;pending=controller;
     status=write?'saving':'loading';let listener;
     const aborted=new Promise((_,reject)=>{listener=()=>reject(Error('aborted'));controller.signal.addEventListener('abort',listener,{once:true});});
     aborted.catch(()=>{});
     let timedOut=false;
     const timer=setTimeout(()=>{timedOut=true;controller.abort();},timeoutMs);
     const current=()=>!closed&&gen===generation&&same(stamp,sync());
     const fail=(code,newStatus,retain=false)=>{
       if(!current())return result(false,'cancelled');
       if(!retain)snapshot=null;status=newStatus;return result(false,code,retain?snapshot:null);
     };
     try{
       const headers={Accept:'application/json','X-Aurora-Scope':stamp.scope};
       const opts={method,signal:controller.signal,headers};
       if(write){
         if(photos?.size){const form=new FormData();form.append('layout',JSON.stringify(body));for(const [id,file] of photos)form.append(id,file,'image');opts.body=form;}
         else{headers['Content-Type']='application/json';opts.body=JSON.stringify(body);}
       }
       const res=await Promise.race([request(endpoint+path,opts),aborted]);
       if(!current())return result(false,'cancelled');
       if(res.redirected||[401,403].includes(res.status))return fail('session-unverified','unavailable');
       if(res.status===409)return fail('revision-conflict','conflict');
       if(res.status===400||res.status===413)return fail('invalid-request',write?'ready':'error',write);
       if(!res.ok||!(res.headers.get('content-type')||'').includes('application/json'))return fail('unverified-response',write?'uncertain':'error');
       const parsed=validateSnapshot(await Promise.race([res.json(),aborted]));
       if(!current())return result(false,'cancelled');
       if(!parsed||(write&&(parsed.revision!==expected+1||!acknowledges(previous,parsed,body,path))))return fail('invalid-response',write?'uncertain':'error');
       snapshot=parsed;status='ready';return result(true,'confirmed',snapshot);
     }catch{return fail(timedOut?'timeout':'transport-failed',write?'uncertain':'error');}
     finally{clearTimeout(timer);controller.signal.removeEventListener('abort',listener);if(gen===generation)pending=null;}
   }
   function load(){return execute('GET','',null);}
   function save(raw,photos=new Map(),favorites=undefined,shortcuts=undefined){
     if(closed)return Promise.resolve(result(false,'closed'));sync();
     if(pending)return Promise.resolve(result(false,'busy'));
     if(status!=='ready'||!snapshot)return Promise.resolve(result(false,'reload-required'));
     const c=candidate(raw,snapshot.revision,raw?.surfaceId);if(!c||(c.surfaceId===HOME&&!M.validateCandidate(surface,homeGrid,c).ok))return Promise.resolve(result(false,'invalid-candidate'));
     if(!(photos instanceof Map)||photos.size>16||(photos.size&&c.surfaceId!==HOME))return Promise.resolve(result(false,'invalid-candidate'));
     const previous=new Set((snapshot.layouts[HOME]?.placements||[]).filter(p=>p.sectionType===photoType).map(p=>p.instanceId));
     const next=new Set(c.placements.filter(p=>p.sectionType===photoType).map(p=>p.instanceId));
     let total=0;
     for(const [id,file] of photos)if(!next.has(id)||!(file instanceof Blob)||!file.size||file.size>3*1024*1024||(total+=file.size)>12*1024*1024||!['image/jpeg','image/png'].includes(file.type))return Promise.resolve(result(false,'invalid-candidate'));
     if([...next].some(id=>!previous.has(id)&&!photos.has(id)))return Promise.resolve(result(false,'invalid-candidate'));
     if(favorites!==undefined&&(c.surfaceId!==HOME||!validFavorites(favorites)))return Promise.resolve(result(false,'invalid-candidate'));
     if(c.surfaceId===HOME){if(!validShortcuts(shortcuts===undefined?[]:shortcuts,c))return Promise.resolve(result(false,'invalid-candidate'));}else if(shortcuts!==undefined)return Promise.resolve(result(false,'invalid-candidate'));
     const expected=snapshot.revision,body={schemaVersion:1,baseRevision:expected,candidate:c,...(favorites===undefined?{}:{favorites:[...favorites]}),...(shortcuts===undefined?{}:{shortcuts:shortcuts.map(p=>({...p}))})};
     return photos.size?execute('POST','/'+HOME+'/photos',body,expected,new Map(photos)):execute('PUT','/'+c.surfaceId,body,expected);
   }
   function resetAll(confirmed){
     if(confirmed!==true)return Promise.resolve(result(false,'confirmation-required'));
     if(closed)return Promise.resolve(result(false,'closed'));sync();
     if(pending)return Promise.resolve(result(false,'busy'));
     if(status!=='ready'||!snapshot)return Promise.resolve(result(false,'reload-required'));
     const expected=snapshot.revision;return execute('POST','/reset',{schemaVersion:1,baseRevision:expected,confirm:true},expected);
   }
   function close(){clear();closed=true;}
   return freeze({state,load,save,resetAll,clear,close});
 }
 window.AuroraLayoutPreferences=freeze({version:1,validateSnapshot,createClient,descriptor,defaultCandidate,homeGrid,photo,shortcuts,custom,CUSTOM,validTarget,validShortcuts,shortcutsOf,favoriteTypes,validFavorites,favoritesOf});
})();
