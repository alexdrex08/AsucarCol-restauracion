/* P3: actual layout, gallery/renderer, persistence and reader with synthetic DOM/HTTP. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../asurasCol/src/main/resources/static/js');
let n=0;const check=(v,m)=>{assert.ok(v,m);n++;};
const events=()=>({listeners:{},addEventListener(k,fn){(this.listeners[k]??=[]).push(fn);},fire(k,e={}){for(const fn of this.listeners[k]||[])fn(e);}});
class El{
 constructor(tag,doc){Object.assign(this,events());this.tagName=tag.toUpperCase();this.nodeType=1;this.ownerDocument=doc;this.children=[];this.parentNode=null;this.attrs={};this.dataset={};this.hidden=false;this.inert=false;this.disabled=false;this.value='';this.className='';this.textContent='';this.open=false;this.style={setProperty:(k,v)=>this.style[k]=v,removeProperty:k=>delete this.style[k]};}
 get childNodes(){return this.children;}get parentElement(){return this.parentNode;}get options(){return this.children;}
 append(...nodes){for(const c of nodes){c.remove();c.parentNode=this;this.children.push(c);}}
 remove(){if(this.parentNode){const p=this.parentNode;p.children=p.children.filter(c=>c!==this);this.parentNode=null;}}
 replaceChildren(...nodes){for(const c of [...this.children])c.remove();this.append(...nodes);}
 setAttribute(k,v){this.attrs[k]=String(v);}
 querySelectorAll(q){const match=e=>q.startsWith('.')?e.className.split(' ').includes(q.slice(1)):q.startsWith('[')?Object.hasOwn(e.attrs,q.slice(1,-1)):false;return this.children.flatMap(c=>[...(match(c)?[c]:[]),...c.querySelectorAll(q)]);}
 querySelector(q){return this.querySelectorAll(q)[0]||null;}
 focus(){this.ownerDocument.activeElement=this;}
 click(){if(!this.disabled)this.fire('click',{target:this});}
 key(key){this.fire('keydown',{key,preventDefault(){},stopPropagation(){}});}
 getBoundingClientRect(){return this.className.includes('hws-widget')||this.className.includes('ale-card')?{left:700,right:800,top:200,bottom:308,width:100,height:108}:{left:0,right:1000,top:0,bottom:800,width:1000,height:800};}
 setPointerCapture(id){this.captured=id;} hasPointerCapture(id){return this.captured===id;} releasePointerCapture(id){if(this.captured===id)this.captured=null;}
 showModal(){this.open=true;}
 close(){this.open=false;this.fire('close');}
}
let layoutEvents=0;
const doc={...events(),dispatchEvent(event){if(event.type==='aurora:layout-committed')layoutEvents++;this.fire(event.type,event);},createElement(tag){return new El(tag,this);},activeElement:null};
const lock=new Set();doc.documentElement={classList:{add:k=>lock.add(k),remove:k=>lock.delete(k)}};
const root=doc.createElement('div');root.dataset.base='/asuras';
const launch=doc.createElement('button'),d=doc.createElement('dialog'),gallery=doc.createElement('dialog');
const panel=doc.createElement('div');panel.className='hws-panel';d.append(panel);doc.head=doc.createElement('head');
const elem=(tag,attr,parent=panel)=>{const e=doc.createElement(tag);e.setAttribute(attr,'');parent.append(e);return e;};
const bar=elem('header','data-hws-control',d);elem('button','data-hws-add',bar);elem('button','data-hws-replace',bar);elem('button','data-hws-retry',bar);elem('button','data-hws-prev',bar);elem('span','data-hws-page',bar);elem('button','data-hws-next',bar);elem('div','data-hws-toolbar',bar);elem('div','data-hws-editor');
const grid=elem('section','data-hws-grid');elem('p','data-hws-status');elem('button','data-hws-close',bar);
gallery.setAttribute('data-hws-gallery','');d.append(gallery);elem('button','data-hws-gallery-close',gallery);const opts=elem('div','data-hws-options',gallery);
let scope='scope-a',account='a',revoked=false,allowed=true,clientsAllowed=false;
doc.getElementById=id=>({'azoe-root':root,'ag-home-launch':launch,'ag-home-control':d})[id]||null;
let navBottom=76,newsOpening=false;const nav={getBoundingClientRect:()=>({bottom:navBottom})};
 doc.querySelector=q=>q==='.asuras-glass-nav'?nav:q.startsWith('dialog[open],.modal.show')?(d.open?d:newsOpening&&q.includes('data-ag-news-active')?{}:null):q.includes('continuity-scope')?{content:scope}:q.includes('shell-account')?{content:account}:null;
doc.querySelectorAll=()=>allowed?[{origin:'http://local',pathname:'/asuras/marcaciones',search:'',hash:'',href:'http://local/asuras/marcaciones'},...['/restauraciones','/restauraciones/nueva',...(clientsAllowed?['/clientes']:[])].map(path=>({origin:'http://local',pathname:'/asuras'+path,search:'',hash:'',href:'http://local/asuras'+path}))]:[];
let agree=true,reduced=true;
const window={...events(),AuroraConfirm:{registerDirty(fn){this.dirty=fn;},ask:async()=>agree},AuroraContinuity:{isRevoked:()=>revoked},matchMedia:()=>({matches:reduced}),innerWidth:1000,innerHeight:800,requestAnimationFrame:fn=>setTimeout(fn,0),cancelAnimationFrame:clearTimeout};
let current={schemaVersion:1,revision:0,layouts:{}},writes=0,reads=0,metricReads=0,error=0,hold=null;const photos=new Map();let photoReads=0;
const response=(body,status=200)=>({ok:status===200,status,redirected:false,headers:{get:()=> 'application/json'},json:async()=>body});
const fetch=async(url,opts)=>{if(url.includes('/photos/')){photoReads++;assert.equal(opts.headers['X-Aurora-Scope'],scope);const blob=photos.get(url.split('/').at(-1));return {ok:!!blob,status:blob?200:404,headers:{get:()=> 'image/jpeg'},blob:async()=>blob};}reads++;if(hold)return hold.promise;return response(current);};
const today='marcaciones-hoy',budget='marcaciones-presupuesto-semanal',progress='marcaciones-cumplimiento-semanal';
const trend='restauraciones-tendencia-7d',states='restauraciones-por-estado',kinds='restauraciones-por-tipo';
const sales="marcaciones-ventas-semana",remaining="marcaciones-meta-pendiente",comparison="marcaciones-comparativa-semanal";
const commercial=type=>[sales,remaining,comparison].includes(type);
const chartSeries=type=>type===sales?[13,14,15,16,18].map((d,i)=>({label:"2026-12-"+d,count:[20000,30000,40000,50000,40000][i]})):type===comparison?[{label:"Actual",count:180000,registeredDays:5},{label:"Anterior",count:140000,registeredDays:4}]:type===trend?Array.from({length:7},(_,i)=>({label:'2026-12-'+String(i+12),count:i===0?1:7})):type===states?[{label:'En taller',count:32},{label:'Entregado',count:10}]:type===kinds?[{label:'Cambio de herraje',count:30},{label:'Costura',count:12}]:null;
const value=type=>({typeId:type,state:'ready',...(chartSeries(type)?{series:chartSeries(type)}:{}),...(type==='restauraciones-recientes'?{rows:[{id:123,suffix:'1234',state:'En taller',date:'2026-12-18'}]}:{}),value:type===sales||type===comparison?180000:type===remaining?0:type===trend?43:type==='restauraciones-recientes'?1:type===today?4:type===budget?150000:type===progress?120:42,reason:null,from:type===trend?'2026-12-12':type===today||type.startsWith('restauraciones-')&&!['restauraciones-creadas-semana','restauraciones-entregadas-semana'].includes(type)?'2026-12-18':'2026-12-13',through:commercial(type)||type===today||type.startsWith('restauraciones-')?'2026-12-18':'2026-12-19',registeredDays:type===progress||commercial(type)?5:null});
window.AuroraShield={request:async(url,opts)=>{
 if(url.endsWith('/widgets/read')){metricReads++;return response({values:opts.body.getAll('types').map(value)});}
 writes++;if(error){const s=error;error=0;return response(null,s);}
 const b=JSON.parse(opts.body instanceof FormData?opts.body.get("layout"):opts.body);
 if(opts.body instanceof FormData)for(const [id,file] of opts.body)if(id!=="layout")photos.set(id,new Blob([await file.arrayBuffer()],{type:"image/jpeg"}));assert.equal(b.baseRevision,current.revision);const revision=current.revision+1;
 current={schemaVersion:1,revision,layouts:{...Object.fromEntries(Object.entries(current.layouts).map(([k,v])=>[k,{...v,baseRevision:revision}])),[b.candidate.surfaceId]:{...b.candidate,baseRevision:revision}}};
 if(b.shortcuts!==undefined){if(b.shortcuts.length)current.layouts['home-shortcuts']={schemaVersion:1,surfaceId:'home-shortcuts',baseRevision:revision,viewportClass:'desktop',placements:b.shortcuts.map((p,x)=>({instanceId:p.instanceId,sectionType:p.target,x,y:0,w:1,h:1}))};else delete current.layouts['home-shortcuts'];}
 if(b.favorites!==undefined)current.layouts['home-favorites']={schemaVersion:1,surfaceId:'home-favorites',baseRevision:revision,viewportClass:'desktop',placements:b.favorites.map((t,x)=>({instanceId:t,sectionType:t,x,y:0,w:1,h:1}))};
 for(const id of photos.keys())if(!b.candidate.placements.some(p=>p.instanceId===id))photos.delete(id);
 return response(current);
}};
let auto=null;const run=f=>new Function('window','document','fetch','location','setInterval','clearInterval',fs.readFileSync(path.join(dir,f),'utf8'))(window,doc,fetch,{origin:'http://local'},fn=>{auto=fn;return 1;},()=>{auto=null;});
for(const f of ['aurora-layout-model.js','aurora-layout-placement.js','aurora-layout-editor.js','aurora-widget-catalog.js','aurora-layout-preferences.js','aurora-widget-reader.js','aurora-home-widgets.js','aurora-home-photos.js','aurora-home-motion.js'])run(f);
const W=window.AuroraHomeWidgets,M=window.AuroraLayoutModel,C=window.AuroraWidgetCatalog;
check(W.fitted(W.empty(0))&&W.empty(0).placements.length===0,'empty canonical');
check(W.categories.flatMap(c=>c.types).length===22,'reviewed categories');
const id=i=>'w-00000000-0000-4000-8000-'+String(i).padStart(12,'0');
for(const desc of C.descriptors)for(const size of desc.dimensionConstraints.allowedShapes){
 const p=W.findSlot(W.empty(0),desc.typeId,size.w,size.h,id(1));check(!!p,'all allowed gallery forms');
 const info=W.info(p,value(desc.typeId));check(info.state==='ready'&&info.value!=='—','real DTO render');
 const preview=W.info(p,value(desc.typeId),{preview:true});check(preview.state==='preview'&&preview.value==='—','no business data in preview');
}
const a={sectionType:today,w:1,h:1},b={...a,w:2},p={sectionType:progress,w:3,h:2};
check(W.info(a,value(today)).details.length<W.info(b,value(today)).details.length,'more information wider');
check(W.info(p,value(progress)).details.length>W.info({...p,w:2,h:1},value(progress)).details.length,'larger compliance more detail');
check(W.info(p,value(progress)).progress===100&&W.info(p,value(progress)).value.includes('120'),'bar clamped but metric remains true');
check(W.info({sectionType:states,w:2,h:1},value(states)).chart.compact,'compact chart');
check(!W.info({sectionType:states,w:2,h:2},value(states)).chart.compact,'large chart includes labels');
check(W.info({sectionType:states,w:3,h:2},value(states)).chart.expanded,'widest category chart includes proportions');
check(W.info({sectionType:trend,w:3,h:2},value(trend)).details.some(s=>s.includes('Promedio diario')),'widest daily chart shows daily average');
check(W.info({sectionType:trend,w:3,h:2},value(trend),{preview:true}).chart.points.length===0,'preview never uses real points');
check(W.info(a,null).value==='—'&&W.info(a,null).state==='unavailable','missing not zero');
check(W.findSlot(W.empty(0),today,3,2,id(1))===null,'unknown form rejected');
let full=W.empty(0);for(let i=0;i<32;i++){const cell=W.findSlot(full,today,1,1,id(i));check(!!cell,'occupy cell');full={...full,placements:[...full.placements,cell]};}
check(W.findSlot(full,today,1,1,id(99))===null,'full board cannot overwrite');
check(!W.fitted({...W.empty(0),placements:[{...W.findSlot(W.empty(0),today,1,1,id(1)),x:15}]}),'large legacy geometry adapts');
check(/^w-[0-9a-f-]{36}$/.test(W.instanceId(require('node:crypto').webcrypto)),'secure opaque ID');
check(W.instanceId(null)===null,'no insecure fallback');
const legacy={...W.empty(0),placements:[{...W.findSlot(W.empty(0),today,1,1,id(1)),x:12}]};
check(window.AuroraLayoutPreferences.validateSnapshot({schemaVersion:1,revision:0,layouts:{'home-workspace':legacy}})!==null,'legacy can be read without corruption');

const tick=()=>new Promise(r=>setImmediate(r)),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const find=q=>d.querySelector(q);
async function open(){launch.click();await tick();}
async function close(){find('[data-hws-close]').click();await tick();}
function choose(cat,kind=0,size=0){opts.querySelectorAll('.hws-category-choice')[cat].click();opts.querySelectorAll('.hws-gallery-item')[kind].click();opts.querySelectorAll('.hws-preview-choice')[size].click();}
run('aurora-home-workspace.js');
(async()=>{
 const testClient=window.AuroraLayoutPreferences.createClient({base:'/asuras',identity:()=>({scope,account}),request:async()=>response({schemaVersion:1,revision:0,layouts:{}})});
 await testClient.load();check((await testClient.save(legacy)).code==='invalid-candidate','new Home write must fit board');testClient.close();
 newsOpening=true;await open();check(!d.open&&reads===0&&!lock.has('hws-home-lock'),'news transition blocks Home before any reads');newsOpening=false;
 await open();await sleep(5);check(d.open&&reads===1&&grid.children[0].className==='hws-empty'&&metricReads===0,'real empty home read only preferences');check(d.dataset.blur==='none','empty Home no backdrop blur');check(lock.has('hws-home-lock'),'page scroll locked');
 check(find('.ale-edit').textContent==='Editar'&&find('[data-hws-toolbar]').querySelector('.ale-edit')===find('.ale-edit'),'single compact toolbar');find('.ale-edit').click();check(grid.hidden&&find('[data-hws-add]').hidden===false,'edit reveals gallery button');check(find('.ale-apply').textContent==='Guardar'&&find('[data-hws-replace]').hidden,'save and contextual actions');
 find('[data-hws-add]').click();check(gallery.open&&opts.querySelectorAll('.hws-category-choice').length===4,'gallery starts at categories');opts.querySelectorAll('.hws-category-choice')[1].click();check(opts.querySelectorAll('.hws-gallery-item').length===3,'category lists widget types before sizes');opts.querySelectorAll('.hws-gallery-item')[0].click();check(opts.querySelectorAll('.hws-preview-choice').length===2,'only selected widget sizes');
 opts.querySelector('.hws-preview-choice').click();check(!gallery.open&&find('.ale-board').children.length===1&&writes===0,'draft add no persistence');
 check(window.AuroraConfirm.dirty(),'draft guard');agree=false;await close();check(d.open,'declined dirty close');d.fire('pointerdown',{target:find('.ale-board')});d.fire('click',{target:find('.ale-board')});await tick();check(d.open,'dirty gap respects confirmation');agree=true;
 find('.ale-cancel').click();check(!grid.hidden&&writes===0&&grid.children[0].className==='hws-empty','cancel recovers empty');
 find('.ale-edit').click();find('[data-hws-add]').click();choose(1,0,1);
 find('.ale-apply').click();await tick();await sleep(20);
 check(writes===1&&current.layouts['home-workspace'].placements.length===1&&!grid.hidden,'confirmed save');check(layoutEvents===1,'only confirmed Home write notifies sibling views');
 check(metricReads===1&&grid.querySelector('.hws-value').textContent==='4','live reader not fabricated');check(d.dataset.blur==='local'&&d.dataset.quarters==='1','two cells occupy one quarter');check(grid.querySelector('.hws-widget').style.gridColumn==='7 / span 2','right-anchored visual geometry');check(typeof auto==='function','automatic refresh scheduled');doc.hidden=true;auto();await tick();check(metricReads===1,'hidden tab skips read');const stableCard=grid.querySelector('.hws-widget');doc.hidden=false;auto();await sleep(900);check(grid.querySelector('.hws-widget')===stableCard,'same metrics keep existing card across refresh');check(metricReads===2&&grid.querySelector('.hws-value').textContent==='4','automatic read refreshes visible Home');
 const prior=JSON.stringify(current);await close();check(!d.open&&!grid.children.length&&!launch.attrs['aria-expanded'].includes('true')&&!auto&&!lock.has('hws-home-lock'),'close clears rendered private data and interval');
 await open();check(grid.querySelector('.hws-widget')&&reads===2,'persisted layout reopens');
 find('.ale-edit').click();check(!!find('.ale-visual')&&!!find('.ale-board').querySelector('.hws-value'),'actual widget in edit mode');check(!find('.ale-remove')&&find('[data-hws-replace]').hidden,'remove absent from control bar and no contextual actions before selection');
 const quick=find('.ale-quick-remove');check(quick&&quick.attrs['aria-label']==='Quitar Marcaciones de hoy','quick remove is accessible and does not need selection');
 quick.click();check(window.AuroraConfirm.dirty()&&find('.ale-board').children.length===0,'reduced motion remove draft immediate');
 find('.ale-cancel').click();check(JSON.stringify(current)===prior&&grid.querySelector('.hws-widget'),'cancel restores quick removed widget');
 find('.ale-edit').click();const removing=find('.ale-card');let popFrames=null,finishPop;
 removing.animate=(frames,opts)=>{popFrames=frames;check(opts.duration===180,'short pop duration');return {finished:new Promise(resolve=>finishPop=resolve),cancel(){}};};
 reduced=false;find('.ale-quick-remove').focus();find('.ale-quick-remove').click();
 check(popFrames?.length===3&&popFrames[1].transform==='scale(1.045)'&&popFrames[2].transform==='scale(.64)','pop before shrink');
 check(removing.dataset.exiting==='true'&&removing.inert&&removing.attrs['aria-hidden']==='true'&&window.AuroraConfirm.dirty(),'exit visual inert with draft removed');
 check(doc.activeElement===find('.ale-apply'),'keyboard focus returns to save');
 finishPop();await tick();check(find('.ale-board').children.length===0,'pop removes visual');
 find('.ale-cancel').click();check(grid.querySelector('.hws-widget')&&JSON.stringify(current)===prior,'cancel after pop restores widget');
 find('.ale-edit').click();const pendingExit=find('.ale-card');pendingExit.animate=()=>({finished:new Promise(()=>{}),cancel(){}});
 find('.ale-quick-remove').click();find('.ale-cancel').click();check(!pendingExit.parentNode&&grid.querySelector('.hws-widget'),'cancel during pop clears visual immediately');
 find('.ale-edit').click();const applyingExit=find('.ale-card');applyingExit.animate=()=>({finished:new Promise(()=>{}),cancel(){}});
 find('.ale-quick-remove').click();
 error=409;find('.ale-apply').click();await tick();check(!applyingExit.parentNode,'save during pop disposes visual');reduced=true;
 check(JSON.stringify(current)===prior&&find('[data-hws-status]').textContent.includes('Otra sesión')&&!find('.ale-edit'),'conflict preserves confirmed and forces reload');
 find('[data-hws-retry]').click();await tick();check(!!find('.ale-edit'),'explicit reload');
 await close();allowed=false;await open();find('.ale-edit').click();find('[data-hws-add]').click();
 check(gallery.open&&opts.querySelectorAll('.hws-category-choice').length===1,'personal images remain available without Marcaciones');gallery.close();find('.ale-cancel').click();
 check(grid.querySelector('.hws-value').textContent==='—','no data without authorized menu');await close();
 allowed=true;await open();find('.ale-edit').click();find('[data-hws-add]').click();
 const search=opts.querySelector('.hws-gallery-search');search.value='imagen';search.fire('input');check(opts.querySelectorAll('.hws-gallery-item').filter(x=>!x.hidden).length===1,'gallery search');
 opts.querySelector('.hws-gallery-item').click();check(opts.querySelectorAll('.hws-preview-choice').length===6,'gallery exposes all six photo formats');check(opts.querySelectorAll('.hws-size-label').some(el=>el.textContent.includes('4 × 1')),'banner visible in gallery');opts.querySelector('.hws-preview-choice').click();
 const input=opts.querySelector('.hws-photo-input'),jpeg=new Blob(['synthetic-photo'],{type:'image/jpeg'});
 input.files=[jpeg];input.fire('change');const preview=opts.querySelector('.hws-photo-image');preview.fire('load');
 const checkbox=opts.querySelector('.hws-photo-consent').children[0],confirm=opts.children.at(-1);
 check(confirm.disabled,'image acknowledgement required');checkbox.checked=true;checkbox.fire('change');confirm.click();
 check(window.AuroraConfirm.dirty()&&photos.size===0,'image draft not uploaded');check(!!find('.ale-board').querySelector('.hws-photo-image'),'draft image rendered in editor');
 find('.ale-cancel').click();check(photos.size===0,'cancel image draft');
 find('.ale-edit').click();find('[data-hws-add]').click();choose(3,0,0);
 let input2=opts.querySelector('.hws-photo-input');input2.files=[jpeg];input2.fire('change');opts.querySelector('.hws-photo-image').fire('load');
 let accept2=opts.querySelector('.hws-photo-consent').children[0];accept2.checked=true;accept2.fire('change');opts.children.at(-1).click();
 find('.ale-apply').click();await tick();await tick();
 check(photos.size===1&&grid.querySelector('.hws-photo-image')&&photoReads>0,'multipart save and private photo read');
 const photoId=[...photos.keys()][0];check(!JSON.stringify(current).includes('synthetic-photo'),'no image bytes in layout');
 find('.ale-edit').click();const selection=find('.ale-selection');selection.value=photoId;selection.fire('change');
 check(!find('[data-hws-replace]').hidden,'only selected photo exposes replace');find('[data-hws-replace]').click();check(gallery.open&&opts.querySelector('.hws-photo-input'),'replace selected image');
 let input3=opts.querySelector('.hws-photo-input');input3.files=[new Blob(['replacement'],{type:'image/png'})];input3.fire('change');opts.querySelector('.hws-photo-image').fire('load');
 let accept3=opts.querySelector('.hws-photo-consent').children[0];accept3.checked=true;accept3.fire('change');opts.children.at(-1).click();
 check(window.AuroraConfirm.dirty(),'replacement only is dirty');find('.ale-apply').click();await tick();await tick();
 check(await photos.get(photoId).text()==='replacement','replace without geometry change');
 find('.ale-edit').click();const photoCard=find('.ale-board').querySelectorAll('.ale-card').find(c=>c.querySelector('.hws-photo-image'));check(photoCard.querySelector('.ale-quick-remove'),'photo has its own quick button');photoCard.querySelector('.ale-quick-remove').click();find('.ale-apply').click();await tick();
 check(photos.size===0,'remove confirmed photo');reduced=false;find('[data-hws-close]').click();await tick();check(d.open&&d.dataset.closing==='true'&&panel.inert,'exit retains native modal until animation finishes');launch.click();await sleep(240);check(!d.open&&!panel.inert&&!bar.inert&&d.dataset.quarters==='0','exit cleans geometry and blocks rapid reopen');reduced=true;
 await open();find('.ale-edit').click();find('[data-hws-add]').click();reduced=false;gallery.querySelector('[data-hws-gallery-close]').click();check(gallery.open&&gallery.dataset.closing==='true','gallery stays modal while exiting');await sleep(200);check(!gallery.open&&gallery.dataset.closing==='false','gallery fades and closes');reduced=true;find('[data-hws-add]').click();choose(0,0,0);find('.ale-apply').click();await tick();await tick();
 check(grid.querySelector('.hws-shortcut-link')?.href==='http://local/asuras/restauraciones','restoration shortcut uses reviewed menu destination');check(current.layouts['home-workspace'].placements.some(p=>p.sectionType==='restauraciones-acceso'),'shortcut persists by account');
 await close();allowed=false;await open();check(!grid.querySelector('.hws-shortcut-link'),'no link when menu permission absent');await close();allowed=true;
 // Compact projection: real device sizes, full candidate, same canonical data.
 const full=Array.from({length:32},(_,i)=>({instanceId:id(i+100),sectionType:today,x:i%8,y:Math.floor(i/8),w:1,h:1}));
 const original=JSON.stringify(full);
 for(const [width,height] of [[375,660],[780,220],[768,950],[1024,590],[1280,700]]){
   const g=W.viewport(width,height,8),pages=W.project(full,g),all=pages.flatMap(p=>p.placements);
   check(all.length===32&&new Set(all.map(p=>p.instanceId)).size===32,'every widget visible once '+width);
   check(g.unit*g.columns+(g.columns-1)*8<=width&&g.unit*g.rows+(g.rows-1)*8<=height,'square fits '+width);
   for(const page of pages){
     const occupied=new Set();
     for(const p of page.placements)for(let y=p.y;y<p.y+p.h;y++)for(let x=p.x;x<p.x+p.w;x++){
       const key=x+','+y;check(x<g.columns&&y<g.rows&&!occupied.has(key),'projection no overlap '+width);occupied.add(key);
     }
   }
 }
 check(JSON.stringify(full)===original,'projection never rewrites layout');
 const dense=W.viewport(375,660,8,true);check(dense.columns===3&&dense.unit>=104&&dense.unit<=125,'portrait density three readable columns');
 check(W.project(full,dense).length<=3,'full desktop board uses fewer mobile pages');
 check(W.galleryCategories([]).every(c=>c.id!=='favoritos'),'favorites hidden when empty');
 check(W.galleryCategories([today]).at(-1).types[0]===today,'favorite preset uses reviewed widget');
 check(!window.AuroraLayoutPreferences.validFavorites([today,today])&&!window.AuroraLayoutPreferences.validFavorites(['https://evil.test']),'favorite allowlist');

 const shapes=P=>P.dimensionConstraints.allowedShapes.map(({w,h})=>w+'x'+h);
 check(shapes(W.get(W.PHOTO)).join(',')==='1x1,2x1,3x1,4x1,1x2,2x2','all photo shapes in catalogue');
 const photoPlacement={instanceId:id(200),sectionType:W.PHOTO,x:0,y:0,w:1,h:1};
 let banner={...W.empty(0),placements:[photoPlacement]};
 for(let w=2;w<=4;w++){const result=window.AuroraLayoutPlacement.propose(W.surface,W.grid,banner,{kind:'resize',instanceId:photoPlacement.instanceId,w,h:1});check(result.ok,'continuous banner resize '+w);banner=result.value.candidate;}
 check(W.fitted(banner)&&banner.placements[0].w===4,'banner is a valid saved geometry');
 check(!W.fitted({...banner,placements:[{...banner.placements[0],x:5}]}),'banner cannot overflow');
 for(const [width,height,touch] of [[375,660,true],[780,220,true],[768,950,true],[1024,590,true],[1280,700,false]]){
   const g=W.viewport(width,height,8,touch),pages=W.project(banner.placements,g),p=pages[0].placements[0],box=W.rect(p,g);
   check(box.width>0&&box.height>0&&box.right+box.width<=width&&box.top+box.height<=height,'physical banner box fits '+width);
   check(box.width===p.w*g.unit+(p.w-1)*g.gap&&box.height===p.h*g.unit+(p.h-1)*g.gap,'physical pixel geometry '+width);
   check(touch===g.compact,'touch presentation is independent '+width);
 }

 const oldWidths=[window.innerWidth,window.innerHeight];window.innerWidth=375;window.innerHeight=660;
 const unchanged=JSON.stringify(current),writeCount=writes;
 await open();await sleep(5);check(d.dataset.compact==='true'&&Number(d.style['--hws-cols'])<=4,'phone chooses compact tracks');
 const readCard=grid.querySelector('.hws-widget');
 check(parseFloat(readCard.style.width)>=100&&parseFloat(readCard.style.height)>=100,'phone read has explicit readable dimensions');
 find('.ale-edit').click();check(find('.ale-board').dataset.projected==='true','phone editor projects same candidate');
 const editCard=find('.ale-card');check(editCard.style.width===readCard.style.width&&editCard.style.height===readCard.style.height,'editor/read share explicit pixel dimensions');
 find('.ale-move').click();check(find('.ale-card')===editCard,'selection preserves existing editor node');
 find('.ale-move').click();find('.ale-resize').click();check(find('.ale-settings').open,'phone resize exposes adjustment controls');
 const touchBoard=find('.ale-board'),touchMove=find('.ale-move'),touchEvent=(x,y)=>({pointerId:89,button:0,clientX:x,clientY:y,preventDefault(){},stopPropagation(){}});
 touchMove.fire('pointerdown',touchEvent(100,100));check(touchBoard.hasPointerCapture(89)&&find('.ale-apply').disabled,'compact direct gesture captures and guards save');check(find('.ale-quick-remove').disabled,'quick removal guarded during gesture');
 touchBoard.fire('pointermove',touchEvent(110,115));check(find('.ale-card').style.transform.includes('translate'),'compact continuous pointer motion');
 touchBoard.fire('pointercancel',touchEvent(110,115));check(!touchBoard.hasPointerCapture(89)&&!find('.ale-apply').disabled,'compact cancellation releases capture');
 window.innerWidth=780;window.innerHeight=220;window.fire('resize');await sleep(10);
 check(d.dataset.compact==='true'&&Number(d.style['--hws-rows'])<=2,'landscape reprojects without dropping editor');
 find('.ale-cancel').click();check(JSON.stringify(current)===unchanged&&writes===writeCount,'orientation and cancel do not write');
 await close();[window.innerWidth,window.innerHeight]=oldWidths;
 check(launch.style['--hws-launch-top']==='84px','Home launch below measured navbar');
 navBottom=46;window.fire('resize');check(launch.style['--hws-launch-top']==='54px','landscape navbar position recomputed');
 await open();await sleep(900);check(d.dataset.stage==='ready','initial panel revealed after readings');
 find('.ale-edit').click();find('[data-hws-add]').click();choose(0,2,0);find('[data-hws-add]').click();choose(0,3,0);find('[data-hws-add]').click();choose(2,2,1);find('[data-hws-add]').click();choose(0,4,1);find('[data-hws-add]').click();choose(0,5,0);
 find('[data-hws-add]').click();choose(0,6,0);find('[data-hws-add]').click();choose(1,2,0);
 clientsAllowed=true;find('[data-hws-add]').click();choose(4,0,0);
 find('.ale-apply').click();await tick();await sleep(900);
 check(grid.querySelectorAll('.hws-widget-title').some(p=>p.textContent==='Entregas de la semana'),'weekly delivery widget rendered');
 check(grid.querySelectorAll('.hws-shortcut-link').some(a=>a.href==='http://local/asuras/marcaciones'),'marking shortcut uses authorized route');
 check(grid.querySelectorAll('.hws-shortcut-link').some(a=>a.href==='http://local/asuras/clientes'),'client shortcut uses authorized route');
 check(current.layouts['home-workspace'].placements.some(p=>p.sectionType==='restauraciones-pendientes'),'new pending widget persists');
 check(grid.querySelectorAll('.hws-widget-title').some(p=>p.textContent==='Restauraciones pendientes'),'new pending displayed');
 check(grid.querySelectorAll('.hws-shortcut-link').some(a=>a.href==='http://local/asuras/restauraciones/alertas'),'alert widget opens authorized alerts route');
 check(grid.querySelector('.hws-progress')?.value===42,'completion visual from real read DTO');
 check(current.layouts['home-workspace'].placements.some(p=>p.sectionType==='restauraciones-recientes'),'recent widget persists');
 check(current.layouts['home-workspace'].placements.some(p=>p.sectionType==='restauraciones-entregadas-hoy'),'delivered widget persists');
 check(grid.querySelectorAll('.hws-recent-row').some(a=>a.href==='http://local/asuras/restauraciones/123'),'recent row links to authorized detail');
 check(grid.querySelector('.hws-recent-spv')?.textContent==='•••• 1234','recent row masks SPV');
 // Favorites survive removing a widget because the collection is stored separately.
 find('.ale-edit').click();find('[data-hws-add]').click();opts.querySelectorAll('.hws-category-choice')[1].click();opts.querySelectorAll('.hws-gallery-item')[0].click();
 find('.hws-favorite-toggle').click();check(window.AuroraConfirm.dirty(),'favorite-only draft dirty');
 gallery.close();find('.ale-cancel').click();check(!current.layouts['home-favorites'],'cancel favorite does not persist');
 find('.ale-edit').click();find('[data-hws-add]').click();opts.querySelectorAll('.hws-category-choice')[1].click();opts.querySelectorAll('.hws-gallery-item')[0].click();find('.hws-favorite-toggle').click();
 gallery.close();find('.ale-apply').click();await tick();await tick();
 check(current.layouts['home-favorites'].placements[0].sectionType===today,'favorite-only save persists reviewed preset');
 await close();clientsAllowed=false;await open();check(!grid.querySelectorAll('.hws-shortcut-link').some(a=>a.href==='http://local/asuras/clientes'),'client shortcut unavailable after permission loss');find('.ale-edit').click();find('[data-hws-add]').click();
 check(opts.querySelectorAll('.hws-category-choice').at(-1).children[0].textContent==='Favoritos','favorite gallery after reopening');
 opts.querySelectorAll('.hws-category-choice').at(-1).click();opts.querySelectorAll('.hws-gallery-item')[0].click();find('.hws-favorite-toggle').click();
 check(!opts.querySelectorAll('.hws-category-choice').some(c=>c.children[0].textContent==='Favoritos'),'empty favorite category hides immediately');
 gallery.close();find('.ale-apply').click();await tick();await tick();check(current.layouts['home-favorites'].placements.length===0,'remove favorite persists without removing Home widgets');
 await close();
 // An entire desktop board is accessible through visible mobile pages, without writing.
 const saved=current,oldW=window.innerWidth,oldH=window.innerHeight;
 current={...current,layouts:{...current.layouts,'home-workspace':{...W.empty(current.revision),placements:full}}};
 window.innerWidth=375;window.innerHeight=660;const countWrites=writes;await open();
 let visible=0,steps=0;const nextPage=find('[data-hws-next]'),pageText=find('[data-hws-page]');
 check(!pageText.hidden&&pageText.textContent.startsWith('1 /'),'mobile page count visible');
 do{visible+=grid.querySelectorAll('.hws-widget').length;steps++;if(nextPage.disabled)break;nextPage.click();await tick();}while(steps<10);
 check(visible===32&&steps<=3&&nextPage.disabled,'all desktop widgets accessible on mobile pages');
 check(writes===countWrites,'mobile browsing does not write');
 await close();current=saved;window.innerWidth=oldW;window.innerHeight=oldH;
 // Open an empty board and add all three actual chart formats through the gallery.
 const savedBeforeCharts=current;current={...current,layouts:{...current.layouts,'home-workspace':W.empty(current.revision)}};
 await open();find('.ale-edit').click();find('[data-hws-add]').click();opts.querySelectorAll('.hws-category-choice')[2].click();opts.querySelectorAll('.hws-gallery-item')[3].click();
 check(opts.querySelectorAll('.hws-chart-preview').length===3,'three safe chart previews');
 opts.querySelectorAll('.hws-preview-choice')[1].click();
 find('[data-hws-add]').click();choose(2,4,1);find('[data-hws-add]').click();choose(2,5,1);
 find('.ale-apply').click();await tick();await sleep(900);
 check(grid.querySelectorAll('.hws-chart').length===3,'all charts rendered from data');
 check(grid.querySelectorAll('.hws-chart-categories').length===2,'category graphs rendered');
 check(grid.querySelectorAll('.hws-chart-columns').length===1,'daily chart rendered');
 check(grid.querySelectorAll('.hws-chart-count').some(n=>n.textContent==='32'),'chart count displayed');
 check(grid.querySelectorAll('.hws-chart').some(n=>n.attrs['aria-label'].includes('En taller, 32')),'chart accessible description');
 check(current.layouts['home-workspace'].placements.length===3,'chart formats persisted');
 await close();await open();await sleep(900);check(grid.querySelectorAll('.hws-chart').length===3,'chart widgets visible after reload');
 await close();window.innerWidth=780;window.innerHeight=190;const chartWrites=writes;await open();await sleep(900);
 check(grid.querySelectorAll('.hws-chart-compact').length>0,'short landscape projects charts to compact');
 let mobileCount=0;
 for(let step=0;step<5;step++){mobileCount+=grid.querySelectorAll('.hws-chart').length;if(find('[data-hws-next]').disabled)break;find('[data-hws-next]').click();await tick();}
 check(mobileCount===3&&writes===chartWrites,'all projected charts accessible without layout writes');
 await close();window.innerWidth=oldW;window.innerHeight=oldH;current=savedBeforeCharts;
 current={...current,layouts:{...current.layouts,'home-workspace':W.empty(current.revision)}};
 await open();find('.ale-edit').click();find('[data-hws-add]').click();choose(2,6,1);
 find('[data-hws-add]').click();choose(2,7,1);find('[data-hws-add]').click();choose(2,8,1);
 find('.ale-apply').click();await tick();await sleep(900);
 check(grid.querySelectorAll('.hws-chart').length===2,'commercial graphs rendered');
 check(grid.querySelectorAll('.hws-chart').some(n=>n.attrs['aria-label'].includes('Sin registro')),'missing day accessible');
 check(grid.querySelectorAll('.hws-detail').some(n=>n.textContent==='Meta alcanzada'),'remaining zero is attained');
 check(grid.querySelectorAll('.hws-detail').some(n=>n.textContent.includes('anterior 4/6')),'comparison coverage visible');
 check(current.layouts['home-workspace'].placements.length===3,'commercial widgets persisted');
 check(window.AuroraLayoutPreferences.validFavorites([sales,remaining,comparison]),'commercial favorites permitted');
 await close();current=savedBeforeCharts;
 // Custom shortcut creation and replacement run through the same editor transaction.
 run('aurora-navigation-registry.js');
 let selectAccess=null;
 window.AuroraGlobalSearch={openSelector(home,fn){assert.equal(home,d);selectAccess=fn;return true;},closeSelector(){selectAccess=null;}};
 current={...current,layouts:{...current.layouts,'home-workspace':W.empty(current.revision)}};
 await open();find('.ale-edit').click();find('[data-hws-add]').click();choose(3,1,0);
 check(!gallery.open&&!!selectAccess&&find('.ale-board').children.length===0,'new access waits for actual selection');
 selectAccess('record:restauracion-detalle:42:2790');selectAccess=null;
 check(find('.ale-board').children.length===1&&find('.hws-widget-title').textContent==='SPV · 2790','selected SPV shown in draft');
 find('.ale-apply').click();await tick();await tick();
 const customId=current.layouts['home-workspace'].placements[0].instanceId;
 check(current.layouts['home-shortcuts'].placements[0].sectionType==='record:restauracion-detalle:42:2790','shortcut saved alongside geometry');
 check(grid.querySelector('.hws-shortcut-link').href==='/asuras/restauraciones/42','typed route resolved');
 await close();await open();find('.ale-edit').click();let sel=find('.ale-selection');sel.value=customId;sel.fire('change');
 check(find('[data-hws-replace]').textContent==='Cambiar acceso'&&!find('[data-hws-replace]').hidden,'contextual replace shown');
 find('[data-hws-replace]').click();selectAccess('nav:marcaciones');selectAccess=null;
 check(window.AuroraConfirm.dirty(),'target-only edit is dirty');
 find('.ale-cancel').click();check(grid.querySelector('.hws-widget-title').textContent==='SPV · 2790','cancel keeps prior target');
 find('.ale-edit').click();sel=find('.ale-selection');sel.value=customId;sel.fire('change');find('[data-hws-replace]').click();selectAccess('nav:marcaciones');selectAccess=null;
 find('.ale-apply').click();await tick();await tick();
 check(current.layouts['home-workspace'].placements[0].instanceId===customId&&current.layouts['home-shortcuts'].placements[0].sectionType==='nav:marcaciones','replacement preserves instance');
 check(grid.querySelector('.hws-widget-title').textContent==='Marcaciones','replacement updates display');
 await close();await open();check(grid.querySelector('.hws-shortcut-link').href==='/asuras/marcaciones','reload target');
 allowed=false;await close();await open();check(!grid.querySelector('.hws-shortcut-link'),'revoked menu destination not navigable');allowed=true;
 find('.ale-edit').click();find('.ale-quick-remove').click();find('.ale-apply').click();await tick();await tick();check(!current.layouts['home-shortcuts'],'removal deletes binding');
 await close();current=savedBeforeCharts;
 let resolve;hold={promise:new Promise(r=>resolve=r)};await open();check(d.dataset.stage==='loading','slow initial layout remains staged');
 revoked=true;doc.fire('aurora:layout-session-revoked');resolve(response(current));await tick();
 check(!d.open&&!grid.children.length&&!find('.ale-edit'),'revocation clears and ignores late layout');
 const header=fs.readFileSync(path.join(dir,'../../templates/fragments/header.html'),'utf8'),css=fs.readFileSync(path.join(dir,'../css/aurora-home-workspace.css'),'utf8');
 check(header.includes('class="hws-leading"')&&header.includes('class="hws-context"')&&header.includes('class="hws-pagination"'),'control bar separates permanent and contextual slots');
 check(css.includes('height:42px;min-height:42px;display:grid')&&css.includes('height:72px;min-height:72px;grid-template-columns'),'stable desktop and phone bar dimensions declared');
 const head=fs.readFileSync(path.join(dir,'../../templates/fragments/head.html'),'utf8');
 for(const f of ['aurora-widget-reader','aurora-home-widgets','aurora-home-photos','aurora-home-motion','aurora-home-workspace'])check(head.includes('th:if="${auroraGlassBeta}" th:src="@{/js/'+f+'.js}"'),'beta dependency gate');
 console.log(n+' comprobaciones Aurora Home Workspace P5 correctas (DOM/HTTP simulados).');
})().catch(e=>{console.error(e);process.exitCode=1;});
