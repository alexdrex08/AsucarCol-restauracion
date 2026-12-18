/* 6.3 P1: server-confirmed layouts only; opt-in adapter, no DOM mounting/storage. */
(()=>{
 'use strict';
 const M=window.AuroraLayoutModel,C=window.AuroraWidgetCatalog;
 if(M?.version!==1||C?.version!==1)return;
 const freeze=Object.freeze,HOME='home-workspace',GRID=freeze({columns:128,rows:128}),MAX=256;
 const surface=freeze({id:HOME,schemaVersion:1,placementPolicy:'bounded',sections:C.layoutSections()});
 const exact=(o,keys)=>o!==null&&typeof o==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(o))&&
   Reflect.ownKeys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(o,k),'value'));
 const id=/^w-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
 const rev=n=>Number.isSafeInteger(n)&&n>=0;
 function candidate(raw,revision){
   if(!exact(raw,['schemaVersion','surfaceId','baseRevision','viewportClass','placements'])||raw.surfaceId!==HOME||
      raw.viewportClass!=='desktop'||raw.baseRevision!==revision||!Array.isArray(raw.placements)||raw.placements.length>MAX)return null;
   const checked=M.validateCandidate(surface,GRID,raw);
   if(!checked.ok||checked.value.placements.some(p=>!id.test(p.instanceId)))return null;
   return checked.value;
 }
 function validateSnapshot(raw){
   if(!exact(raw,['schemaVersion','revision','layouts'])||raw.schemaVersion!==1||!rev(raw.revision)||
      (!exact(raw.layouts,[])&&!exact(raw.layouts,[HOME])))return null;
   const layouts={};
   if(Object.hasOwn(raw.layouts,HOME)){const v=candidate(raw.layouts[HOME],raw.revision);if(!v)return null;layouts[HOME]=v;}
   return freeze({schemaVersion:1,revision:raw.revision,layouts:freeze(layouts)});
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
   async function execute(method,path,body,expected=null){
     if(closed)return result(false,'closed');
     const stamp=sync();if(!stamp){status='unavailable';return result(false,'session-unverified');}
     if(pending)return result(false,'busy');
     const write=method!=='GET',controller=new AbortController(),gen=++generation;pending=controller;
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
       if(write){headers['Content-Type']='application/json';opts.body=JSON.stringify(body);}
       const res=await Promise.race([request(endpoint+path,opts),aborted]);
       if(!current())return result(false,'cancelled');
       if(res.redirected||[401,403].includes(res.status))return fail('session-unverified','unavailable');
       if(res.status===409)return fail('revision-conflict','conflict');
       if(res.status===400||res.status===413)return fail('invalid-request',write?'ready':'error',write);
       if(!res.ok||!(res.headers.get('content-type')||'').includes('application/json'))return fail('unverified-response',write?'uncertain':'error');
       const parsed=validateSnapshot(await Promise.race([res.json(),aborted]));
       if(!current())return result(false,'cancelled');
       if(!parsed||(write&&parsed.revision!==expected+1))return fail('invalid-response',write?'uncertain':'error');
       // A confirmed save must contain the requested geometry; a confirmed reset must be empty.
       if(write&&((path==='/reset'&&Object.keys(parsed.layouts).length!==0)||
          (path!=='/reset'&&(!parsed.layouts[HOME]||JSON.stringify(parsed.layouts[HOME].placements)!==JSON.stringify(body.candidate.placements)))))
         return fail('invalid-response','uncertain');
       snapshot=parsed;status='ready';return result(true,'confirmed',snapshot);
     }catch{return fail(timedOut?'timeout':'transport-failed',write?'uncertain':'error');}
     finally{clearTimeout(timer);controller.signal.removeEventListener('abort',listener);if(gen===generation)pending=null;}
   }
   function load(){return execute('GET','',null);}
   function save(raw){
     if(closed)return Promise.resolve(result(false,'closed'));sync();
     if(pending)return Promise.resolve(result(false,'busy'));
     if(status!=='ready'||!snapshot)return Promise.resolve(result(false,'reload-required'));
     const c=candidate(raw,snapshot.revision);if(!c)return Promise.resolve(result(false,'invalid-candidate'));
     const expected=snapshot.revision;
     return execute('PUT','/'+HOME,{schemaVersion:1,baseRevision:expected,candidate:c},expected);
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
 window.AuroraLayoutPreferences=freeze({version:1,validateSnapshot,createClient});
})();
