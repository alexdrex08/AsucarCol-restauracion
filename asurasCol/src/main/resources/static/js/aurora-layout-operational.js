/* P2 — actual operational surfaces. The editor never clones or serializes business DOM. */
(()=>{
 'use strict';
 const P=window.AuroraLayoutPreferences,E=window.AuroraLayoutEditor;
 if(!P||!E||!document.querySelector('meta[name="asuras-glass-beta"][content="1"]'))return;
 const labels={restauraciones:'Restauraciones',marcaciones:'Marcaciones',clientes:'Clientes',usuarios:'Usuarios',parametros:'Parámetros',semana:'Cumplimiento semanal',mes:'Cumplimiento mensual',ritmo:'Ritmo de la semana'};
 const identity=()=>window.AuroraContinuity?.isRevoked?.()?null:{
   scope:document.querySelector('meta[name="asuras-continuity-scope"]')?.content||'',
   account:document.querySelector('meta[name="asuras-shell-account"]')?.content||''};
 const stamp=JSON.stringify(identity());
 let active=null,revoked=false;
 const make=(tag,cls,label)=>{const n=document.createElement(tag);n.className=cls;if(label)n.textContent=label;return n;};
 function button(label,fn){const b=make('button','btn btn-outline-secondary btn-sm',label);b.type='button';b.addEventListener('click',fn);return b;}
 function ordered(placements){return [...placements].sort((a,b)=>a.y-b.y||a.x-b.x);}
 function paint(entry,candidate){
   const {group,nodes,ids}=entry;
   const order=candidate?ordered(candidate.placements).map(p=>p.instanceId):ids;
   const before=[...group.children];
   if(order.some((id,i)=>before[i]!==nodes.get(id))){
     // Moving existing nodes preserves listeners, IDs and form state.
     for(const id of order)group.append(nodes.get(id));
   }
   for(const id of ids){
     const el=nodes.get(id),p=candidate?.placements.find(x=>x.instanceId===id);
     for(const [key,value] of [['col',p?.x+1],['row',p?.y+1],['w',p?.w],['h',p?.h]]){
       if(p)el.style.setProperty('--alo-'+key,String(value));else el.style.removeProperty('--alo-'+key);
     }
   }
   group.classList.toggle('alo-arranged',!!candidate);
 }
 function valid(entry){return active===entry&&!revoked&&JSON.stringify(identity())===stamp&&entry.view.contains(entry.group);}
 function status(entry,message){entry.note.textContent=message;}
 function destroyEditor(entry){entry.editor?.destroy();entry.editor=null;}
 function dispose(){
   const entry=active;if(!entry)return;active=null;
   entry.client.close();entry.observer?.disconnect();destroyEditor(entry);
   paint(entry,null);entry.group.classList.remove('alo-wide');entry.host.remove();entry.editorHost.remove();
 }
 function controls(entry){
   destroyEditor(entry);
   const ready=entry.snapshot&&entry.client.state().status==='ready'&&!entry.busy;
   entry.pauseCancel.hidden=true;entry.reset.hidden=false;entry.reset.disabled=!ready;entry.retry.hidden=!!ready||entry.busy;
   entry.editorHost.hidden=true;
   if(!ready||!entry.wide)return;
   const base=entry.snapshot.layouts[entry.id]||P.defaultCandidate(entry.id,entry.snapshot.revision);
   const mounted=E.mount({host:entry.editorHost,content:entry.group,...entry.descriptor,candidate:base,cellHeight:82,
     compact:true,animateReflow:true,direct:true,toolbarHost:entry.actions,summary:p=>({title:labels[p.sectionType]}),onEditChange:(editing,commit)=>{entry.reset.hidden=editing;if(!editing&&!commit){if(!entry.wide){controls(entry);status(entry,'Edición cancelada. La organización guardada se conserva.');entry.reset.focus({preventScroll:true});}if(entry.needsReload)queueMicrotask(()=>{if(valid(entry))void load(entry);});}},onApply:c=>{void save(entry,c);}});
   if(!mounted.ok){status(entry,'No se pudo iniciar la edición. Se conserva la vista.');return;}
   entry.editor=mounted.value;entry.editorHost.hidden=false;
 }
 function applySnapshot(entry,snapshot){
   entry.snapshot=snapshot;
   paint(entry,snapshot.layouts[entry.id]||null);
 }
 function resize(entry){
   if(!valid(entry))return;
   const wide=entry.group.parentElement.clientWidth>=780;
   if(wide===entry.wide)return;
   const editing=entry.editor?.state().phase==='editing';
   entry.wide=wide;entry.group.classList.toggle('alo-wide',wide);
   if(editing){
     // Preserve the confirmed layout on narrow screens, while the edit stays in memory.
     const focused=document.activeElement;
     const hadFocus=!!focused&&(entry.actions.contains(focused)||entry.editorHost.contains(focused));
     if(wide)entry.editorHost.hidden=false;
     entry.editor.suspend(!wide);entry.editorHost.hidden=!wide;entry.pauseCancel.hidden=wide;
     entry.reset.hidden=true;
     status(entry,wide?(entry.needsReload?'Home se guardó. Termina o cancela esta edición antes de recargar la organización.':'Edición retomada. Los cambios no se guardan todavía.'):'Edición en pausa. Amplía la pantalla para retomarla o cancela los cambios.');
     if(hadFocus)(wide?entry.actions.querySelector('.ale-apply'):entry.pauseCancel)?.focus({preventScroll:true});
     return;
   }
   controls(entry);
   if(!wide)status(entry,'Vista adaptada. Edita la organización en una pantalla más amplia.');
   else if(entry.snapshot&&!entry.busy)status(entry,'');
 }
 async function load(entry){
   if(!valid(entry)||entry.busy)return;
   entry.needsReload=false;entry.busy=true;controls(entry);status(entry,'Cargando organización…');
   const result=await entry.client.load();if(!valid(entry)){if(active===entry)dispose();return;}
   entry.busy=false;
   if(entry.needsReload){void load(entry);return;}
   if(result.ok){applySnapshot(entry,result.snapshot);status(entry,entry.wide?'':'Vista adaptada. Edita la organización en una pantalla más amplia.');}
   else{entry.snapshot=null;paint(entry,null);status(entry,'Organización no disponible. Se conserva la vista original.');}
   controls(entry);
 }
 async function write(entry,operation){
   if(!valid(entry)||entry.busy)return;
   entry.busy=true;controls(entry);status(entry,'Guardando organización…');
   const result=await operation();if(!valid(entry)){if(active===entry)dispose();return;}
   entry.busy=false;
   if(entry.needsReload){void load(entry);return;}
   if(result.ok){applySnapshot(entry,result.snapshot);status(entry,'Organización guardada.');}
   else{
     // Do not apply unconfirmed geometry. A fresh read is required even for an uncertain write.
     entry.client.clear();entry.snapshot=null;
     status(entry,result.code==='revision-conflict'?'La organización cambió en otra sesión. Recarga las preferencias antes de editar.':'No se pudo confirmar el guardado. Recarga las preferencias para comprobar el estado.');
   }
   controls(entry);(entry.actions.querySelector('.ale-edit')||entry.retry).focus({preventScroll:true});
 }
 async function save(entry,candidate){
   if(!valid(entry)||!entry.snapshot||entry.busy)return;
   const previous=entry.snapshot.layouts[entry.id]||P.defaultCandidate(entry.id,entry.snapshot.revision);
   const unchanged=JSON.stringify(previous.placements)===JSON.stringify(candidate.placements);
   if(entry.needsReload){
     if(unchanged){void load(entry);return;}
     // Home and this editor share the revision. Rebase only after proving that
     // the actual operational surface has not been changed in the meantime.
     entry.needsReload=false;entry.busy=true;entry.reconciling=true;controls(entry);status(entry,'Verificando la organización antes de guardar…');
     const fresh=await entry.client.load();
     if(!valid(entry)){if(active===entry)dispose();return;}
     entry.busy=false;entry.reconciling=false;
     if(!fresh.ok||entry.needsReload){
       entry.client.clear();entry.snapshot=null;entry.needsReload=false;status(entry,'No se pudo verificar la organización. Recarga antes de editar.');controls(entry);entry.retry.focus();return;
     }
     applySnapshot(entry,fresh.snapshot);
     const latest=fresh.snapshot.layouts[entry.id]||P.defaultCandidate(entry.id,fresh.snapshot.revision);
     if(JSON.stringify(latest.placements)!==JSON.stringify(previous.placements)){
       status(entry,'Esta organización cambió en otra sesión. Se conserva la nueva versión; vuelve a editar si lo necesitas.');controls(entry);return;
     }
     candidate={...candidate,baseRevision:fresh.snapshot.revision};
   }else if(unchanged){controls(entry);entry.actions.querySelector('.ale-edit')?.focus();return;}
   await write(entry,()=>entry.client.save(candidate));
 }
 async function reset(entry){
   if(!valid(entry)||entry.busy||!entry.snapshot||entry.editor?.state().phase==='editing')return;
   const text='Se restablecerán todas tus organizaciones, incluido Home Workspace. No se cambiarán tus datos ni las demás preferencias.';
   const accepted=window.AuroraConfirm?.ask?await window.AuroraConfirm.ask('Restablecer organizaciones',text,{yes:'Restablecer',no:'Cancelar'}):window.confirm(text);
   if(accepted&&valid(entry)&&!entry.editor?.state().dirty)await write(entry,()=>entry.client.resetAll(true));
 }
 function scan(view=document.querySelector('main[data-ag-view]')){
   if(revoked||JSON.stringify(identity())!==stamp||!identity()?.scope||!identity()?.account){dispose();return;}
   const group=view?.querySelector('[data-aurora-layout]');
   if(active?.group===group&&active?.view===view)return;
   dispose();if(!group)return;
   const id=group.dataset.auroraLayout,descriptor=P.descriptor(id);
   if(!descriptor||id==='home-workspace')return;
   const ids=descriptor.surface.sections.map(s=>s.id),nodes=new Map([...group.children].map(n=>[n.dataset.layoutSection,n]));
   if(group.children.length!==ids.length||nodes.size!==ids.length||ids.some(k=>!nodes.has(k)))return;
   const base=document.getElementById('azoe-root')?.dataset.base;if(typeof base!=='string')return;
   let client;try{client=P.createClient({base,identity});}catch{return;}
   // Editor host must be a direct sibling of the operational content.
   const host=make('div','alo-controls'),editorHost=make('div','alo-editor-host');
   const note=make('p','alo-note');note.setAttribute('role','status');note.setAttribute('aria-atomic','true');
   const actions=make('div','alo-actions');
   const entry={view,group,id,nodes,ids,descriptor,client,host,editorHost,note,actions,wide:undefined,busy:false,needsReload:false,reconciling:false,snapshot:null};
   entry.retry=button('Recargar organización',()=>load(entry));
   entry.reset=button('Restablecer',()=>reset(entry));entry.reset.setAttribute('aria-label','Restablecer todas las organizaciones');
   entry.reset.classList.add('alo-reset');entry.pauseCancel=button('Cancelar edición',()=>{if(valid(entry)&&!entry.wide)entry.editor?.cancel();});entry.pauseCancel.classList.add('alo-pause-cancel');entry.pauseCancel.hidden=true;actions.append(entry.retry,entry.reset,entry.pauseCancel);host.append(actions,note);group.before(host,editorHost);
   // Keep editorHost independent so the layout engine's sibling contract stays intact.
   active=entry;
   resize(entry);
   if(typeof ResizeObserver==='function'){entry.observer=new ResizeObserver(()=>resize(entry));entry.observer.observe(group.parentElement);}
   void load(entry);
 }
 const dirty=()=>!!active?.reconciling||!!active?.editor?.state().dirty||!!active?.busy&&active.client.state().status==='saving';
 const revoke=()=>{revoked=true;dispose();};
 window.AuroraOperationalLayout=Object.freeze({dirty});
 window.AuroraConfirm?.registerDirty(dirty);
 document.addEventListener('aurora:view-unmount',dispose);
 document.addEventListener('aurora:view-mount',e=>scan(e.detail.view));
 document.addEventListener('aurora:workspace-change',()=>scan());
 document.addEventListener('aurora:layout-session-revoked',revoke);
 document.addEventListener('aurora:layout-committed',()=>{
   const entry=active;if(!entry||!valid(entry))return;
   entry.needsReload=true;
   if(entry.busy)return;
   if(entry.editor?.state().phase==='editing'){status(entry,entry.wide?'Home se guardó. Termina o cancela esta edición antes de recargar la organización.':'Home se guardó. La edición sigue en pausa; amplía la pantalla o cancela los cambios.');return;}
   void load(entry);
 });
 window.addEventListener('beforeunload',e=>{if(dirty()&&!window.AuroraConfirm?.leaving()){e.preventDefault();e.returnValue='';}});
 window.addEventListener('pagehide',dispose);
 window.addEventListener('pageshow',e=>{if(e.persisted)scan();});
 scan();
})();
