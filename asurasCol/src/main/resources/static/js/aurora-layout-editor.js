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
 function mount({host,content=null,surface,grid,candidate,summary,cellHeight=72,gap=8,onApply,onEditChange,allowRemove=false,animateReflow=false,direct=false,renderPreview,onRender}={}){
   if(!host||host.nodeType!==1||host.childNodes.length||!host.ownerDocument||
       (content&&(content.nodeType!==1||content.ownerDocument!==host.ownerDocument||
       content.parentNode!==host.parentNode||content===host))||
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
   const pencil=button('Editar organización','ale-edit',enter);
   const apply=button('Aplicar cambios','ale-apply',()=>finish(true)),cancel=button('Cancelar edición','ale-cancel',()=>finish(false));
   const operation=make('select','ale-operation');operation.setAttribute('aria-label','Tipo de ajuste');
   for(const [value,label] of [['move','Mover'],['resize','Redimensionar']]){const op=make('option','',label);op.value=value;operation.append(op);}
   const selection=make('select','ale-selection');selection.setAttribute('aria-label','Sección seleccionada');
   selection.addEventListener('change',()=>{selected=selection.value;render();});
   const directions=[['←','Izquierda / reducir ancho',-1,0],['→','Derecha / ampliar ancho',1,0],['↑','Arriba / reducir alto',0,-1],['↓','Abajo / ampliar alto',0,1]];
   const arrows=directions.map(([label,name,x,y])=>{const b=button(label,'ale-direction',()=>step(operation.value,selected,x,y));b.setAttribute('aria-label',name);return b;});
   tools.append(selection,operation,...arrows);
   const remove=allowRemove?button('Quitar widget','ale-remove',()=>{if(selected)perform({kind:'remove',instanceId:selected});}):null;
   if(remove)tools.append(remove);toolbar.append(pencil,apply,cancel);root.append(toolbar,hint,tools,board,status);
   let selected=null,pointer=null,originalFlags=null,destroyed=false;
   const cards=new Map(),labels=new Map();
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
   const keys={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
   function makeCard(p){
     const el=make('article','ale-card'),move=button('','ale-move',()=>{selected=p.instanceId;render();});
     const title=make('strong','ale-title'),detail=make('span','ale-detail'),geometry=make('span','ale-geometry');
     move.append(title,detail,geometry);
     const visual=direct?make('span','ale-visual'):null;if(visual)move.append(visual);
     const resize=button('↘','ale-resize',()=>{selected=p.instanceId;operation.value='resize';render();});
     for(const [handle,kind] of [[move,'move'],[resize,'resize']]){
       handle.addEventListener('pointerdown',e=>pointerStart(e,kind,p.instanceId));
       handle.addEventListener('keydown',e=>{if(!Object.hasOwn(keys,e.key)||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.isComposing)return;prevent(e);step(kind,p.instanceId,...keys[e.key]);});
     }
     el.append(move,resize);board.append(el);
     return {el,move,resize,title,detail,geometry,visual,visualKey:null};
   }
   function render(){
     const motion=animateReflow&&typeof window.matchMedia==='function'&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches;
     const previous=new Map();
     if(motion)for(const [id,card] of cards){previous.set(id,card.el.getBoundingClientRect());card.animation?.cancel();}
     const state=S.state(),editing=state.phase==='editing',c=state.candidate;
     pencil.hidden=editing;apply.hidden=cancel.hidden=hint.hidden=tools.hidden=board.hidden=!editing;
     apply.disabled=!!state.gesture;cancel.disabled=false;
     if(!editing){for(const card of cards.values())card.el.remove();cards.clear();labels.clear();selection.replaceChildren();onRender?.();return;}
     if(!at(c,selected))selected=c.placements[0]?.instanceId??null;
     const ids=new Set(c.placements.map(p=>p.instanceId));
     for(const [id,card] of cards)if(!ids.has(id)){card.el.remove();cards.delete(id);labels.delete(id);}
     // Keep existing DOM and focus during reflow. Rebuild option list only on membership change.
     if(selection.options.length!==ids.size||Array.from(selection.options).some(o=>!ids.has(o.value))){
       selection.replaceChildren(...c.placements.map(p=>{const op=make('option','',labelFor(p).title);op.value=p.instanceId;return op;}));
     }
     selection.value=selected??'';selection.disabled=operation.disabled=!selected||!!state.gesture;
     for(const b of arrows)b.disabled=!selected||!!state.gesture;
     if(remove)remove.disabled=!selected||!!state.gesture;
     for(const p of c.placements){
       let card=cards.get(p.instanceId);if(!card){card=makeCard(p);cards.set(p.instanceId,card);}
       const label=labelFor(p);card.title.textContent=label.title;card.detail.textContent=label.detail;card.detail.hidden=!label.detail;
       card.geometry.textContent=p.w+' × '+p.h;
       if(card.visual&&renderPreview){const view=renderPreview(p);if(view?.key!==card.visualKey){card.visual.replaceChildren(...(view?.node?[view.node]:[]));card.visualKey=view?.key;}}
       const pos=label.title+', columna '+(p.x+1)+', fila '+(p.y+1)+', tamaño '+p.w+' por '+p.h;
       card.move.setAttribute('aria-label','Mover '+pos);card.move.setAttribute('aria-pressed',String(p.instanceId===selected));
       card.resize.setAttribute('aria-label','Cambiar tamaño de '+pos);
       card.el.dataset.selected=String(p.instanceId===selected);card.el.style.gridColumn=(p.x+1)+' / span '+p.w;
       card.el.style.gridRow=(p.y+1)+' / span '+p.h;
     }
     board.style.gridTemplateRows=validatedGrid.rows===null?'':validatedGrid.rows===0?'none':'repeat('+validatedGrid.rows+', var(--ale-row))';
     board.dataset.empty=String(!c.placements.length);
     if(motion)for(const [id,card] of cards){
       const old=previous.get(id),next=card.el.getBoundingClientRect();
       if(!old||!next.width||!next.height||!card.el.animate||(direct&&pointer?.instanceId===id))continue;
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
     (selection.disabled?cancel:selection).focus();onEditChange?.(true);
   }
   function perform(op){
     if(destroyed||pointer)return fail('editor-not-ready');
     const r=S.perform(op);if(r.ok&&op.kind==='add')selected=op.placement.instanceId;
     report(r);render();return r;
   }
   function step(kind,id,dx,dy){if(!id||pointer||destroyed)return;selected=id;report(S.step(kind,id,dx,dy));render();}
   function pointerStart(e,kind,id){
     if(destroyed||pointer||e.isPrimary===false||e.button!==0||S.state().phase!=='editing')return;
     const box=board.getBoundingClientRect(),pitch=(box.width+gap)/validatedGrid.columns;
     const actualRow=direct?parseFloat(window.getComputedStyle?.(board).gridAutoRows):cellHeight;
     const rowHeight=Number.isFinite(actualRow)&&actualRow>=24?actualRow:cellHeight;
     if(!Number.isFinite(pitch)||pitch<=gap)return;
     const start=S.start(kind,id);if(!start.ok)return;
     selected=id;pointer={id:e.pointerId,instanceId:id,kind,original:S.state().gesture.original,x:e.clientX-box.left,y:e.clientY-box.top,pitch,rowHeight,dx:0,dy:0,rawX:0,rawY:0};
     try{board.setPointerCapture(e.pointerId);}catch{pointer=null;S.cancelGesture();return;}
     prevent(e);render();
   }
   function drawPointer(){
     if(!direct||!pointer)return;
     const p=pointer,card=cards.get(p.instanceId),current=at(S.state().candidate,p.instanceId);if(!card||!current)return;
     const row=p.rowHeight+gap,orig=p.original;
     const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
     card.el.dataset.lifted='true';
     if(p.kind==='move'){
       const x=clamp(p.rawX,-orig.x*p.pitch,(validatedGrid.columns-orig.x-orig.w)*p.pitch)-(current.x-orig.x)*p.pitch;
       const y=clamp(p.rawY,-orig.y*row,(validatedGrid.rows-orig.y-orig.h)*row)-(current.y-orig.y)*row;
       card.el.style.transform='translate('+x+'px,'+y+'px)';
     }else{
       const width=clamp(orig.w*p.pitch-gap+p.rawX,p.pitch-gap,(validatedGrid.columns-orig.x)*p.pitch-gap);
       const height=clamp(orig.h*row-gap+p.rawY,p.rowHeight,(validatedGrid.rows-orig.y)*row-gap);
       card.el.style.width=width+'px';card.el.style.height=height+'px';
     }
   }
   function pointerMove(e){
     if(!pointer||e.pointerId!==pointer.id)return;
     prevent(e);const box=board.getBoundingClientRect();pointer.rawX=e.clientX-box.left-pointer.x;pointer.rawY=e.clientY-box.top-pointer.y;
     const dx=Math.round(pointer.rawX/pointer.pitch),dy=Math.round(pointer.rawY/(pointer.rowHeight+gap));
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
     const id=pointer.id,card=cards.get(pointer.instanceId),before=direct&&card?card.el.getBoundingClientRect():null,hadChange=S.state().dirty;const r=commit?S.drop():S.cancelGesture();releasePointer(id);
     render();if(before&&card?.el.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches){const after=card.el.getBoundingClientRect();if(after.width&&after.height){card.animation?.cancel();card.animation=card.el.animate([{transformOrigin:'top left',transform:'translate('+(before.left-after.left)+'px,'+(before.top-after.top)+'px) scale('+before.width/after.width+','+before.height/after.height+')'},{transformOrigin:'top left',transform:'none'}],{duration:190,easing:'cubic-bezier(.2,.82,.25,1)'});}}if(r.ok)announce(commit?(hadChange?'Se mantiene la distribución válida.':'Sin cambios de distribución.'):'Movimiento cancelado.');
   }
   board.addEventListener('pointermove',pointerMove);
   board.addEventListener('pointerup',e=>pointerEnd(e,true));
   board.addEventListener('pointercancel',e=>pointerEnd(e,false));
   board.addEventListener('lostpointercapture',e=>pointerEnd(e,false));
   function finish(commit){
     if(destroyed||S.state().phase!=='editing')return;
     if(pointer){if(commit)return;const id=pointer.id;S.cancelGesture();releasePointer(id);}
     const r=commit?S.apply():S.cancel();if(!r.ok)return;
     restoreContent();render();pencil.focus();
     announce(commit?'Distribución aplicada en memoria.':'Edición cancelada. Se restauró la distribución original.');
     onEditChange?.(false,commit);
     if(commit&&onApply)onApply(r.value);
   }
   root.addEventListener('keydown',e=>{
     if(e.key!=='Escape'||e.isComposing||S.state().phase!=='editing'||e.defaultPrevented)return;
     prevent(e);if(pointer){const id=pointer.id;S.cancelGesture();releasePointer(id);render();announce('Movimiento cancelado.');}
     else finish(false);
   });
   host.append(root);render();
   function destroy(){
     if(destroyed)return;destroyed=true;
     if(pointer)releasePointer(pointer.id);S.dispose();restoreContent();cards.clear();labels.clear();root.remove();
   }
   return ok(Object.freeze({state:S.state,destroy,perform,selected:()=>selected,open:enter,cancel:()=>finish(false),refresh:render}));
 }
 window.AuroraLayoutEditor=Object.freeze({version:1,createSession,mount});
})();
