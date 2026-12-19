/* Home spatial mask: bounded viewport geometry; no per-frame backdrop calculations. */
(()=>{
 'use strict';
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 function unionArea(rects){
   const xs=[...new Set(rects.flatMap(r=>[r.left,r.right]))].sort((a,b)=>a-b);
   let area=0;
   for(let i=1;i<xs.length;i++){
     const a=xs[i-1],b=xs[i],ys=rects.filter(r=>r.left<b&&r.right>a).map(r=>[r.top,r.bottom]).sort((x,y)=>x[0]-y[0]);
     let covered=0,end=-Infinity;
     for(const [lo,hi] of ys){covered+=Math.max(0,hi-Math.max(lo,end));end=Math.max(end,hi);}
     area+=(b-a)*covered;
   }
   return area;
 }
 function spatial(rectangles,width,height,wasFull=false){
   if(!Number.isFinite(width)||!Number.isFinite(height)||width<=0||height<=0||!Array.isArray(rectangles))return {mode:'none',coverage:0,mask:'none'};
   const rects=rectangles.slice(0,16).filter(r=>r&&[r.left,r.right,r.top,r.bottom].every(Number.isFinite)&&r.right>r.left&&r.bottom>r.top&&r.right>0&&r.left<width&&r.bottom>0&&r.top<height)
     .map(r=>({left:clamp(r.left,0,width),right:clamp(r.right,0,width),top:clamp(r.top,0,height),bottom:clamp(r.bottom,0,height)}));
   if(!rects.length)return {mode:'none',coverage:0,mask:'none'};
   // Moderately expanded visible footprint, unioned so overlapping halos do not double count.
   const coverage=unionArea(rects.map(r=>({left:clamp(r.left-48,0,width),right:clamp(r.right+48,0,width),top:clamp(r.top-48,0,height),bottom:clamp(r.bottom+48,0,height)})))/(width*height);
   if(coverage>=(wasFull ? .34 : .42))return {mode:'full',coverage,mask:'none'};
   const px=n=>Math.round(n)+'px';
   const mask=rects.map(r=>{
     const rx=(r.right-r.left)/2+104,ry=(r.bottom-r.top)/2+104;
     return 'radial-gradient(ellipse '+px(rx)+' '+px(ry)+' at '+px((r.left+r.right)/2)+' '+px((r.top+r.bottom)/2)+', #000 0%, #000 48%, #0009 72%, transparent 100%)';
   }).join(', ');
   return {mode:'local',coverage,mask};
 }
 window.AuroraHomeMotion=Object.freeze({spatial,unionArea,exitMs:220});
})();
