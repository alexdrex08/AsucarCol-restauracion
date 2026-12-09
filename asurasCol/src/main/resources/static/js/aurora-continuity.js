/* Tab- and login-scoped descriptors; never store forms, tokens, HTML or records. */
(()=>{
 'use strict';
 const KEY='asuras.continuity.v1';
 const scope=()=>document.querySelector('meta[name="asuras-continuity-scope"]')?.content||'';
 const account=()=>document.querySelector('meta[name="asuras-shell-account"]')?.content||'';
 function read(){
   try{const raw=sessionStorage.getItem(KEY);if(!raw)return {};
     const s=JSON.parse(raw);
     if(!scope()||!account()||s?.scope!==scope()||s?.account!==account()){sessionStorage.removeItem(KEY);return {};}
     return s;
   }catch(e){return {};}
 }
 function write(values){try{if(!scope()||!account())return false;sessionStorage.setItem(KEY,JSON.stringify({...read(),...values,scope:scope(),account:account()}));return true;}catch(e){return false;}}
 function clear(){try{sessionStorage.removeItem(KEY);}catch(e){}}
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
 read(); // purge a previous scope on a new page
 let historyReload=false;
 window.addEventListener?.('pageshow',e=>{if(e.persisted){historyReload=true;window.location.reload();}});
 window.AuroraContinuity=Object.freeze({scope,isHistoryReload:()=>historyReload,readWindows:()=>sanitize(read().windows),saveWindows:items=>write({windows:sanitize(items)}),spv,setSpv,blockWrites,writesBlocked,clear,rect,sanitize,recoveryPlan});
})();
