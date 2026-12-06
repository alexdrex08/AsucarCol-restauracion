/* Aurora Cristal Sense. Account preference supplied by the server, no browser storage. */
(() => {
 'use strict';
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const normalize=n=>n==null||String(n).trim()===''||!Number.isFinite(Number(n))?50:Math.round(clamp(Number(n),0,100));
 const root=document.documentElement;
 const rgb=h=>h.replace('#','').match(/../g).map(v=>parseInt(v,16));
 const lum=c=>c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
 const ratio=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
 const composite=(bg,alpha,back)=>bg.map((v,i)=>v*alpha+back[i]*(1-alpha));
 // Conservative bound against both black and white (and every channel between).
 function safeAlpha(bg,fg,wanted){
   const light=lum(fg)>.4,extreme=light?[255,255,255]:[0,0,0];
   // If foreground is light the brightest backdrop is worst; inverse for dark.
   for(let a=Math.ceil(wanted*100)/100;a<=1.001;a+=.01){
     const v=Math.min(1,a);if(ratio(composite(bg,v,extreme),fg)>=4.7)return Math.min(1,Math.round(v*100)/100);
   }
   return 1;
 }
 const palettes={
   light:{surface:'#f8fafc',text:'#26394a',muted:'#34495b',roles:{primary:['#376b89','#ffffff','#2d5872'],success:['#28664f','#ffffff','#215440'],danger:['#9c394b','#ffffff','#822c3d'],warning:['#f0d2a1','#473017','#e5bf85'],info:['#d1e6f1','#20445b','#bddbe9'],secondary:['#e4edf3','#26394a','#dce6ee']}},
   dark:{surface:'#1a2839',text:'#e1e9f0',muted:'#becddd',roles:{primary:['#a8cee7','#172f42','#c0dff0'],success:['#9ed4bb','#173e30','#b8e2cd'],danger:['#eeb0bd','#541f2b','#f4c4ce'],warning:['#ead0a0','#473017','#f5deb6'],info:['#a8d4e2','#183846','#c2e4ee'],secondary:['#34475c','#e7eff6','#3d5369']}}
 };
 const rgba=(h,a)=>'rgba('+rgb(h).join(',')+','+a+')';
 function material(n,dark){
   const value=normalize(n),t=value/100,p=palettes[dark?'dark':'light'];
   const interpolate=(a,b)=>'#'+rgb(a).map((v,i)=>Math.round(v+(rgb(b)[i]-v)*t).toString(16).padStart(2,'0')).join('');
   const text=interpolate(p.text,dark?'#f0f5fa':'#172b3c'),muted=interpolate(p.muted,dark?'#e0eaf4':'#253c4f');
   const surface=interpolate(p.surface,dark?'#121e2f':'#ffffff');
   const desired = dark
    ? 0.91 - 0.47 * t
    : 0.91 - 0.47 * t;
   const a=Math.max(safeAlpha(rgb(surface),rgb(text),desired),safeAlpha(rgb(surface),rgb(muted),desired));
   const chrome=Math.max(a,.98-.13*t);
   const roles={};for(const [k,[bg,fg,hover]] of Object.entries(p.roles)){
     roles[k]={bg:rgba(bg,safeAlpha(rgb(bg),rgb(fg),.99-.23*t)),hover:rgba(hover,safeAlpha(rgb(hover),rgb(fg),.99-.18*t)),fg};
   }
   return {value,alpha:a,blur:Math.round(28-22*t),chromeBlur:Math.round(32-22*t),buttonBlur:Math.round(14-10*t),refraction:Math.round(2+10*t),surface:rgba(surface,a),chrome:rgba(surface,chrome),solid:surface,text,muted,roles};
 }
 let level=normalize(window.AG_CRISTAL_SENSE);
 function apply(n,notify=true){
   level=normalize(n);const m=material(level,root.dataset.theme==='dark');
   const vars={'level':level,'percent':level+'%','surface':m.surface,'chrome':m.chrome,'solid':m.solid,'muted':m.muted,'text':m.text,'blur':m.blur+'px','chrome-blur':m.chromeBlur+'px','button-blur':m.buttonBlur+'px','refraction':m.refraction,'gloss':(.04+.12*level/100).toFixed(3)};
   for(const [k,v] of Object.entries(vars))root.style.setProperty('--ag-sense-'+k,v);
   for(const [k,v] of Object.entries(m.roles)){root.style.setProperty('--ag-sense-'+k,v.bg);root.style.setProperty('--ag-sense-'+k+'-hover',v.hover);}
   root.dataset.agSense=String(level);
   if(notify)document.dispatchEvent(new CustomEvent('aurora:sense-change',{detail:{level}}));
   return m;
 }
 window.AuroraCristalSense=Object.freeze({apply,material,safeAlpha,normalize,ratio,actual:()=>level});
 apply(level,false);
 new MutationObserver(()=>apply(level)).observe(root,{attributes:true,attributeFilter:['data-theme']});
 function ready(){
   const input=document.getElementById('ag-sense-level'),output=document.getElementById('ag-sense-value');
   if(!input||!output)return;
   const track=input.closest('[data-ag-sense-range]');
   const sync=()=>{const m=apply(input.value);output.value=m.value+'%';track.style.setProperty('--ag-range-position',m.value+'%');input.setAttribute('aria-valuetext',m.value+' por ciento');};
   input.addEventListener('input',sync);input.addEventListener('change',sync);
   document.querySelectorAll('[data-ag-sense-preset]').forEach(b=>b.addEventListener('click',()=>{input.value=b.dataset.agSensePreset;sync();input.focus();}));
   sync();
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ready);else ready();
})();
