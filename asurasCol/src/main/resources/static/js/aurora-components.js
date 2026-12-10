(() => {
 'use strict';
 // Native details remain usable without script; do not clone/move any form.
 const reduce=()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const animations=new WeakMap(),bound=new WeakSet();
 function mount(root=document){window.AuroraTables?.mount(root);const nodes=s=>[...(root.matches?.(s)?[root]:[]),...root.querySelectorAll(s)];
 for(const details of nodes('details.glass-disclosure, details.analytics-detail, details.ag-analytics-note')){
   if(bound.has(details))continue;bound.add(details);
   const summary=details.querySelector(':scope > summary');
   const body=details.querySelector(':scope > .glass-disclosure-body, :scope > .ag-motion-body');
   if(!summary||!body||typeof body.animate!=='function')continue;
   const stop=()=>{const old=animations.get(details);if(old){old.cancel();animations.delete(details);}};
   summary.addEventListener('click',e=>{
     if(e.target.closest('a,button,input,select,textarea'))return;
     stop();
     if(!details.open||reduce())return;
     // Defer native close only for a short exit animation.
     e.preventDefault();
     const a=body.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-4px)'}],{duration:140,easing:'ease-in',fill:'none'});
     animations.set(details,a);
     a.onfinish=()=>{if(animations.get(details)!==a)return;animations.delete(details);if(body.contains(document.activeElement))summary.focus();details.open=false;};
   });
   details.addEventListener('toggle',()=>{
     stop();
     if(details.open&&!reduce()){
       const a=body.animate([{opacity:0,transform:'translateY(-5px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'cubic-bezier(.2,.75,.25,1)'});
       animations.set(details,a);a.onfinish=()=>{if(animations.get(details)===a)animations.delete(details);};
     }
   });
 }
 for(const button of nodes('[data-ag-step]')){
   if(bound.has(button))continue;bound.add(button);
   const input=button.closest('.ag-stepper')?.querySelector('input')||document.getElementById(button.dataset.agTarget);
   if(!(input instanceof HTMLInputElement)||input.type!=='number')continue;
   button.closest('.ag-stepper')?.classList.add('ag-ready');
   button.addEventListener('click',()=>{
     if(input.disabled||input.readOnly)return;
     const min=input.min===''?0:Number(input.min),max=input.max===''?Number.MAX_SAFE_INTEGER:Number(input.max);
     const value=input.value===''?0:input.valueAsNumber;
     if(!Number.isFinite(value))return;
     input.value=String(Math.min(max,Math.max(min,Math.trunc(value)+Number(button.dataset.agStep))));
     input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));
   });
 }
 // Ring clamps its graphic, but actual text retains values above 100%.
 for(const ring of nodes('[data-ag-progress]')){
   const number=ring.dataset.agProgress;
   const fill=ring.querySelector('.ag-ring-fill');
   if(!fill||number==null||number.trim()==='')continue;
   const raw=Number(number);
   if(Number.isFinite(raw)){fill.setAttribute('stroke-dasharray',Math.max(0,Math.min(100,raw))+' 100');ring.classList.add('ag-rendered');}
 }

 // Trend line is a progressive enhancement of the original exact-value table.
 const ns='http://www.w3.org/2000/svg';
 const svgEl=(tag,attrs={},value)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(value!=null)el.textContent=String(value);return el;};
 const num=v=>v==null||v.trim()===''?null:Number.isFinite(Number(v))?Number(v):null;
 const fmt=new Intl.NumberFormat('es-CO',{maximumFractionDigits:0});
 for(const chart of nodes('[data-ag-daily-chart]')){
   if(bound.has(chart))continue;bound.add(chart);
   const area=chart.closest('.ag-daily-view'),svg=chart.querySelector('svg');
   const rows=[...area.querySelectorAll('tr[data-ag-date]')].map(row=>({date:row.dataset.agDate,meta:num(row.dataset.agMeta),sale:num(row.dataset.agSale)}));
   const values=rows.flatMap(r=>[r.meta,r.sale]).filter(v=>v!==null);
   if(!svg||!rows.length||!values.length)continue;
   const max=Math.max(1,...values), left=85,right=700,top=15,bottom=210;
   const x=i=>rows.length===1?(left+right)/2:left+(right-left)*i/(rows.length-1);
   const y=v=>bottom-(bottom-top)*Math.max(0,v)/max;
   const fragment=document.createDocumentFragment();
   for(let i=0;i<=4;i++){
     const v=max*i/4, yy=y(v);
     fragment.append(svgEl('line',{x1:left,y1:yy,x2:right,y2:yy,class:'ag-chart-grid'}));
     fragment.append(svgEl('text',{x:left-8,y:yy+3,'text-anchor':'end'},'$ '+fmt.format(v)));
   }
   const every=Math.max(1,Math.ceil(rows.length/7));
   rows.forEach((r,i)=>{
     if(i%every===0||i===rows.length-1&&i%every>=every/2){
       const date=r.date.split('-');
       fragment.append(svgEl('text',{x:x(i),y:bottom+19,'text-anchor':'middle'},date.length===3?date[2]+'/'+date[1]:r.date));
     }
   });
   for(const key of ['meta','sale']){
     let path='',active=false;
     rows.forEach((r,i)=>{
       const v=r[key];
       if(v==null){active=false;return;}
       path+=(active?'L':'M')+x(i)+' '+y(v)+' ';
       active=true;
     });
     fragment.append(svgEl('path',{d:path,class:'ag-chart-'+key}));
     rows.forEach((r,i)=>{
       if(r[key]!==null)fragment.append(svgEl('circle',{cx:x(i),cy:y(r[key]),r:key==='sale'?2.7:1.8,class:'ag-chart-dot-'+key}));
     });
   }
   svg.append(fragment);chart.hidden=false;
   const details=area.querySelector('[data-ag-chart-details]');if(details)details.open=false;
 }
 }
 window.AuroraComponents=Object.freeze({mount});mount();
})();
