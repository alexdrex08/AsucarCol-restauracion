/* Aurora Layout Editor v1 (6.2 P3). Reusable edit session and opt-in DOM adapter.
 * No automatic mounting, business renderers, network or preference storage.
 */
(()=>{
 'use strict';
 const M=window.AuroraLayoutModel,E=window.AuroraLayoutPlacement;
 if(M?.version!==1||E?.version!==1)return;
 const ok=value=>Object.freeze({ok:true,value});
 const fail=code=>Object.freeze({ok:false,error:Object.freeze({code})});
 const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const at=(c,id)=>c.placements.find(p=>p.instanceId===id);
 const integer=Number.isSafeInteger;

 function createSession(surface,grid,initial){
   const schema=M.defineSurface(surface);if(!schema.ok)return schema;
   const limits=M.validateGrid(schema.value,grid);if(!limits.ok)return limits;
   const s=schema.value,g=limits.value,valid=M.validateCandidate(s,g,initial);if(!valid.ok)return valid;
   let base=valid.value,working=base,editing=false,gesture=null,closed=false;
   const state=()=>Object.freeze({phase:closed?'closed':editing?'editing':'idle',base,
     candidate:gesture?gesture.tx.state().lastValid:working,
     dirty:editing&&!equal(base,gesture?gesture.tx.state().lastValid:working),
     gesture:gesture?Object.freeze({kind:gesture.kind,instanceId:gesture.original.instanceId,original:gesture.original}):null});
   function open(){if(closed||editing)return fail('editor-not-idle');editing=true;working=base;return ok(state());}
   function start(kind,id){
     if(closed||!editing||gesture)return fail('editor-not-ready');
     if(kind!=='move'&&kind!=='resize')return fail('invalid-gesture');
     const original=at(working,id);if(!original)return fail('unknown-instance');
     const r=E.beginTransaction(s,g,working);if(!r.ok)return r;
     gesture={kind,original,tx:r.value};return ok(state());
   }
   function preview(dx,dy){
     if(!gesture||closed)return fail('no-gesture');
     if(!integer(dx)||!integer(dy))return fail('invalid-delta');
     const {kind,original:p,tx}=gesture;
     return tx.preview(kind==='move'?{kind,instanceId:p.instanceId,x:p.x+dx,y:p.y+dy}:
       {kind,instanceId:p.instanceId,w:p.w+dx,h:p.h+dy});
   }
   function end(commit){
     if(!gesture||closed)return fail('no-gesture');
     const r=commit?gesture.tx.drop():gesture.tx.cancel();
     if(!r.ok)return r;working=r.value;gesture=null;return ok(state());
   }
   // Discrete accessible controls and future catalogue operations share P2.
   function perform(operation){
     if(closed||!editing||gesture)return fail('editor-not-ready');
     const r=E.propose(s,g,working,operation);if(r.ok)working=r.value.candidate;return r;
   }
   function step(kind,id,dx,dy){
     const r=start(kind,id);if(!r.ok)return r;
     const p=preview(dx,dy);end(p.ok);return p;
   }
   function apply(){
     if(closed||!editing||gesture)return fail('editor-not-ready');
     base=working;editing=false;return ok(base);
   }
   function cancel(){
     if(closed||!editing)return fail('editor-not-ready');
     if(gesture)end(false);
     working=base;editing=false;return ok(base);
   }
   function dispose(){
     if(closed)return fail('editor-closed');
     if(editing)cancel();
     closed=true;return ok(state());
   }
   return ok(Object.freeze({state,open,start,preview,drop:()=>end(true),cancelGesture:()=>end(false),perform,step,apply,cancel,dispose}));
 }

 // Mount only into an explicitly supplied, empty host. The operational content
 // remains in its original sibling subtree, with existing form values/listeners.
 // The integrator supplies viewport geometry and an optional trusted text summary.
 function mount({host,content=null,surface,grid,candidate,summary,cellHeight=72,gap=8,onApply,onEditChange,allowRemove=false,quickRemove=false,animateReflow=false,direct=false,renderPreview,onRender,toolbarHost=null,compact=false,reverseColumns=false,squareCells=false,projection,positionCard,geometry}={}){
   if(!host||host.nodeType!==1||host.childNodes.length||!host.ownerDocument||
       (content&&(content.nodeType!==1||content.ownerDocument!==host.ownerDocument||
       content.parentNode!==host.parentNode||content===host))||
       (toolbarHost&&(toolbarHost.nodeType!==1||toolbarHost.ownerDocument!==host.ownerDocument))||
       (summary!==undefined&&typeof summary!=='function')||
       (onApply!==undefined&&typeof onApply!=='function')||
       (onEditChange!==undefined&&typeof onEditChange!=='function')||
       !Number.isFinite(cellHeight)||cellHeight<24||!Number.isFinite(gap)||gap<0)return fail('invalid-editor-host');
   const result=createSession(surface,grid,candidate);if(!result.ok)return result;
   const S=result.value,validatedGrid=M.validateGrid(surface,grid).value;
   const doc=host.ownerDocument;
   const make=(tag,cls,text)=>{const el=doc.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el;};
   const button=(text,cls,fn)=>{const b=make('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;};
   const root=make('section','aurora-layout-editor');root.setAttribute('aria-label','Organización de secciones');
   const toolbar=make('div','ale-toolbar'),tools=make('div','ale-tools'),board=make('div','ale-board'),status=make('p','ale-status');
   status.setAttribute('role','status');status.setAttribute('aria-live','polite');
   board.setAttribute('aria-label','Distribución de secciones');board.style.setProperty('--ale-columns',String(validatedGrid.columns));
   board.style.setProperty('--ale-row',cellHeight+'px');board.style.setProperty('--ale-gap',gap+'px');
   const hint=make('p','ale-hint',direct?'Arrastra un widget para moverlo o usa su esquina para cambiar el tamaño. También puedes usar los controles de teclado.':'Selecciona una tarjeta. Arrastra para mover o usa las flechas; el control de tamaño permite ampliar o reducir. También puedes usar los botones de dirección.');
   const pencil=button(compact?'Editar':'Editar organización','ale-edit',enter);
   const apply=button(compact?'Guardar':'Aplicar cambios','ale-apply',()=>finish(true)),cancel=button(compact?'Cancelar':'Cancelar edición','ale-cancel',()=>finish(false));
   const operation=make('select','ale-operation');operation.setAttribute('aria-label','Tipo de ajuste');
   for(const [value,label] of [['move','Mover'],['resize','Redimensionar']]){const op=make('option','',label);op.value=value;operation.append(op);}
   const selection=make('select','ale-selection');selection.setAttribute('aria-label','Sección seleccionada');
   selection.addEventListener('change',()=>{selected=selection.value;render();});
   const directions=[['←',reverseColumns?'Izquierda / ampliar ancho':'Izquierda / reducir ancho',reverseColumns?1:-1,0],['→',reverseColumns?'Derecha / reducir ancho':'Derecha / ampliar ancho',reverseColumns?-1:1,0],['↑','Arriba / reducir alto',0,-1],['↓','Abajo / ampliar alto',0,1]];
   const arrows=directions.map(([label,name,x,y])=>{const b=button(label,'ale-direction',()=>step(operation.value,selected,x,y));b.setAttribute('aria-label',name);return b;});
   tools.append(selection,operation,...arrows);
   const remove=allowRemove&&!quickRemove?button(compact?'Quitar':'Quitar widget','ale-remove',()=>{if(selected)perform({kind:'remove',instanceId:selected});}):null;
   let settings=null,settingsToggle=null;
   if(compact){
     toolbar.className+=' ale-compact';
     settings=make('details','ale-settings');const summaryButton=make('summary','ale-settings-toggle','⋯');settingsToggle=summaryButton;summaryButton.setAttribute('aria-label','Ajustes de posición y tamaño');
     settings.append(summaryButton,tools);if(remove)toolbar.append(remove);toolbar.append(settings,cancel,pencil,apply);
     if(toolbarHost)toolbarHost.append(toolbar);else root.append(toolbar);
     root.append(hint,board,status);
   }else{if(remove)tools.append(remove);toolbar.append(pencil,apply,cancel);root.append(toolbar,hint,tools,board,status);}
   let selected=null,pointer=null,originalFlags=null,destroyed=false,suspended=false;
   const cards=new Map(),labels=new Map(),exits=new Map();
   const descriptor=M.defineSurface(surface).value;
   function announce(text){status.textContent=text;}
   function labelFor(p){
     if(labels.has(p.instanceId))return labels.get(p.instanceId);
     let value;try{value=summary?.(p,descriptor.sections.find(t=>t.id===p.sectionType));}catch{}
     const title=typeof value?.title==='string'&&value.title.trim()?value.title:p.sectionType;
     const detail=typeof value?.detail==='string'?value.detail:'';
     const data={title,detail};labels.set(p.instanceId,data);return data;
   }
   const labelError=code=>({'out-of-bounds':'La sección no cabe en ese lugar.','shape-not-allowed':'Ese formato no está permitido.','shape-outside-limits':'Se alcanzó el límite de tamaño.','invalid-placement':'Posición o tamaño inválido.','no-space':'No hay espacio suficiente.','no-placement-found':'No se encontró una distribución válida.','search-budget-exhausted':'No se encontró una distribución dentro del límite de búsqueda.','missing-required-section':'La sección es obligatoria.','section-cardinality':'Se alcanzó el límite de secciones.'})[code]||'No se puede realizar ese ajuste.';
   function report(r){
     if(!r.ok)announce(labelError(r.error.code)+' Se mantiene la última distribución válida.');
     else announce(r.value.strategy==='direct'?'Distribución válida.':r.value.strategy==='local-reflow'?'Distribución válida: se recolocaron las secciones vecinas.':'Distribución válida: redistribución global.');
   }
   function prevent(e){e.preventDefault();e.stopPropagation();}
   const keys={ArrowLeft:[reverseColumns?1:-1,0],ArrowRight:[reverseColumns?-1:1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
   function finishExit(el){
     const exit=exits.get(el);if(!exit)return;
     exits.delete(el);clearTimeout(exit.timer);exit.animation?.cancel?.();el.remove();
   }
   function clearExits(){for(const el of exits.keys())finishExit(el);}
   function removeCard(card,motion){
     if(!quickRemove||!motion||card.el.hidden||typeof card.el.animate!=='function'){card.el.remove();return;}
     const el=card.el;card.animation?.cancel?.();el.inert=true;el.setAttribute('aria-hidden','true');el.dataset.exiting='true';
     // The candidate already removed this instance. Keep only its visual for one short exit.
     try{
       const animation=el.animate([{opacity:1,transform:'scale(1)'},{opacity:1,transform:'scale(1.045)',offset:.28},{opacity:0,transform:'scale(.64)'}],
         {duration:180,easing:'cubic-bezier(.25,.7,.35,1)',fill:'forwards'});
       const timer=setTimeout(()=>finishExit(el),240);exits.set(el,{animation,timer});
       animation.finished?.then(()=>finishExit(el),()=>finishExit(el));
     }catch{el.remove();}
   }
   function makeCard(p){
     const el=make('article','ale-card'),move=button('','ale-move',()=>{selected=p.instanceId;render();});
     const title=make('strong','ale-title'),detail=make('span','ale-detail'),geometry=make('span','ale-geometry');
     move.append(title,detail,geometry);
     const visual=direct?make('span','ale-visual'):null;if(visual)move.append(visual);
     const resize=button('↘','ale-resize',()=>{selected=p.instanceId;operation.value='resize';if(board.dataset.projected==='true'&&settings)settings.open=true;render();});
     for(const [handle,kind] of [[move,'move'],[resize,'resize']]){
       handle.addEventListener('pointerdown',e=>pointerStart(e,kind,p.instanceId));
       handle.addEventListener('keydown',e=>{if(!Object.hasOwn(keys,e.key)||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing)return;prevent(e);step(kind,p.instanceId,...keys[e.key]);});
     }
     const quick=allowRemove&&quickRemove?button('×','ale-quick-remove',()=>{
       if(pointer||destroyed||S.state().phase!=='editing'||!at(S.state().candidate,p.instanceId))return;
       if(doc.activeElement===quick)apply.focus();
       const result=perform({kind:'remove',instanceId:p.instanceId});
       if(result.ok)announce('Widget quitado del borrador. Guarda o cancela los cambios.');
     }):null;
     el.append(move,resize);if(quick)el.append(quick);board.append(el);
     return {el,move,resize,quick,title,detail,geometry,visual,visualKey:null};
   }
   function render(){
     const motion=animateReflow&&typeof window.matchMedia==='function'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
     const previous=new Map();
     if(motion)for(const [id,card] of cards){previous.set(id,{rect:card.el.getBoundingClientRect(),key:card.positionKey});}
     const state=S.state(),editing=state.phase==='editing',c=state.candidate;
     const view=editing?(pointer?.projectedView||projection?.(c,selected)):null;
     const displayed=view?new Map(view.placements.map(p=>[p.instanceId,p])):null;
     board.dataset.projected=String(!!view?.compact);
     pencil.hidden=editing;apply.hidden=cancel.hidden=tools.hidden=board.hidden=!editing;hint.hidden=compact||!editing;if(settings){settings.hidden=!editing;if(!editing)settings.open=false;}if(remove&&compact)remove.hidden=!editing||!at(c,selected);
     apply.disabled=!!state.gesture;cancel.disabled=false;
     if(!editing){clearExits();for(const card of cards.values())card.el.remove();cards.clear();labels.clear();selection.replaceChildren();onRender?.();return;}
     if(!at(c,selected))selected=compact?null:(c.placements[0]?.instanceId??null);
     const ids=new Set(c.placements.map(p=>p.instanceId));
     for(const [id,card] of cards)if(!ids.has(id)){removeCard(card,motion);cards.delete(id);labels.delete(id);}
     // Keep existing DOM and focus during reflow. Rebuild option list only on membership change.
     if(selection.options.length!==ids.size+(compact?1:0)||Array.from(selection.options).some(o=>o.value!==''&&!ids.has(o.value))){
       const opts=c.placements.map(p=>{const op=make('option','',labelFor(p).title);op.value=p.instanceId;return op;});
       if(compact){const prompt=make('option','','Seleccionar widget o sección');prompt.value='';opts.unshift(prompt);}selection.replaceChildren(...opts);
     }
     selection.value=selected??'';selection.disabled=!ids.size||!!state.gesture;operation.disabled=!selected||!!state.gesture;
     for(const b of arrows)b.disabled=!selected||!!state.gesture;
     if(remove){remove.disabled=!selected||!!state.gesture;if(compact)remove.hidden=!selected;}
     for(const p of c.placements){
       let card=cards.get(p.instanceId);if(!card){card=makeCard(p);cards.set(p.instanceId,card);}
       const shown=displayed?.get(p.instanceId)||p;card.positionKey=JSON.stringify([shown.x,shown.y,shown.w,shown.h,geometry?.()]);
       if(previous.get(p.instanceId)?.key!==card.positionKey)card.animation?.cancel();
       card.el.hidden=!!displayed&&!displayed.has(p.instanceId);
       const label=labelFor(p);card.title.textContent=label.title;card.detail.textContent=label.detail;card.detail.hidden=!label.detail;
       card.geometry.textContent=p.w+' × '+p.h;
       if(card.visual&&renderPreview){const view=renderPreview(shown);if(view?.key!==card.visualKey){card.visual.replaceChildren(...(view?.node?[view.node]:[]));card.visualKey=view?.key;}}
       const pos=label.title+', columna '+(p.x+1)+', fila '+(p.y+1)+', tamaño '+p.w+' por '+p.h;
       card.move.setAttribute('aria-label','Mover '+pos);card.move.setAttribute('aria-pressed',String(p.instanceId===selected));
       card.resize.setAttribute('aria-label','Cambiar tamaño de '+pos);
       if(card.quick){card.quick.setAttribute('aria-label','Quitar '+label.title);card.quick.disabled=!!state.gesture;}
       card.el.dataset.selected=String(p.instanceId===selected);card.el.style.gridColumn=(reverseColumns?(view?.columns||validatedGrid.columns)-shown.x-shown.w+1:shown.x+1)+' / span '+shown.w;
       card.el.style.gridRow=(shown.y+1)+' / span '+shown.h;if(direct){card.el.style.setProperty('--hws-w',String(shown.w));card.el.style.setProperty('--hws-h',String(shown.h));}if(positionCard)positionCard(card.el,shown);
     }
     board.style.gridTemplateRows=validatedGrid.rows===null?'':validatedGrid.rows===0?'none':'repeat('+validatedGrid.rows+', var(--ale-row))';
     board.dataset.empty=String(!c.placements.length);
     if(motion)for(const [id,card] of cards){
       const before=previous.get(id),old=before?.rect,next=card.el.getBoundingClientRect();
       if(before?.key===card.positionKey)continue;
       if(!old||!old.width||!old.height||!next.width||!next.height||!card.el.animate||(direct&&pointer?.instanceId===id))continue;
       if(old.left!==next.left||old.top!==next.top||old.width!==next.width||old.height!==next.height)
         card.animation=card.el.animate([{transformOrigin:'top left',transform:'translate('+(old.left-next.left)+'px,'+(old.top-next.top)+'px) scale('+old.width/next.width+','+old.height/next.height+')'},{transformOrigin:'top left',transform:'none'}],{duration:170,easing:'cubic-bezier(.2,.8,.25,1)'});
     }
     if(direct&&pointer)drawPointer();onRender?.();
   }
   function restoreContent(){if(content&&originalFlags){content.hidden=originalFlags.hidden;content.inert=originalFlags.inert;originalFlags=null;}}
   function enter(){
     if(destroyed||!S.open().ok)return;
     if(content){originalFlags={hidden:content.hidden,inert:content.inert};content.inert=true;content.hidden=true;}
     selected=null;operation.value='move';render();announce('Modo edición. Los cambios no se guardan todavía.');
     (compact?apply:selection.disabled?cancel:selection).focus();onEditChange?.(true);
   }
   function perform(op){
     if(destroyed||pointer||suspended)return fail('editor-not-ready');
     const r=S.perform(op);if(r.ok&&op.kind==='add')selected=op.placement.instanceId;
     report(r);render();return r;
   }
   function step(kind,id,dx,dy){if(!id||pointer||destroyed||suspended)return;selected=id;report(S.step(kind,id,dx,dy));render();}
   function pointerStart(e,kind,id){
     if(destroyed||pointer||suspended||e.isPrimary===false||e.button!==0||S.state().phase!=='editing')return;
     const box=board.getBoundingClientRect(),computed=direct?window.getComputedStyle?.(board):null;
     const dimensions=geometry?.();const actualGap=dimensions?.gap??parseFloat(computed?.columnGap),spacing=Number.isFinite(actualGap)&&actualGap>=0?actualGap:gap;
     const measuredColumn=dimensions?.unit??(direct?parseFloat(computed?.gridTemplateColumns):NaN);
     const pitch=squareCells&&Number.isFinite(measuredColumn)&&measuredColumn>0?measuredColumn+spacing:(box.width+spacing)/validatedGrid.columns,actualRow=dimensions?.unit??(direct?parseFloat(computed?.gridTemplateRows||computed?.gridAutoRows):cellHeight);
     const rowHeight=Number.isFinite(actualRow)&&actualRow>0?actualRow:cellHeight;
     if(!Number.isFinite(pitch)||pitch<=spacing)return;
     const originalCandidate=S.state().candidate;
     const projectedView=board.dataset.projected==='true'?projection?.(originalCandidate,id):null;
     const shown=projectedView?.placements.find(p=>p.instanceId===id);
     if(projectedView&&!shown)return;
     const start=S.start(kind,id);if(!start.ok)return;
     selected=id;pointer={id:e.pointerId,instanceId:id,kind,original:S.state().gesture.original,x:e.clientX-box.left,y:e.clientY-box.top,pitch,rowHeight,spacing,dx:0,dy:0,rawX:0,rawY:0,projectedView,shown,originalCandidate,moved:false};
     try{board.setPointerCapture(e.pointerId);}catch{pointer=null;S.cancelGesture();return;}
     prevent(e);render();
   }
   function drawPointer(){
     if(!direct||!pointer)return;
     const p=pointer,card=cards.get(p.instanceId),current=at(S.state().candidate,p.instanceId);if(!card||!current)return;
     const gap=p.spacing,row=p.rowHeight+gap,orig=p.original;
     const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
     card.el.dataset.lifted='true';
     if(p.projectedView){
       const v=p.projectedView,q=p.shown;
       if(p.kind==='move'){
         const dx=clamp(reverseColumns?-p.rawX:p.rawX,-q.x*p.pitch,(v.columns-q.x-q.w)*p.pitch);
         const dy=clamp(p.rawY,-q.y*row,(v.rows-q.y-q.h)*row);
         card.el.style.transform='translate('+(reverseColumns?-dx:dx)+'px,'+dy+'px)';
       }else{
         const width=clamp(q.w*p.pitch-gap+(reverseColumns?-p.rawX:p.rawX),p.pitch-gap,(v.columns-q.x)*p.pitch-gap);
         const height=clamp(q.h*row-gap+p.rawY,row-gap,(v.rows-q.y)*row-gap);
         card.el.style.width=width+'px';card.el.style.height=height+'px';
       }
       return;
     }
     if(p.kind==='move'){
       const logical=reverseColumns?-p.rawX:p.rawX;const snapped=clamp(logical,-orig.x*p.pitch,(validatedGrid.columns-orig.x-orig.w)*p.pitch)-(current.x-orig.x)*p.pitch;const x=reverseColumns?-snapped:snapped;
       const y=clamp(p.rawY,-orig.y*row,(validatedGrid.rows-orig.y-orig.h)*row)-(current.y-orig.y)*row;
       card.el.style.transform='translate('+x+'px,'+y+'px)';
     }else{
       const unit=Math.min(p.pitch-gap,p.rowHeight),horizontal=squareCells?unit+gap:p.pitch,vertical=squareCells?unit+gap:row;
       const width=clamp(orig.w*horizontal-gap+(reverseColumns?-p.rawX:p.rawX)*(horizontal/p.pitch),horizontal-gap,(validatedGrid.columns-orig.x)*horizontal-gap);
       const height=clamp(orig.h*vertical-gap+p.rawY*(vertical/row),vertical-gap,(validatedGrid.rows-orig.y)*vertical-gap);
       card.el.style.width=width+'px';card.el.style.height=height+'px';if(reverseColumns&&!squareCells)card.el.style.transform='translateX('+(current.w*p.pitch-gap-width)+'px)';
     }
   }
   function pointerMove(e){
     if(!pointer||e.pointerId!==pointer.id)return;
     prevent(e);const box=board.getBoundingClientRect();pointer.rawX=e.clientX-box.left-pointer.x;pointer.rawY=e.clientY-box.top-pointer.y;
     let dx=Math.round((reverseColumns?-pointer.rawX:pointer.rawX)/pointer.pitch),dy=Math.round(pointer.rawY/(pointer.rowHeight+pointer.spacing));
     if(pointer.projectedView){
       if(Math.hypot(pointer.rawX,pointer.rawY)<8&&!pointer.moved)return;
       pointer.moved=true;
       const q=pointer.shown,v=pointer.projectedView,o=pointer.original;
       if(pointer.kind==='move'&&(dx||dy)){
         const x=Math.max(0,Math.min(v.columns-q.w,q.x+dx)),y=Math.max(0,Math.min(v.rows-q.h,q.y+dy));
         const target=v.placements.find(p=>p.instanceId!==pointer.instanceId&&x>=p.x&&x<p.x+p.w&&y>=p.y&&y<p.y+p.h);
         const logical=target&&at(pointer.originalCandidate,target.instanceId);
         dx=Math.max(0,Math.min(validatedGrid.columns-o.w,logical?logical.x:o.x+x-q.x))-o.x;
         dy=Math.max(0,Math.min(validatedGrid.rows-o.h,logical?logical.y:o.y+y-q.y))-o.y;
       }
     }
     if(dx===pointer.dx&&dy===pointer.dy){drawPointer();return;}pointer.dx=dx;pointer.dy=dy;
     report(S.preview(dx,dy));render();
   }
   function releasePointer(id){
     if(direct&&pointer){const card=cards.get(pointer.instanceId);if(card){card.el.dataset.lifted='false';card.el.style.transform='';card.el.style.width='';card.el.style.height='';}}
     pointer=null;try{if(board.hasPointerCapture(id))board.releasePointerCapture(id);}catch{}
   }
   function pointerEnd(e,commit){
     if(!pointer||e.pointerId!==pointer.id)return;prevent(e);
     if(commit)pointerMove(e);
     const tappedResize=pointer.projectedView&&!pointer.moved&&pointer.kind==='resize';const follow=!!pointer.projectedView;
     const id=pointer.id,card=cards.get(pointer.instanceId),before=direct&&card?card.el.getBoundingClientRect():null,hadChange=S.state().dirty;const r=commit?S.drop():S.cancelGesture();releasePointer(id);
     if(commit&&tappedResize&&settings){operation.value='resize';settings.open=true;}
     if(commit&&follow)projection?.(S.state().candidate,selected,true);
     render();if(before&&card?.el.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){const after=card.el.getBoundingClientRect();if(after.width&&after.height){card.animation?.cancel();card.animation=card.el.animate([{transformOrigin:'top left',transform:'translate('+(before.left-after.left)+'px,'+(before.top-after.top)+'px) scale('+before.width/after.width+','+before.height/after.height+')'},{transformOrigin:'top left',transform:'none'}],{duration:190,easing:'cubic-bezier(.2,.82,.25,1)'});}}if(r.ok)announce(commit?(hadChange?'Se mantiene la distribución válida.':'Sin cambios de distribución.'):'Movimiento cancelado.');
   }
   board.addEventListener('pointermove',pointerMove);
   board.addEventListener('pointerup',e=>pointerEnd(e,true));
   board.addEventListener('pointercancel',e=>pointerEnd(e,false));
   board.addEventListener('lostpointercapture',e=>pointerEnd(e,false));
   function finish(commit){
     if(destroyed||S.state().phase!=='editing'||(commit&&suspended))return;
     if(pointer){if(commit)return;const id=pointer.id;S.cancelGesture();releasePointer(id);}
     const r=commit?S.apply():S.cancel();if(!r.ok)return;
     restoreContent();const wasSuspended=suspended;suspended=false;root.hidden=false;toolbar.hidden=false;render();if(!wasSuspended)pencil.focus();
     announce(commit?'Distribución aplicada en memoria.':'Edición cancelada. Se restauró la distribución original.');
     onEditChange?.(false,commit);
     if(commit&&onApply)onApply(r.value);
   }
   const escape=e=>{
     if(e.key!=='Escape'||e.isComposing||S.state().phase!=='editing'||e.defaultPrevented)return;
     prevent(e);if(content&&settings?.open&&!pointer){settings.open=false;settingsToggle.focus();return;}
     if(pointer){const id=pointer.id;S.cancelGesture();releasePointer(id);render();announce('Movimiento cancelado.');}
     else finish(false);
   };root.addEventListener('keydown',escape);if(toolbarHost)toolbar.addEventListener('keydown',escape);
   host.append(root);render();
   // Operational surfaces can temporarily show their confirmed content while
   // keeping the in-memory edit session intact. No commit is possible while paused.
   function suspend(value){
     if(destroyed||!content||S.state().phase!=='editing'||suspended===value)return false;
     if(value&&pointer){const id=pointer.id;S.cancelGesture();releasePointer(id);render();}
     suspended=value;root.hidden=value;toolbar.hidden=value;
     if(settings)settings.open=false;
     if(value){content.hidden=originalFlags.hidden;content.inert=originalFlags.inert;}
     else{content.hidden=true;content.inert=true;render();}
     return true;
   }
   function destroy(){
     if(destroyed)return;destroyed=true;
     if(pointer)releasePointer(pointer.id);S.dispose();restoreContent();clearExits();cards.clear();labels.clear();toolbar.remove();root.remove();
   }
   return ok(Object.freeze({state:S.state,destroy,perform,suspend,selected:()=>selected,open:enter,cancel:()=>finish(false),refresh:render,cancelPointer:()=>{if(pointer){const id=pointer.id;S.cancelGesture();releasePointer(id);render();}}}));
 }
 window.AuroraLayoutEditor=Object.freeze({version:1,createSession,mount});
})();
