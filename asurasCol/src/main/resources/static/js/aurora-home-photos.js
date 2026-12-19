/* Private photo bytes are fetched only for confirmed instances. Blob URLs are session-memory only. */
(()=>{
 'use strict';
 const idPattern=/^w-[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
 const validFile=file=>file instanceof Blob&&file.size>0&&file.size<=3*1024*1024&&['image/jpeg','image/png'].includes(file.type);
 function create({base,identity,request=fetch,urls=URL,timeoutMs=12000}){
   if(typeof base!=='string'||!/^\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]*$/.test(base))throw Error('invalid-base');
   let generation=0,controller=null,values=new Map(),closed=false,ownerStamp=null;
   function clear(){generation++;controller?.abort();controller=null;for(const url of values.values())urls.revokeObjectURL(url);values.clear();ownerStamp=null;}
   function get(id){if(ownerStamp!==null&&ownerStamp!==JSON.stringify(identity())){clear();return null;}return values.get(id)||null;}
   async function refresh(ids,changed=null){
     if(closed||!Array.isArray(ids)||ids.length>32||ids.some(id=>!idPattern.test(id))||new Set(ids).size!==ids.length){clear();return false;}
     const owner=identity();if(!owner?.scope||!owner?.account){clear();return false;}
     const stamp=JSON.stringify(owner);
     // Only an owner-confirmed save may reuse unchanged, already authorized URLs.
     if(changed===null||ownerStamp!==stamp)clear();
     else{
       generation++;controller?.abort();controller=null;
       const keep=new Set(ids);
       for(const [id,url] of values)if(!keep.has(id)||changed.includes(id)){urls.revokeObjectURL(url);values.delete(id);}
     }
     const gen=generation,active=new AbortController();controller=active;ownerStamp=stamp;
     const timer=setTimeout(()=>active.abort(),timeoutMs);
     const live=()=>!closed&&gen===generation&&!active.signal.aborted&&stamp===JSON.stringify(identity());
     try{
       // Bounded concurrency; an individual unavailable photo does not block the layout.
       const pending=ids.filter(id=>!values.has(id));let unauthorized=false;
       async function worker(){
         while(pending.length&&live()&&!unauthorized){
           const id=pending.shift();
           try{
             const res=await request(base.replace(/\/$/,'')+'/api/aurora/layouts/home-workspace/photos/'+id,{credentials:'same-origin',cache:'no-store',signal:active.signal,headers:{Accept:'image/jpeg','X-Aurora-Scope':owner.scope}});
             if(!live())return;
             if(res.redirected||res.status===401||res.status===403){unauthorized=true;clear();return;}
             if(!res.ok||res.headers.get('content-type')?.split(';')[0]!=='image/jpeg')continue;
             const blob=await res.blob();if(!live())return;
             if(blob.type==='image/jpeg'&&blob.size>0&&blob.size<=1024*1024)values.set(id,urls.createObjectURL(blob));
           }catch{}
         }
       }
       await Promise.race([Promise.all(Array.from({length:Math.min(4,ids.length)},worker)),new Promise(resolve=>{if(active.signal.aborted)resolve();else active.signal.addEventListener("abort",resolve,{once:true});})]);
       if(!live()){if(gen===generation)clear();return false;}return !unauthorized;
     }finally{clearTimeout(timer);if(controller===active)controller=null;}
   }
   return Object.freeze({get,refresh,clear,close(){closed=true;clear();}});
 }
 window.AuroraHomePhotos=Object.freeze({create,validFile});
})();
