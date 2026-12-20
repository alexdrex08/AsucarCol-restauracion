/* Home render and gallery contracts, based only on the reviewed widget DTOs. */
(()=>{
 'use strict';
 const C=window.AuroraWidgetCatalog,R=window.AuroraWidgetReader,M=window.AuroraLayoutModel;
 if(!C||!R||!M)return;
 const P=window.AuroraLayoutPreferences,GRID=P?.homeGrid;if(!GRID)return;
 const surface=P.descriptor('home-workspace').surface, PHOTO=P.photo.typeId;
 const shortcut=id=>P.shortcuts.find(d=>d.typeId===id)||null;
 const get=id=>id===P.CUSTOM?P.custom:id===PHOTO?P.photo:shortcut(id)||C.get(id);
 const categories=Object.freeze([{id:'restauraciones',title:'Restauraciones',types:Object.freeze([...P.shortcuts.filter(d=>d.typeId.startsWith("restauraciones-")).map(d=>d.typeId),'restauraciones-pendientes','restauraciones-alertas','restauraciones-recientes','restauraciones-entregadas-hoy','restauraciones-entregadas-semana'])},{id:'marcaciones',title:'Marcaciones',types:Object.freeze([...C.descriptors.filter(d=>d.typeId.startsWith('marcaciones-')&&d.typeId!=='marcaciones-cumplimiento-semanal'&&!R.commercial(d.typeId)).map(d=>d.typeId),'marcaciones-acceso'])},{id:'estadisticas',title:'Estadísticas',types:Object.freeze(['marcaciones-cumplimiento-semanal','restauraciones-creadas-semana','restauraciones-finalizacion','restauraciones-por-estado','restauraciones-por-tipo','restauraciones-tendencia-7d','marcaciones-ventas-semana','marcaciones-meta-pendiente','marcaciones-comparativa-semanal'])},{id:'personalizacion',title:'Personalización',types:Object.freeze([PHOTO,P.CUSTOM])},{id:'clientes',title:'Clientes',types:Object.freeze(['clientes-acceso'])}]);
 const descriptions=Object.freeze({[P.CUSTOM]:'Elige un apartado o registro para tenerlo a mano.','marcaciones-ventas-semana':'Ventas registradas desde el domingo hasta hoy.','marcaciones-meta-pendiente':'Importe restante para alcanzar el presupuesto semanal.','marcaciones-comparativa-semanal':'Ventas del mismo periodo transcurrido de esta semana y la anterior.','restauraciones-por-estado':'Distribución de restauraciones activas por estado.','restauraciones-por-tipo':'Distribución de restauraciones activas por tipo.','restauraciones-tendencia-7d':'Restauraciones activas registradas durante los últimos siete días.','marcaciones-acceso':'Abrir el registro de marcaciones.','clientes-acceso':'Abrir el listado de clientes.','restauraciones-entregadas-semana':'Entregas activas desde el domingo hasta hoy.','restauraciones-recientes':'Últimas cinco restauraciones activas, con SPV enmascarado y acceso al detalle.','restauraciones-entregadas-hoy':'Restauraciones activas entregadas hoy.','restauraciones-pendientes':'Restauraciones activas cuyo estado no es final.','restauraciones-alertas':'Alertas de restauraciones sin resolver.','restauraciones-creadas-semana':'Restauraciones activas registradas desde el domingo hasta hoy.','restauraciones-finalizacion':'Porcentaje de restauraciones activas en un estado final.','restauraciones-acceso':'Acceso directo al listado de restauraciones.','restauraciones-nueva-acceso':'Abrir el formulario de una nueva restauración.','marcaciones-hoy':'Cantidad de marcaciones registradas hoy.',
   'marcaciones-presupuesto-semanal':'Importe del presupuesto de la semana comercial.',
   'marcaciones-cumplimiento-semanal':'Porcentaje de cumplimiento de la semana comercial.',[PHOTO]:'Una foto privada para personalizar tu espacio.'});
 const empty=revision=>({schemaVersion:1,surfaceId:surface.id,baseRevision:revision,viewportClass:'desktop',placements:[]});
 const fitted=c=>M.validateCandidate(surface,GRID,c).ok;
 function instanceId(crypto){
   try{
     if(typeof crypto?.randomUUID==='function')return 'w-'+crypto.randomUUID();
     const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
     const s=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
     return 'w-'+s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);
   }catch{return null;}
 }
 const order=placements=>[...placements].sort((a,b)=>a.y-b.y||a.x-b.x);
 // Presentation only: keep canonical coordinates and shapes untouched on every device.
 function viewport(width,height,gap=8,touch=false){
   const compact=touch||width<900||height<460;
   // Phone: two readable columns in portrait, wider pages in landscape.
   // Tablet: independent, denser touch presentation. Never shrink the desktop board.
   const desired=width<345?2:width<540?3:width<720?4:width<900?5:width<1180?6:7;
   const columns=compact?Math.max(1,Math.min(desired,Math.floor((width+gap)/(104+gap)))):GRID.columns;
   const byWidth=Math.max(1,Math.floor((width-(columns-1)*gap)/columns));
   const rows=compact?Math.max(1,Math.min(8,Math.floor((height+gap)/(Math.min(byWidth,124)+gap)))):GRID.rows;
   const unit=Math.max(1,Math.floor(Math.min(byWidth,(height-(rows-1)*gap)/rows)));
   return {compact,columns,rows,unit,gap};
 }
 // Physical coordinates, not grid percentages (WebKit size containment can
 // resolve percentage widths against the intrinsic min-content size).
 function rect(p,g){
   const pitch=g.unit+g.gap;
   return {right:p.x*pitch,top:p.y*pitch,width:p.w*pitch-g.gap,height:p.h*pitch-g.gap};
 }
 function position(node,p,g){
   for(const [name,value] of Object.entries(rect(p,g)))node.style[name]=value+'px';
 }
 function project(placements,geometry){
   const {columns,rows,compact}=geometry;
   if(!compact)return [{placements:order(placements),columns,rows}];
   const pages=[];
   for(const p of order(placements)){
     const w=Math.min(p.w,columns),h=Math.min(p.h,rows);
     let placed=false;
     for(let k=0;k<=pages.length&&!placed;k++){
       if(!pages[k])pages[k]={placements:[],columns,rows};
       const page=pages[k],capacity=columns*rows,preferred=0;
       for(let i=0;i<capacity&&!placed;i++){
         const slot=(preferred+i)%capacity,x=slot%columns,y=Math.floor(slot/columns);
         if(x+w>columns||y+h>rows)continue;
         if(page.placements.some(v=>x<v.x+v.w&&x+w>v.x&&y<v.y+v.h&&y+h>v.y))continue;
         page.placements.push({...p,x,y,w,h});placed=true;
       }
     }
   }
   return pages.length?pages:[{placements:[],columns,rows}];
 }
 function findSlot(candidate,type,w,h,id){
   const d=get(type);if(!d||!d.dimensionConstraints.allowedShapes.some(s=>s.w===w&&s.h===h)||!fitted(candidate))return null;
   if(candidate.placements.some(p=>p.instanceId===id))return null;
   for(let y=0;y+h<=GRID.rows;y++)for(let x=0;x+w<=GRID.columns;x++){
     const p={instanceId:id,sectionType:type,x,y,w,h};
     if(M.validateCandidate(surface,GRID,{...candidate,placements:[...candidate.placements,p]}).ok)return p;
   }
   // If total free area is fragmented, let the existing engine reflow surrounding cards.
   const E=window.AuroraLayoutPlacement;
   if(E)for(let y=0;y+h<=GRID.rows;y++)for(let x=0;x+w<=GRID.columns;x++){
     const p={instanceId:id,sectionType:type,x,y,w,h};
     if(E.propose(surface,GRID,candidate,{kind:'add',placement:p}).ok)return p;
   }
   return null;
 }
 function info(p,data,{preview=false}={}){
   const d=get(p.sectionType);if(!d)return null;
   if(shortcut(p.sectionType)||p.sectionType===P.CUSTOM)return {title:d.title,value:'',state:preview?'preview':'shortcut',details:[],progress:null};
   if(p.sectionType===PHOTO)return {title:d.title,value:'',state:preview?'preview':'photo',details:[],progress:null};
   const output=R.present(p.sectionType,data);
   const ready=output.state==='ready'||output.state==='stale';
   const large=p.h>=2,wide=p.w>=2,largest=p.w>=3&&large;
   const details=[];
   if(R.commercial(p.sectionType)){
     const timeline=p.sectionType==='marcaciones-ventas-semana',comparison=p.sectionType==='marcaciones-comparativa-semanal';
     const days=ready?(Date.parse(data.through)-Date.parse(data.from))/86400000+1:0;
     const details=preview?['Vista previa sin datos']:!ready?[output.detail]:[data.registeredDays+' de '+days+' días registrados'];
     if(ready&&!preview){
       if(comparison){
         details[0]='Actual '+data.registeredDays+'/'+days+' · anterior '+data.series[1].registeredDays+'/'+days+' días';
         if(large&&data.registeredDays===days&&data.series[1].registeredDays===days&&data.series[1].count>0)details.push('Variación: '+new Intl.NumberFormat('es-CO',{maximumFractionDigits:1,signDisplay:'always'}).format((data.value/data.series[1].count-1)*100)+' %');
       }else if(!timeline&&data.value===0)details.push('Meta alcanzada');
       if(output.state==='stale')details.push('Datos pendientes de actualizar');
     }
     const points=preview||!ready?[]:timeline?Array.from({length:days},(_,i)=>{
       const label=new Date(Date.parse(data.from)+i*86400000).toISOString().slice(0,10);
       return {label,count:data.series.find(p=>p.label===label)?.count??null};
     }):comparison?data.series:[];
     return {title:d.title,value:preview?'—':output.valueText,state:preview?'preview':output.state,details,progress:null,
       ...(timeline||comparison?{chart:{kind:timeline?'timeline':'category',points,compact:!large||!wide,expanded:largest,preview,money:true}}:{})};
   }
   if(p.sectionType.startsWith('restauraciones-')){
     const percentage=p.sectionType==='restauraciones-finalizacion';
     if(R.chart(p.sectionType)){
       const timeline=p.sectionType==='restauraciones-tendencia-7d';
       const points=preview?[]:ready?data.series:[];
       const compact=!large||!wide;
       return {title:d.title,value:preview?'—':output.valueText,state:preview?'preview':output.state,
         details:preview?['Vista previa sin datos']:!ready?[output.detail]:output.state==='stale'?['Datos pendientes de actualizar']:!points.length||data.value===0?['Sin registros']:compact&&!timeline?[points[0].label+' · '+points[0].count]:largest&&timeline?['Promedio diario: '+new Intl.NumberFormat('es-CO',{maximumFractionDigits:1}).format(data.value/7)]:[],
         progress:null,chart:{kind:timeline?'timeline':'category',points,compact,expanded:largest,preview}};
     }
     if(p.sectionType==='restauraciones-recientes'){
       const rows=preview?[]:ready?data.rows.slice(0,largest?5:large?3:1):[];
       return {title:d.title,value:preview?'—':ready?'':output.valueText,state:preview?'preview':output.state,details:preview?['SPV · Estado']:ready?(rows.length?[]:['Sin restauraciones recientes']):[output.detail],progress:null,rows};
     }
     if(preview){if(wide)details.push(descriptions[p.sectionType]);}
     else if(!ready)details.push(output.detail);
     else{if(wide)details.push(descriptions[p.sectionType]);if(large)details.push(output.detail);}
     return {title:d.title,value:preview?'—':output.valueText,state:preview?'preview':output.state,details,progress:!preview&&ready&&percentage?Math.min(100,data.value):null};
   }
   if(preview){
     if(wide)details.push(p.sectionType==='marcaciones-hoy'?'Fecha de registro':'Periodo comercial');
     if(large)details.push(p.sectionType==='marcaciones-cumplimiento-semanal'?'Días registrados':'Presupuesto de domingo a sábado');
     if(largest)details.push('Cobertura de registros');
   }else if(!ready){details.push(output.detail);}
   else{
     if(wide)details.push(p.sectionType==='marcaciones-hoy'?data.from:data.from+' – '+data.through);
     if(large)details.push(p.sectionType==='marcaciones-cumplimiento-semanal'?data.registeredDays+' día(s) registrado(s)':'Presupuesto de domingo a sábado');
     if(largest)details.push(data.registeredDays+' de 7 días con registro');
     if(output.state==='stale')details.push('Datos pendientes de actualizar');
   }
   return {title:d.title,value:preview?'—':output.valueText,state:preview?'preview':output.state,
     details,progress:!preview&&ready&&large&&p.sectionType==='marcaciones-cumplimiento-semanal'?Math.min(100,data.value):null};
 }
 function galleryCategories(favorites=[]){return [...categories,{id:'favoritos',title:'Favoritos',types:P.validFavorites(favorites)?[...favorites]:[]}].filter(c=>c.types.length);}
 window.AuroraHomeWidgets=Object.freeze({galleryCategories,grid:GRID,surface,categories,descriptions,empty,fitted,order,viewport,rect,position,project,findSlot,instanceId,info,get,shortcut,PHOTO});
})();
