/* P4.1: four logical viewport columns, ordered right to left. */
(()=>{
 'use strict';
 function quarters(placements,columns=8){
   if(!Array.isArray(placements))return 0;
   let count=0;
   for(const p of placements.slice(0,32)){
     if(!p||!Number.isInteger(p.x)||!Number.isInteger(p.w)||p.x<0||p.w<1||p.x+p.w>columns)continue;
     count=Math.max(count,Math.ceil((p.x+p.w)*4/columns));
   }
   return count;
 }
 function spatial(placements,columns=8){
   const count=quarters(placements,columns);
   return {quarters:count,mode:count===0?'none':count===4?'full':'local'};
 }
 window.AuroraHomeMotion=Object.freeze({spatial,quarters,exitMs:220,refreshMs:60000});
})();
