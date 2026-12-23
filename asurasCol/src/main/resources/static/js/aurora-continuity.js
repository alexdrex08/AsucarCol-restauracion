/* Tab- and login-scoped descriptors; never store forms, tokens, HTML or records. */
(()=>{
 'use strict';
 const KEY='asuras.continuity.v1',REC='asuras.session-recovery.v1',TTL=12*60*60*1000;
 let revoked=false;
 const readKey=k=>{try{return JSON.parse(sessionStorage.getItem(k)||'null');}catch(e){return null;}};
 const remove=k=>{try{sessionStorage.removeItem(k);}catch(e){}};
 const scope=()=>document.querySelector('meta[name="asuras-continuity-scope"]')?.content||'';
 const account=()=>document.querySelector('meta[name="asuras-shell-account"]')?.content||'';
 function read(){
   if(revoked)return {};
   try{const raw=sessionStorage.getItem(KEY);if(!raw)return {};
     const s=JSON.parse(raw);
     if(!scope()||!account()||s?.scope!==scope()||s?.account!==account()){sessionStorage.removeItem(KEY);return {};}
     return s;
   }catch(e){return {};}
 }
 function write(values){try{if(revoked||!scope()||!account())return false;sessionStorage.setItem(KEY,JSON.stringify({...read(),...values,scope:scope(),account:account()}));return true;}catch(e){return false;}}
 function clear(){remove(KEY);remove(REC);}
 function notifyRevoked(){if(typeof CustomEvent==='function')document.dispatchEvent?.(new CustomEvent('aurora:layout-session-revoked'));}
 function invalidate(){if(!revoked){revoked=true;notifyRevoked();}clear();}
 function logout(){invalidate();try{channel?.postMessage('logout');}catch(e){}}
 function spv(){const x=read().spv;return typeof x==='string'&&/^\d{10,13}$/.test(x)?x:null;}
 function setSpv(x){return write({spv:typeof x==='string'&&/^\d{10,13}$/.test(x)?x:null,writeBlocked:false});}
 function blockWrites(){return write({writeBlocked:true});}
 function writesBlocked(){return read().writeBlocked===true;}
 function rect(x){return x&&['x','y','w','h'].every(k=>typeof x[k]==='number'&&Number.isFinite(x[k])&&Math.abs(x[k])<=100000)&&x.w>0&&x.h>0?{x:x.x,y:x.y,w:x.w,h:x.h}:null;}
 function sanitize(items){
   if(!Array.isArray(items))return [];
   const seen=new Set(),out=[];
   for(const x of items.slice(0,8)){
     if(!x||typeof x.origin!=='string'||x.origin.length>240||!x.origin.startsWith('/')||x.origin.startsWith('//')||typeof x.kind!=='string'||!/^[a-z-]{1,40}$/.test(x.kind)||!['open','minimized'].includes(x.state))continue;
     const k=x.origin+'\n'+x.kind;if(seen.has(k))continue;seen.add(k);
     out.push({origin:x.origin,kind:x.kind,state:x.state,rect:rect(x.rect),maximized:x.maximized===true,order:Number.isFinite(x.order)?x.order:0});
   }
   return out.sort((a,b)=>a.order-b.order);
 }
 function recoveryPlan(items,openMax,dockMax){
   const all=sanitize(items),dock=all.filter(x=>x.state==='minimized').slice(0,dockMax),open=all.filter(x=>x.state==='open'),visible=open.slice(-Math.max(1,openMax));
   for(const x of open.slice(0,Math.max(0,open.length-openMax)))if(dock.length<dockMax)dock.push({...x,state:'minimized'});
   return [...dock,...visible];
 }
 // Only existing allowlisted window paths and section identifiers, no query text or record bodies.
 function recoverable(items){
   const kinds=['cumplimiento','registro','presupuesto','estadisticas','historial','asesores','exportaciones'];
   return sanitize(items).filter(x=>{
     if(/^\/(?:[A-Za-z0-9_-]+\/)*restauraciones\/[1-9]\d*$/.test(x.origin))return ['informacion-restauracion','guias','historial-restauracion'].includes(x.kind);
     if(!/^\/(?:[A-Za-z0-9_-]+\/)*marcaciones(?:\?(?:periodo=(?:20\d\d|2100)-(?:0[1-9]|1[0-2])(?:&semana=[1-6]?)?|semana=[1-6]?(?:&periodo=(?:20\d\d|2100)-(?:0[1-9]|1[0-2]))?))?$/.test(x.origin))return false;
     return kinds.includes(x.kind);
   });
 }
 function candidate(){
   const c=readKey(REC);
   if(!c||typeof c.account!=='string'||typeof c.scope!=='string'||!Number.isFinite(c.created)||Date.now()-c.created<0||Date.now()-c.created>TTL||!recoverable(c.windows).length){remove(REC);return null;}
   return {account:c.account,scope:c.scope,created:c.created,windows:recoverable(c.windows)};
 }
 function checkpoint(s,items=s?.windows){
   const windows=recoverable(items);
   if(!s?.account||!s?.scope||!windows.length)return false;
   try{sessionStorage.setItem(REC,JSON.stringify({account:s.account,scope:s.scope,created:Date.now(),windows}));return true;}catch(e){return false;}
 }
 function expire(items){
   if(revoked)return false;
   const old={...read(),account:account(),scope:scope()};const result=checkpoint(old,items===undefined?old.windows:items);
   revoked=true;notifyRevoked();remove(KEY);return result;
 }
 function offer(){
   if(revoked||!scope()||!account())return null;
   const c=candidate();if(!c)return null;
   if(c.account!==account()||c.scope===scope()){remove(REC);return null;}
   return {open:c.windows.filter(x=>x.state==='open').length,minimized:c.windows.filter(x=>x.state==='minimized').length,total:c.windows.length};
 }
 function take(){
   if(!offer())return [];
   const c=candidate();remove(REC);
   // Explicit new authentication never carries the previous SPV or write lock.
   write({spv:null,writeBlocked:false});
   return c?.windows||[];
 }
 function discard(){if(!offer())return false;remove(REC);return true;}
 const loginMode=document.querySelector('meta[name="asuras-login-mode"]')?.content;
 if(!scope()||!account()){
   if(loginMode==='reauth'){const old=readKey(KEY);if(!candidate())checkpoint(old);remove(KEY);}
   else if(loginMode==='error'){remove(KEY);candidate();}
   else if(loginMode==='logout'){clear();}
   else {clear();}
 }else{read();offer();}
 let channel=null;
 try{if(typeof BroadcastChannel==='function'){
   channel=new BroadcastChannel('asuras.logout.v1');
   channel.onmessage=e=>{if(e.data==='logout')invalidate();};
 }}catch(e){}
 function loginUrl(res,base){
   try{if(!res?.redirected||!res.url)return null;
     const u=new URL(res.url,window.location.href);
     return u.origin===window.location.origin&&u.pathname===base+'/auth/login'&&u.searchParams.has('reauth')?u.href:null;
   }catch(e){return null;}
 }
 function handleResponse(res,base){
   const url=loginUrl(res,base);if(!url)return false;
   if(window.AuroraCore?.expireSession)window.AuroraCore.expireSession(url);
   else{expire();window.location.assign(url);}
   return true;
 }
 // Also installed on traditional configuration pages, where Aurora Core is disabled.
 function logoutTarget(value){try{const u=new URL(value,window.location.href);return u.origin===window.location.origin&&/\/logout$/.test(u.pathname);}catch(e){return false;}}
 document.addEventListener?.('click',e=>{const a=e.target.closest?.('a[href]');if(a&&logoutTarget(a.href))logout();},true);
 document.addEventListener?.('submit',e=>{if(logoutTarget(e.target.action))logout();},true);
 if(loginMode==='logout'){try{channel?.postMessage('logout');}catch(e){}}
 let historyReload=false;
 window.addEventListener?.('pageshow',e=>{if(e.persisted){historyReload=true;window.location.reload();}});
 window.AuroraContinuity=Object.freeze({scope,isRevoked:()=>revoked,offer,take,discard,expire,invalidate,loginUrl,handleResponse,logout,isHistoryReload:()=>historyReload,readWindows:()=>sanitize(read().windows),saveWindows:items=>write({windows:sanitize(items)}),spv,setSpv,blockWrites,writesBlocked,clear,rect,sanitize,recoveryPlan});
})();

