/* P3: real P1/P2/P3 modules; pure controller + simulated DOM/pointer adapter. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.join(__dirname,'../asurasCol/src/main/resources/static/js'),window={};
let n=0;
const check=(v,msg)=>{assert.ok(v,msg);n++;};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),ok=(r,msg)=>{check(r.ok,msg+': '+JSON.stringify(r.error));return r.value;};
const bad=(r,code)=>check(!r.ok&&r.error.code===code,'expected '+code+': '+JSON.stringify(r));
for(const file of ['aurora-layout-model.js','aurora-layout-placement.js','aurora-layout-editor.js'])new Function('window',fs.readFileSync(path.join(dir,file),'utf8'))(window);
const M=window.AuroraLayoutModel,A=window.AuroraLayoutEditor;
const section=(id,extra={})=>({id,summaryRenderer:id+'-summary',fullRenderer:id+'-full',minW:1,minH:1,maxW:5,maxH:5,minInstances:0,maxInstances:null,...extra});
const surface={id:'sample',schemaVersion:1,placementPolicy:'bounded',sections:[section('widget'),section('required',{minInstances:1,maxInstances:1})]};
const grid={columns:5,rows:4},cell=(instanceId,x,y,w=1,h=1,sectionType='widget')=>({instanceId,sectionType,x,y,w,h});
const base={schemaVersion:1,surfaceId:'sample',baseRevision:12,viewportClass:'desktop',placements:[cell('a',0,0),cell('b',1,0),cell('c',4,3,1,1,'required')]};
const snap=JSON.stringify(base),at=(c,id)=>c.placements.find(p=>p.instanceId===id);
check(A.version===1&&Object.isFrozen(A),'versioned editor');
const s=ok(A.createSession(surface,grid,base),'session');
check(s.state().phase==='idle'&&!s.state().dirty&&equal(s.state().base,base),'immutable base');
check(Object.isFrozen(s.state().base)&&Object.isFrozen(s.state().base.placements),'base frozen');
bad(s.preview(1,0),'no-gesture');bad(s.start('move','a'),'editor-not-ready');bad(s.apply(),'editor-not-ready');
ok(s.open(),'open');bad(s.open(),'editor-not-idle');bad(s.start('rotate','a'),'invalid-gesture');bad(s.start('move','ghost'),'unknown-instance');
ok(s.start('move','a'),'start move');bad(s.start('resize','a'),'editor-not-ready');bad(s.apply(),'editor-not-ready');bad(s.perform({kind:'remove',instanceId:'b'}),'editor-not-ready');
let r=ok(s.preview(1,0),'collision preview');check(r.strategy==='local-reflow'&&at(r.candidate,'a').x===1&&at(r.candidate,'b').x===0,'P2 reflow used');
const last=s.state().candidate;
bad(s.preview(99,0),'out-of-bounds');check(equal(last,s.state().candidate),'invalid keeps last valid');
bad(s.preview(0.1,0),'invalid-delta');check(equal(last,s.state().candidate),'invalid deltas keep last valid');
ok(s.preview(0,1),'second preview from gesture origin');check(at(s.state().candidate,'a').x===0&&at(s.state().candidate,'b').x===1,'no drift from earlier reflow');
ok(s.drop(),'drop');check(s.state().dirty&&at(s.state().candidate,'a').y===1&&s.state().gesture===null,'drop changes draft');
ok(s.start('resize','a'),'second gesture');ok(s.preview(1,1),'resize');check(at(s.state().candidate,'a').w===2,'resize candidate');
ok(s.cancelGesture(),'cancel only gesture');check(at(s.state().candidate,'a').w===1&&at(s.state().candidate,'a').y===1,'earlier move retained');
bad(s.drop(),'no-gesture');bad(s.step('move','a',99,0),'out-of-bounds');check(s.state().gesture===null&&at(s.state().candidate,'a').y===1,'invalid discrete adjustment closes gesture');
ok(s.step('resize','a',1,0),'keyboard resize');check(at(s.state().candidate,'a').w===2,'keyboard resize used same engine');
bad(s.perform({kind:'remove',instanceId:'c'}),'missing-required-section');
ok(s.perform({kind:'add',placement:cell('new',2,3)}),'future catalogue add');check(!!at(s.state().candidate,'new'),'add visible in draft');
ok(s.perform({kind:'remove',instanceId:'new'}),'remove optional');check(!at(s.state().candidate,'new'),'optional removal');
ok(s.start('move','b'),'active gesture');ok(s.preview(1,0),'another preview');ok(s.cancel(),'cancel entire edit');
check(equal(s.state().candidate,base)&&!s.state().dirty&&s.state().phase==='idle','full rollback');
ok(s.open(),'reopen');ok(s.step('move','a',0,1),'move');const applied=ok(s.apply(),'apply in memory');
check(applied.baseRevision===12&&s.state().phase==='idle'&&equal(s.state().candidate,applied),'apply preserves revision (not persistence)');
ok(s.open(),'reopen applied');ok(s.step('move','a',0,1),'second edit');ok(s.cancel(),'cancel new edition');check(equal(s.state().candidate,applied),'new baseline');
ok(s.dispose(),'dispose');bad(s.open(),'editor-not-idle');bad(s.dispose(),'editor-closed');check(JSON.stringify(base)===snap,'input unchanged');
const x=ok(A.createSession(surface,grid,base),'independent session');check(equal(x.state().candidate,base),'no shared state');
bad(A.createSession(surface,grid,{...base,placements:[cell('a',0,0),cell('b',0,0),cell('c',4,3,1,1,'required')]}),'collision');
const emptySurface={...surface,sections:[section('widget')]};
const empty=ok(A.createSession(emptySurface,{columns:1,rows:0},{...base,placements:[]}),'empty bounded Home');
ok(empty.open(),'empty editing');bad(empty.perform({kind:'add',placement:cell('a',0,0)}),'out-of-bounds');ok(empty.cancel(),'empty cancel');
const scroll=ok(A.createSession({...surface,placementPolicy:'scroll'},{columns:5,rows:null},base),'scroll');
ok(scroll.open(),'scroll edit');ok(scroll.step('move','a',0,50),'scroll not bounded');check(at(scroll.state().candidate,'a').y===50,'scroll geometry preserved');

const packed={...base,placements:[cell('target',0,0),cell('wide',0,1,2,1),cell('one',2,0),cell('two',3,1,1,1,'required')]};
const global=ok(A.createSession(surface,{columns:4,rows:2},packed),'packed session');
ok(global.open(),'packed edit');ok(global.start('resize','target'),'global gesture');
const reflow=ok(global.preview(1,1),'global reflow');
check(reflow.strategy==='full-reflow'&&reflow.candidate.placements.length===4,'editor delegates global reflow');
check(M.validateCandidate(surface,{columns:4,rows:2},reflow.candidate).ok,'valid global result');
ok(global.drop(),'global drop');ok(global.cancel(),'global edit rollback');check(equal(global.state().candidate,packed),'global rollback restores identities and sizes');
// Small DOM double. Exercises wiring and transitions, not real CSS/layout or touch hardware.
class Element{
 constructor(tag,doc){this.tagName=tag.toUpperCase();this.nodeType=1;this.ownerDocument=doc;this.children=[];this.parentNode=null;this.attrs={};this.events={};this.dataset={};this.style={setProperty:(k,v)=>this.style[k]=v};this.hidden=false;this.inert=false;this.disabled=false;this.textContent='';this.value='';this.captured=null;}
 get childNodes(){return this.children;}
 get options(){return this.children;}
 append(...children){for(const c of children){c.parentNode=this;this.children.push(c);}}
 replaceChildren(...children){for(const old of this.children)old.parentNode=null;this.children=[];this.append(...children);if(this.tagName==='SELECT')this.value=this.children[0]?.value??'';}
 remove(){if(this.parentNode){const p=this.parentNode;p.children=p.children.filter(c=>c!==this);this.parentNode=null;}}
 setAttribute(k,v){this.attrs[k]=String(v);}
 addEventListener(k,fn){(this.events[k]??=[]).push(fn);}
 focus(){this.ownerDocument.activeElement=this;}
 getBoundingClientRect(){return {left:10,top:20,width:532,height:312};}
 setPointerCapture(id){this.captured=id;}
 hasPointerCapture(id){return this.captured===id;}
 releasePointerCapture(id){if(this.captured===id)this.captured=null;}
 fire(type,extras={}){
   const e={button:0,isPrimary:true,pointerId:1,clientX:10,clientY:20,defaultPrevented:false,preventDefault(){this.defaultPrevented=true;},stopPropagation(){this.stopped=true;},...extras};
   if(!this.disabled)for(const fn of this.events[type]??[])fn(e);return e;
 }
}
const doc={activeElement:null,createElement(tag){return new Element(tag,this);}},parent=doc.createElement('main'),host=doc.createElement('div'),content=doc.createElement('div'),input=doc.createElement('input');
input.value='keep-me';content.append(input);parent.append(host,content);
const find=(el,cls)=>el.className===cls?el:el.children.map(c=>find(c,cls)).find(Boolean);
let submissions=[];
const controller=ok(A.mount({host,content,surface,grid,candidate:base,summary:p=>({title:'<b>'+p.instanceId+'</b>',detail:'Resumen'}),onApply:c=>submissions.push(c)}),'mount');
const root=host.children[0],board=find(root,'ale-board'),edit=find(root,'ale-edit'),applyButton=find(root,'ale-apply'),cancelButton=find(root,'ale-cancel'),selector=find(root,'ale-selection');
check(board.hidden&&!content.hidden&&!content.inert&&submissions.length===0,'idle no effects');
edit.fire('click');check(!board.hidden&&content.hidden&&content.inert&&input.value==='keep-me'&&input.parentNode===content,'hide original, preserve form tree');
check(doc.activeElement===selector&&board.children.length===3,'focus moved and cards rendered');
const first=board.children[0],mover=find(first,'ale-move'),resizer=find(first,'ale-resize');
check(find(first,'ale-title').textContent==='<b>a</b>','summary is text, not HTML');
check(mover.attrs['aria-label'].includes('columna 1')&&resizer.attrs['aria-label'].startsWith('Cambiar tamaño'),'named handles');
const keyboard=mover.fire('keydown',{key:'ArrowRight'});check(keyboard.defaultPrevented&&at(controller.state().candidate,'a').x===1,'keyboard uses engine');
check(board.children[0]===first,'stable card DOM preserves focus across reflow');
mover.fire('keydown',{key:'ArrowDown',ctrlKey:true});check(at(controller.state().candidate,'a').y===0,'modifier shortcut not captured');
resizer.fire('keydown',{key:'ArrowRight'});check(at(controller.state().candidate,'a').w===2,'resize keyboard');
const beforeDrag=controller.state().candidate;
mover.fire('pointerdown',{pointerId:7,clientX:40,clientY:40});check(board.hasPointerCapture(7)&&applyButton.disabled,'pointer captured, apply blocked');
board.fire('pointermove',{pointerId:8,clientX:40,clientY:120});check(equal(controller.state().candidate,beforeDrag),'unrelated pointer ignored');
board.fire('pointermove',{pointerId:7,clientX:40,clientY:120});check(at(controller.state().candidate,'a').y===1,'one snapped row');
board.fire('pointermove',{pointerId:7,clientX:9999,clientY:9999});check(at(controller.state().candidate,'a').y===1,'invalid pointer retains last valid');
board.fire('pointerup',{pointerId:7,clientX:9999,clientY:9999});check(!board.hasPointerCapture(7)&&!applyButton.disabled&&at(controller.state().candidate,'a').y===1,'drop last valid');
const beforeCancel=controller.state().candidate;
resizer.fire('pointerdown',{pointerId:9,clientX:50,clientY:40});board.fire('pointermove',{pointerId:9,clientX:158,clientY:40});check(at(controller.state().candidate,'a').w===3,'touch/pointer resize');
board.fire('pointercancel',{pointerId:9});check(equal(controller.state().candidate,beforeCancel),'pointercancel restores gesture');
mover.fire('pointerdown',{pointerId:11,clientX:20,clientY:20});board.fire('pointermove',{pointerId:11,clientX:20,clientY:100});board.fire('lostpointercapture',{pointerId:11});check(equal(controller.state().candidate,beforeCancel),'lost capture restores gesture');
mover.fire('pointerdown',{pointerId:12,clientX:20,clientY:20});board.fire('pointermove',{pointerId:12,clientX:20,clientY:100});root.fire('keydown',{key:'Escape'});check(equal(controller.state().candidate,beforeCancel)&&controller.state().phase==='editing','Escape cancels active gesture first');
root.fire('keydown',{key:'Escape'});check(controller.state().phase==='idle'&&equal(controller.state().candidate,base)&&!content.hidden&&!content.inert&&doc.activeElement===edit,'Escape cancels edit and restores original focus');
check(submissions.length===0&&input.value==='keep-me','no application on cancel');
edit.fire('click');selector.value='b';selector.fire('change');find(root,'ale-tools').children[4].fire('click');check(at(controller.state().candidate,'b').y===0,'invalid upward step rejected');
find(root,'ale-tools').children[5].fire('click');check(at(controller.state().candidate,'b').y===1,'direction control works without drag');
applyButton.fire('click');check(submissions.length===1&&equal(submissions[0],controller.state().base)&&!content.hidden&&input.parentNode===content,'apply callback once, same full content');
edit.fire('click');cancelButton.fire('click');check(submissions.length===1,'explicit cancel no callback');
edit.fire('click');const pausedMover=find(board.children[0],'ale-move');
pausedMover.fire('keydown',{key:'ArrowRight'});
const pausedCandidate=controller.state().candidate;
pausedMover.fire('pointerdown',{pointerId:45,clientX:20,clientY:20});board.fire('pointermove',{pointerId:45,clientX:20,clientY:100});
check(board.hasPointerCapture(45),'gesture active before pause');
check(controller.suspend(true)&&!board.hasPointerCapture(45)&&controller.state().gesture===null,'pause releases active gesture');
check(equal(controller.state().candidate,pausedCandidate)&&root.hidden&&!content.hidden&&!content.inert,'pause restores confirmed DOM and retains previous draft');
check(!controller.perform({kind:'move',instanceId:'a',x:0,y:0}).ok,'paused editor rejects operations');
applyButton.fire('click');check(submissions.length===1&&controller.state().phase==='editing','paused apply rejected');
check(controller.suspend(false)&&!root.hidden&&content.hidden&&content.inert&&equal(controller.state().candidate,pausedCandidate),'resume retains canonical candidate');
controller.cancel();check(!content.hidden&&!content.inert&&submissions.length===1,'cancel after resume restores content');
edit.fire('click');controller.destroy();check(host.children.length===0&&!content.hidden&&!content.inert&&controller.state().phase==='closed','destroy cleans up and restores original');
controller.destroy();check(host.children.length===0,'idempotent cleanup');
content.hidden=true;content.inert=true;const c2=ok(A.mount({host,content,surface,grid,candidate:base}),'mount hidden content');find(host,'ale-edit').fire('click');c2.destroy();check(content.hidden&&content.inert,'preexisting content flags restored');
host.append(doc.createElement('span'));bad(A.mount({host,content,surface,grid,candidate:base}),'invalid-editor-host');check(host.children.length===1,'nonempty host untouched');
bad(A.mount({host:doc.createElement('div'),content,surface,grid,candidate:base}),'invalid-editor-host');

// Direct Home only: live card inside the existing accessible mover.
host.replaceChildren();content.hidden=false;content.inert=false;
let previewCalls=0,renderCalls=0;
const direct=ok(A.mount({host,content,surface,grid,candidate:base,direct:true,renderPreview:p=>{previewCalls++;const node=doc.createElement('span');node.textContent=p.w+'x'+p.h;return {key:p.w+'x'+p.h,node};},onRender:()=>renderCalls++}),'direct mount');
direct.open();const directBoard=find(host,'ale-board'),directCard=directBoard.children[0],directMover=find(directCard,'ale-move'),directResize=find(directCard,'ale-resize');
check(find(directCard,'ale-visual').children.length===1&&previewCalls>0,'direct preview');
const before=direct.state().candidate;directMover.fire('pointerdown',{pointerId:21,clientX:40,clientY:40});directBoard.fire('pointermove',{pointerId:21,clientX:54,clientY:49});
check(directCard.dataset.lifted==='true'&&directCard.style.transform.includes('14px,9px'),'continuous movement before snap');
check(equal(direct.state().candidate,before),'subcell movement does not change canonical candidate');
directBoard.fire('pointercancel',{pointerId:21});check(directCard.style.transform===''&&directCard.dataset.lifted==='false','cancel removes lift');
directResize.fire('pointerdown',{pointerId:22,clientX:50,clientY:40});directBoard.fire('pointermove',{pointerId:22,clientX:60,clientY:49});
check(directCard.style.width.endsWith('px')&&directCard.style.height.endsWith('px'),'continuous resize geometry');
directBoard.fire('pointermove',{pointerId:22,clientX:158,clientY:40});
check(at(direct.state().candidate,'a').w>at(before,'a').w,'legal resize changes canonical shape');
check(find(directCard,'ale-visual').children[0].textContent===at(direct.state().candidate,'a').w+'x'+at(direct.state().candidate,'a').h,'content recomposes at valid shape');
directBoard.fire('pointerup',{pointerId:22,clientX:158,clientY:40});check(directCard.style.width===''&&directCard.style.height===''&&renderCalls>0,'drop clears transient geometry');
direct.cancel();check(equal(direct.state().candidate,base),'cancel restores original layout');direct.destroy();


const external=doc.createElement('div');parent.append(external);
const mirrored=ok(A.mount({host,content,surface,grid,candidate:base,direct:true,reverseColumns:true,compact:true,toolbarHost:external}),'mirrored compact mount');
check(!!find(external,'ale-edit')&&!find(host,'ale-edit'),'external compact bar');
mirrored.open();const mirrorBoard=find(host,'ale-board'),mirrorCard=mirrorBoard.children[0],mirrorMove=find(mirrorCard,'ale-move'),mirrorResize=find(mirrorCard,'ale-resize');
check(mirrorCard.style.gridColumn==='5 / span 1','logical zero at visually rightmost column');
check(mirrored.selected()===null,'no contextual selection until user selects');
mirrorMove.fire('pointerdown',{pointerId:32,clientX:450,clientY:40});mirrorBoard.fire('pointermove',{pointerId:32,clientX:342,clientY:40});
check(at(mirrored.state().candidate,'a').x===1&&mirrorCard.style.gridColumn==='4 / span 1','left drag progresses to next quarter');
mirrorBoard.fire('pointercancel',{pointerId:32});check(equal(mirrored.state().candidate,base),'mirrored cancel restores');
mirrorResize.fire('pointerdown',{pointerId:33,clientX:450,clientY:40});mirrorBoard.fire('pointermove',{pointerId:33,clientX:342,clientY:40});check(at(mirrored.state().candidate,'a').w===2&&mirrorCard.style.gridColumn==='4 / span 2','left resize expands from right anchor');
mirrorBoard.fire('pointerup',{pointerId:33,clientX:342,clientY:40});mirrored.cancel();mirrored.destroy();check(external.children.length===0,'external toolbar removed on disposal');

check(!/localStorage|sessionStorage|fetch\s*\(|XMLHttpRequest|innerHTML|document\.cookie/.test(fs.readFileSync(path.join(dir,'aurora-layout-editor.js'),'utf8')),'no persistence, network or untrusted HTML');
console.log(n+' comprobaciones Aurora Layout Editor P3 correctas (sesión y DOM/puntero simulados).');
