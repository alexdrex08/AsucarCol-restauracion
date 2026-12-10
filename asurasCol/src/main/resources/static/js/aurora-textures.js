/* Bounded cache of mathematical displacement textures. No user data or DOM references. */
(()=>{
 'use strict';
 const cache=new Map(),MAX=24;
 const stats={hits:0,misses:0,evictions:0,generated:0};
 function texture(w,h,tw,th,r,field){
   if(![w,h,tw,th,r].every(Number.isFinite)||w<1||h<1||r<0||!Number.isInteger(tw)||!Number.isInteger(th)||tw<1||th<1||tw>260||th>160||tw*th>38400||typeof field!=='function')return null;
   const key=[w,h,tw,th,r].join(':');
   if(cache.has(key)){const url=cache.get(key);cache.delete(key);cache.set(key,url);stats.hits++;return url;}
   stats.misses++;
   const canvas=document.createElement('canvas');canvas.width=tw;canvas.height=th;
   const ctx=canvas.getContext('2d');if(!ctx)return null;
   const img=ctx.createImageData(tw,th);
   for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
     const [red,green]=field((x+.5)*w/tw,(y+.5)*h/th,w,h,r);
     const i=(y*tw+x)*4;img.data[i]=red;img.data[i+1]=green;img.data[i+2]=128;img.data[i+3]=255;
   }
   ctx.putImageData(img,0,0);const url=canvas.toDataURL('image/png');stats.generated++;
   cache.set(key,url);if(cache.size>MAX){cache.delete(cache.keys().next().value);stats.evictions++;}
   return url;
 }
 window.AuroraTextures=Object.freeze({texture,diagnostics:()=>({...stats,entries:cache.size}),clear:()=>cache.clear()});
 window.addEventListener('pagehide',()=>cache.clear());
})();
