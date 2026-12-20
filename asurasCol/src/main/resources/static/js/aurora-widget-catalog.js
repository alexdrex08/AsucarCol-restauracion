/* Aurora Widget Catalog v1 (6.2 P4). Data-only, reviewed built-in descriptors. */
(()=>{
 'use strict';
 const freeze=Object.freeze;
 const make=(typeId,title,unit,shapes,readCapability)=>{
   const allowedShapes=freeze(shapes.map(([w,h])=>freeze({w,h})));
   const ws=shapes.map(s=>s[0]),hs=shapes.map(s=>s[1]);
   return freeze({typeId,title,unit,schemaVersion:1,parameterSchema:freeze([]),
     dimensionConstraints:freeze({minW:Math.min(...ws),maxW:Math.max(...ws),minH:Math.min(...hs),maxH:Math.max(...hs),allowedShapes}),
     readCapability,actionCapabilities:freeze([])});
 };
 const descriptors=freeze([
   make('marcaciones-hoy','Marcaciones de hoy','units',[[1,1],[2,1]],'marcaciones.today.units'),
   make('marcaciones-presupuesto-semanal','Presupuesto semanal','COP',[[2,1],[2,2]],'marcaciones.week.budget'),
   make('marcaciones-cumplimiento-semanal','Cumplimiento semanal','percent',[[2,1],[2,2],[3,2]],'marcaciones.week.compliance'),
   make('restauraciones-pendientes','Restauraciones pendientes','units',[[1,1],[2,1]],'restauraciones.pending.count'),
   make('restauraciones-alertas','Alertas pendientes','units',[[1,1],[2,1]],'restauraciones.alerts.count'),
   make('restauraciones-creadas-semana','Restauraciones de la semana','units',[[2,1],[2,2]],'restauraciones.week.created'),
   make('restauraciones-finalizacion','Tasa de finalización','percent',[[2,1],[2,2],[3,2]],'restauraciones.completion.percent'),
   make('restauraciones-recientes','Restauraciones recientes','units',[[2,1],[2,2],[3,2]],'restauraciones.recent.rows'),
   make('restauraciones-entregadas-hoy','Entregas de hoy','units',[[1,1],[2,1]],'restauraciones.today.delivered'),
   make('restauraciones-entregadas-semana','Entregas de la semana','units',[[2,1],[2,2]],'restauraciones.week.delivered'),
   make('restauraciones-por-estado','Restauraciones por estado','units',[[2,1],[2,2],[3,2]],'restauraciones.state.chart'),
   make('restauraciones-por-tipo','Restauraciones por tipo','units',[[2,1],[2,2],[3,2]],'restauraciones.type.chart'),
   make('restauraciones-tendencia-7d','Actividad · 7 días','units',[[2,1],[2,2],[3,2]],'restauraciones.daily.chart'),
   make('marcaciones-ventas-semana','Ventas de la semana','COP',[[2,1],[2,2],[3,2]],'marcaciones.week.sales'),
   make('marcaciones-meta-pendiente','Faltante de meta','COP',[[2,1],[2,2]],'marcaciones.week.remaining'),
   make('marcaciones-comparativa-semanal','Comparativa semanal','COP',[[2,1],[2,2],[3,2]],'marcaciones.week.comparison')
 ]);
 const byId=new Map(descriptors.map(d=>[d.typeId,d]));
 const token=v=>typeof v==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(v);
 const exact=(o,keys)=>o!==null&&typeof o==='object'&&[Object.prototype,null].includes(Object.getPrototypeOf(o))&&
   Reflect.ownKeys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(o,k),'value'));
 const get=id=>typeof id==='string'?byId.get(id)??null:null;
 const validTypes=types=>Array.isArray(types)&&types.length>0&&types.length<=descriptors.length&&
   Array.from(types).every(t=>get(t)!==null)&&new Set(types).size===types.length;
 function validateInstance(value){
   if(!exact(value,['instanceId','typeId','parameters'])||!token(value.instanceId)||!get(value.typeId)||!exact(value.parameters,[]))return freeze({ok:false,error:freeze({code:'invalid-widget-instance'})});
   return freeze({ok:true,value:freeze({instanceId:value.instanceId,typeId:value.typeId,parameters:freeze({})})});
 }
 function layoutSections(){
   return freeze(descriptors.map(d=>freeze({id:d.typeId,summaryRenderer:d.typeId+'-summary',fullRenderer:d.typeId+'-full',
     ...d.dimensionConstraints,minInstances:0,maxInstances:null})));
 }
 window.AuroraWidgetCatalog=freeze({version:1,descriptors,get,validTypes,validateInstance,layoutSections});
})();
