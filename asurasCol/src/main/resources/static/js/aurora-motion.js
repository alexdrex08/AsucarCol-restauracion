/* Short, optional motion effects. No changes to layout or business state. */
(()=>{
 'use strict';
 function bubbleIn(el,reduced=false){
   if(reduced||!el?.animate)return null;
   try{return el.animate([
     {transform:'scale(.86)',opacity:0,offset:0},
     {transform:'scale(1.025)',opacity:1,offset:.66},
     {transform:'scale(.993)',opacity:1,offset:.84},
     {transform:'scale(1)',opacity:1,offset:1}
   ],{duration:300,easing:'cubic-bezier(.2,.7,.25,1)'});}catch(e){return null;}
 }
 function loginExit(el,reduced=false){
   if(reduced||!el?.animate)return null;
   try{return el.animate([{opacity:1,filter:'blur(0px)'},{opacity:0,filter:'blur(9px)'}],
     {duration:260,easing:'ease-in-out',fill:'forwards'});}catch(e){return null;}
 }
 window.AuroraMotion=Object.freeze({bubbleIn,loginExit});
})();
