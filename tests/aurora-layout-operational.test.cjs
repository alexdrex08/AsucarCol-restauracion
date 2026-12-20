/* P2: operational descriptors, real editor/transport client, simulated view lifecycle and HTTP. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../asurasCol/src/main/resources/static/js');
let n=0;const check=(v,m)=>{assert.ok(v,m);n++;};
const events=()=>({listeners:{},addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);},fire(k,e={}){for(const fn of this.listeners[k]||[])fn(e);}});
class El{
 constructor(tag,doc){Object.assign(this,events());this.tagName=tag.toUpperCase();this.nodeType=1;this.ownerDocument=doc;this.children=[];this.parentNode=null;this.dataset={};this.attrs={};this.hidden=false;this.inert=false;this.disabled=false;this.value='';this.className='';this.textContent='';this.clientWidth=960;
 this.style={setProperty:(k,v)=>this.style[k]=v,removeProperty:k=>delete this.style[k]};
 this.classList={toggle:(k,v)=>{let s=new Set(this.className.split(' ').filter(Boolean));v?s.add(k):s.delete(k);this.className=[...s].join(' ');},remove:k=>this.classList.toggle(k,false),add:k=>this.classList.toggle(k,true)};}
 get childNodes(){return this.children;}get parentElement(){return this.parentNode;}get options(){return this.children;}
 append(...nodes){for(const c of nodes){c.remove();c.parentNode=this;this.children.push(c);}}
 prepend(...nodes){for(const c of [...nodes].reverse()){c.remove();c.parentNode=this;this.children.unshift(c);}}
 before(...nodes){const p=this.parentNode;for(const c of nodes){c.remove();c.parentNode=p;p.children.splice(p.children.indexOf(this),0,c);}}
 remove(){if(this.parentNode){const p=this.parentNode;p.children=p.children.filter(c=>c!==this);this.parentNode=null;}}
 replaceChildren(...nodes){for(const c of [...this.children])c.remove();this.append(...nodes);}
 contains(el){return this===el||this.children.some(c=>c.contains(el));}
 setAttribute(k,v){this.attrs[k]=String(v);}
 querySelector(q){const match=e=>q.startsWith('.')?e.className.split(' ').includes(q.slice(1)):q==='[data-aurora-layout]'?!!e.dataset.auroraLayout:false;for(const c of this.children){if(match(c))return c;const x=c.querySelector(q);if(x)return x;}return null;}
 focus(){this.ownerDocument.activeElement=this;}
 click(){if(!this.disabled)this.fire('click');}
 key(key){this.fire('keydown',{key,preventDefault(){},stopPropagation(){}});}
}
const doc={...events(),createElement(tag){return new El(tag,this);},activeElement:null};
const root=doc.createElement('div');root.dataset.base='/asuras';
let view,scope='scope-a',account='a',beta=true;
doc.getElementById=id=>id==='azoe-root'?root:null;
doc.querySelector=q=>q==='main[data-ag-view]'?view:q.includes('asuras-glass-beta')?beta?{content:'1'}:null:q.includes('continuity-scope')?{content:scope}:q.includes('shell-account')?{content:account}:null;
const window={...events(),AuroraConfirm:{registerDirty(fn){this.dirty=fn;},ask:async()=>true},AuroraContinuity:{isRevoked:()=>false}};
let current={schemaVersion:1,revision:0,layouts:{}},writes=0,reads=0,nextError=0,held=null;
const response=(body,status=200)=>({ok:status===200,status,redirected:false,headers:{get:()=> 'application/json'},json:async()=>body});
const fetch=async()=>{reads++;if(held)return held.promise;return response(current);};
window.AuroraShield={request:async(url,opts)=>{
 writes++;if(nextError){const status=nextError;nextError=0;return response(null,status);}
 const body=JSON.parse(opts.body);assert.equal(body.baseRevision,current.revision);
 const revision=current.revision+1,layouts=url.endsWith('/reset')?{}:{...current.layouts,[body.candidate.surfaceId]:body.candidate};
 current={schemaVersion:1,revision,layouts:Object.fromEntries(Object.entries(layouts).map(([id,c])=>[id,{...c,baseRevision:revision}]))};
 return response(current);
}};
let observers=[];class ResizeObserver{constructor(cb){this.cb=cb;observers.push(this);}observe(){}disconnect(){this.dead=true;}}
const run=f=>new Function('window','document','fetch','ResizeObserver',fs.readFileSync(path.join(dir,f),'utf8'))(window,doc,fetch,ResizeObserver);
for(const f of ['aurora-layout-model.js','aurora-layout-placement.js','aurora-layout-editor.js','aurora-widget-catalog.js','aurora-layout-preferences.js'])run(f);
const P=window.AuroraLayoutPreferences,M=window.AuroraLayoutModel;
const ids=['inicio-modulos','marcaciones-resumen'];
for(const id of ids){
 const d=P.descriptor(id),c=P.defaultCandidate(id,0);
 check(M.validateCandidate(d.surface,d.grid,c).ok,'valid operational default');
 check(c.placements.length===d.surface.sections.length,'all required present');
 const snapshot=x=>({schemaVersion:1,revision:0,layouts:{[id]:x}});
 check(P.validateSnapshot(snapshot(c))!==null,'valid operational snapshot');
 for(const placements of [c.placements.slice(1),[...c.placements,c.placements[0]],c.placements.map((p,i)=>i?p:{...p,instanceId:'arbitrary'}),c.placements.map((p,i)=>i?p:{...p,y:8}),c.placements.map((p,i)=>i?p:{...p,w:4}),c.placements.map((p,i)=>i?p:{...p,h:3}),c.placements.map((p,i)=>i?p:{...p,x:1})])check(P.validateSnapshot(snapshot({...c,placements}))===null,'invalid geometry/cardinality');
}
check(P.descriptor('__proto__')===null&&P.defaultCandidate('home-workspace',0)===null,'no arbitrary descriptor');
function fixture(id){
 const v=doc.createElement('main'),g=doc.createElement('section');g.dataset.auroraLayout=id;v.append(g);
 for(const p of P.defaultCandidate(id,0).placements){const item=doc.createElement('article');item.dataset.layoutSection=p.instanceId;g.append(item);}
 return {v,g,original:[...g.children]};
}
const tick=()=>new Promise(r=>setImmediate(r));
const find=cls=>view.querySelector('.'+cls);
(async()=>{
 let a=fixture(ids[0]);view=a.v;run('aurora-layout-operational.js');await tick();
 check(reads===1&&!!find('ale-edit')&&writes===0,'real mount loads own preferences');
 find('ale-edit').click();check(a.g.hidden&&a.g.inert,'original hidden during edit');
 const card=find('ale-move');card.key('ArrowDown');check(window.AuroraOperationalLayout.dirty(),'guard sees dirty editor');
 find('ale-cancel').click();check(!a.g.hidden&&!a.g.inert&&writes===0&&a.original.every((el,i)=>el===a.g.children[i]),'cancel retains original nodes');
 find('ale-edit').click();find('ale-move').key('ArrowDown');find('ale-apply').click();await tick();
 check(writes===1&&current.revision===1&&a.g.className.includes('alo-arranged'),'confirmed save changes real group');
 check(a.original.every(el=>a.g.contains(el))&&a.original[0].style['--alo-row']==='2','same nodes with saved geometry');
 const saved=JSON.stringify(current);find('ale-edit').click();find('ale-move').key('ArrowDown');nextError=409;find('ale-apply').click();await tick();
 check(JSON.stringify(current)===saved&&find('alo-note').textContent.includes('otra sesión')&&!find('ale-edit'),'conflict retains confirmed layout, disables save');
 const retry=find('alo-actions').children[0];retry.click();await tick();
 check(!!find('ale-edit')&&a.original[0].style['--alo-row']==='2','explicit reconciliation');
 find('ale-edit').click();find('ale-move').key('ArrowDown');
 const draftCard=find('ale-card'),draftPosition=draftCard.style.gridRow;
 check(window.AuroraOperationalLayout.dirty(),'draft changed before resizing');
 view.clientWidth=500;observers.at(-1).cb();
 check(!a.g.hidden&&!a.g.inert&&a.g.className.includes('alo-arranged')&&!a.g.className.includes('alo-wide')&&writes===2,'narrow shows confirmed content without write');
 check(find('alo-editor-host').hidden&&find('ale-compact').hidden&&!find('alo-pause-cancel').hidden&&find('alo-reset').hidden,'paused controls and editor hidden');
 check(window.AuroraOperationalLayout.dirty()&&find('alo-note').textContent.includes('pausa'),'draft and dirty guard preserved');
 // Run the actual News controller against the paused operational editor.
 const notice=doc.createElement('div');notice.dataset.agNewsAuto='true';
 const getById=doc.getElementById,query=doc.querySelector;let newsShows=0;
 doc.getElementById=id=>id==='ag-news-modal'?notice:getById(id);
 doc.querySelector=q=>q==='main[data-ag-view="inicio"]'?view:query(q);
 window.bootstrap={Modal:{getOrCreateInstance:()=>({show(){newsShows++;}})}};
 run('aurora-news.js');
 check(newsShows===0&&notice.dataset.agNewsAuto==='false'&&window.AuroraOperationalLayout.dirty(),'news preserves actual paused draft');
 doc.getElementById=getById;doc.querySelector=query;delete window.bootstrap;
 find('ale-apply').click();check(writes===2&&window.AuroraOperationalLayout.dirty(),'cannot apply suspended draft');
 find('ale-move').key('ArrowRight');check(draftCard.style.gridRow===draftPosition,'paused card ignores adjustment');
 view.clientWidth=960;observers.at(-1).cb();
 check(a.g.hidden&&a.g.inert&&!find('alo-editor-host').hidden&&!find('ale-compact').hidden&&find('alo-pause-cancel').hidden,'wide resumes editing');
 check(find('ale-card')===draftCard&&draftCard.style.gridRow===draftPosition&&window.AuroraOperationalLayout.dirty(),'same draft and DOM on return');
 const settings=find('ale-settings');settings.open=true;find('ale-compact').key('Escape');
 check(!settings.open&&window.AuroraOperationalLayout.dirty()&&doc.activeElement===find('ale-settings-toggle'),'Escape closes adjustments without canceling draft');
 view.clientWidth=500;observers.at(-1).cb();find('alo-pause-cancel').click();
 check(!a.g.hidden&&!a.g.inert&&!find('ale-edit')&&find('alo-pause-cancel').hidden&&!window.AuroraOperationalLayout.dirty()&&writes===2,'explicit cancel while paused');
 view.clientWidth=960;observers.at(-1).cb();check(!!find('ale-edit'),'wide can start new edit');
 doc.fire('aurora:view-unmount');check(a.original.every((el,i)=>el===a.g.children[i])&&!a.g.className.includes('alo-arranged')&&!find('alo-controls'),'unmount restores original DOM');
 let b=fixture(ids[1]);view=b.v;doc.fire('aurora:view-mount',{detail:{view}});await tick();check(!!find('ale-edit')&&reads===3,'second actual surface mounted');
 find('ale-edit').click();find('ale-move').key('ArrowDown');find('ale-apply').click();await tick();check(Object.keys(current.layouts).length===2&&current.layouts[ids[0]].baseRevision===2,'surface save preserves other surface');
 find('ale-edit').click();find('ale-move').key('ArrowDown');const detached=doc.createElement('div');detached.append(b.g);doc.fire('aurora:workspace-change');check(!b.g.hidden&&!b.g.inert&&!find('alo-controls'),'window detachment cancels and restores group');
 view.append(b.g);doc.fire('aurora:workspace-change');await tick();check(!!find('ale-edit')&&b.g.className.includes('alo-arranged'),'returned window reloads arrangement');
 find('alo-reset').click();await tick();check(!Object.keys(current.layouts).length&&current.revision===3&&!b.g.className.includes('alo-arranged'),'confirmed reset restores all defaults');
 // Home saves are another write to the shared revision; no stale idle editor.
 function external(home,operational=null){
   const revision=current.revision+1;
   const layouts={...current.layouts,'home-workspace':{schemaVersion:1,surfaceId:'home-workspace',baseRevision:revision,viewportClass:'desktop',placements:home}};
   if(operational)layouts[ids[1]]=operational;
   current={schemaVersion:1,revision,layouts:Object.fromEntries(Object.entries(layouts).map(([key,c])=>[key,{...c,baseRevision:revision}]))};
   doc.fire('aurora:layout-committed');
 }
 const photo={instanceId:'w-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',sectionType:'marcaciones-hoy',x:0,y:0,w:1,h:1};
 const readsBefore=reads;
 external([photo]);await tick();check(reads===readsBefore+1&&!!find('ale-edit'),'idle operational reloads after Home commit');
 find('ale-edit').click();find('ale-move').key('ArrowDown');find('ale-apply').click();await tick();
 check(current.layouts['home-workspace'].placements[0].instanceId===photo.instanceId,'operational save preserves Home after refresh');
 find('ale-edit').click();find('ale-move').key('ArrowRight');const beforeExternalWrites=writes;
 external([]);check(window.AuroraOperationalLayout.dirty()&&!!find('ale-apply'),'Home commit does not discard operational draft');
 find('ale-apply').click();await tick();await tick();
 check(writes===beforeExternalWrites+1&&current.layouts['home-workspace'].placements.length===0,'rebase safe when own surface unchanged');
 find('ale-edit').click();find('ale-move').key('ArrowDown');const beforeConflict=writes;
 external([photo],P.defaultCandidate(ids[1],current.revision));find('ale-apply').click();await tick();await tick();
 check(writes===beforeConflict&&find('alo-note').textContent.includes('otra sesión'),'changed operational surface not overwritten');
 find('ale-edit').click();find('ale-move').key('ArrowDown');external([]);const beforeCancel=writes;find('ale-cancel').click();await tick();await tick();
 check(writes===beforeCancel&&!!find('ale-edit')&&!window.AuroraOperationalLayout.dirty(),'cancel reloads latest revision without writing');
 // A Home save while an operational draft is paused must not overwrite either surface.
 find('ale-edit').click();find('ale-move').key('ArrowDown');view.clientWidth=500;observers.at(-1).cb();
 const pausedWrites=writes,pausedReads=reads;external([photo]);
 check(window.AuroraOperationalLayout.dirty()&&reads===pausedReads&&find('alo-note').textContent.includes('pausa'),'Home commit respects paused draft');
 view.clientWidth=960;observers.at(-1).cb();find('ale-apply').click();await tick();await tick();
 check(writes===pausedWrites+1&&current.layouts['home-workspace'].placements[0].instanceId===photo.instanceId,'resumed draft rebases against latest Home');
 window.fire('pagehide');check(!find('alo-controls')&&!window.AuroraOperationalLayout.dirty(),'pagehide cleanup');
 const restoreReads=reads;window.fire('pageshow',{persisted:true});await tick();
 check(reads===restoreReads+1&&!!find('ale-edit')&&find('alo-note').attrs['aria-atomic']==='true','bfcache restores editor and status');
 window.fire('pageshow',{persisted:true});await tick();check(reads===restoreReads+1,'duplicate restore does not remount');
 doc.fire('aurora:view-unmount');
 let resolve;held={promise:new Promise(r=>resolve=r)};view=fixture(ids[0]).v;doc.fire('aurora:view-mount',{detail:{view}});
 doc.fire('aurora:layout-session-revoked');resolve(response(current));await tick();check(!find('alo-controls')&&!find('ale-edit'),'revocation ignores late reads');
 check(!window.AuroraOperationalLayout.dirty(),'no draft survives revocation');
 const head=fs.readFileSync(path.join(dir,'../../templates/fragments/head.html'),'utf8');
 for(const f of ['aurora-layout-model','aurora-layout-placement','aurora-layout-editor','aurora-widget-catalog','aurora-layout-preferences','aurora-layout-operational'])check(head.includes('th:if="${auroraGlassBeta}" th:src="@{/js/'+f+'.js}"'),'beta script gate');
 const css=fs.readFileSync(path.join(dir,'../css/aurora-layout-operational.css'),'utf8');
 check(css.includes('.alo-controls .alo-actions [hidden]')&&css.includes('min-height:44px'),'hidden controls and accessible targets');
 check(css.includes('prefers-reduced-transparency:reduce')&&css.includes('forced-colors:active'),'accessible material fallbacks');
 console.log(n+' comprobaciones Aurora Operational Layout P2 correctas (DOM/HTTP simulados).');
})().catch(e=>{console.error(e);process.exitCode=1;});
