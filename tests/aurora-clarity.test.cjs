/* Numeric material and CSS contract regressions; not browser rendering. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=n=>fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources',n),'utf8');
const vars=new Map(),root={dataset:{},style:{setProperty:(k,v)=>vars.set(k,String(v)),removeProperty:k=>vars.delete(k)}};
const window={},document={documentElement:root,readyState:'loading',addEventListener(){},dispatchEvent(){}};
vm.runInNewContext(read('static/js/aurora-cristal-sense.js'),{window,document,MutationObserver:class{observe(){}},CustomEvent:class{}});
const a=window.AuroraCristalSense,rgba=s=>s.match(/[\d.]+/g).map(Number),rgb=s=>s.slice(1).match(/../g).map(x=>parseInt(x,16));
const blend=(s,b)=>{const [r,g,bl,al]=rgba(s);return [r,g,bl].map((x,i)=>x*al+b[i]*(1-al));};
let count=0;const check=(v,m)=>{assert.ok(v,m);count++;};
for(let n=0;n<=100;n++){
 const l=a.material(n,false),d=a.material(n,true),t=n/100;
 check(Math.abs(l.desired-(.91-.47*t))<1e-9&&l.desired===d.desired,'approved alpha '+n);
 check(l.alpha>=l.desired-1e-9&&l.dockAlpha>=l.desired-1e-9,'contrast raises alpha only '+n);
 check(l.blur>=12&&l.chromeBlur>=16&&l.dockBlur>=20&&l.buttonBlur>=6,'residual blur '+n);
 check(l.solid!=='#ffffff'&&l.dockSolid!=='#ffffff','no pure white '+n);
 check(d.blur===Math.round(30-29*t)&&d.chromeBlur===Math.round(34-32*t)&&d.buttonBlur===Math.round(16-15*t)&&d.saturation===Math.round(110+25*t),'dark calibration unchanged '+n);
 for(const surface of [l.surface,l.dock]){
  for(const back of [[0,0,0],[255,255,255],[168,217,211],[240,210,161]]){
   for(const fg of [l.text,l.muted,'#132c44'])check(a.ratio(blend(surface,back),rgb(fg))>=4.7-1e-9,'foreground contrast '+n);
   const ctrl=blend(l.dockControl,blend(surface,back));check(a.ratio(ctrl,rgb('#132c44'))>=4.7-1e-9,'dock control contrast '+n);
  }
 }
 for(const role of Object.values(l.roles))for(const bg of [role.bg,role.hover])for(const back of [[0,0,0],[255,255,255]])check(a.ratio(blend(bg,back),rgb(role.fg))>=4.7-1e-9,'semantic action contrast '+n);
 if(n>0){const prev=a.material(n-1,false);check(l.blur<=prev.blur&&l.dockBlur<=prev.dockBlur,'monotone blur '+n);check(l.alpha<=prev.alpha+.02&&l.dockAlpha<=prev.dockAlpha+.02,'no abrupt opacity increase '+n);}
}
a.apply(100,false);check(vars.get('--ag-clarity-dock-blur')==='20px','light dock vars');check(vars.get('--ag-sense-gloss')==='0.060','restrained gloss');
root.dataset.theme='dark';a.apply(100,false);check(!vars.has('--ag-clarity-dock'),'dark removes light material vars');check(vars.get('--ag-sense-gloss')==='0.160','old dark gloss');
delete root.dataset.theme;a.apply(0,false);check(vars.get('--ag-clarity-dock-blur')==='36px','light restored');check(a.actual()===0,'slider preference');
const css=read('static/css/aurora-clarity.css'),head=read('templates/fragments/head.html'),news=read('templates/fragments/novedades-modal.html');
check(css.includes('html:not([data-theme="dark"])[data-ag-sense]'),'light-only selector');
check(css.includes('prefers-reduced-transparency:reduce')&&css.includes('forced-colors:active')&&css.includes('prefers-contrast:more'),'accessibility fallbacks');
check(css.includes('outline-offset:-2px'),'dock focus');
check(!/z-index\s*:|position\s*:|opacity\s*:/.test(css),'no geometry or foreground opacity changes');
check(head.indexOf('aurora-clarity.css')>head.indexOf('aurora-persistent.css'),'last style');
check(news.includes('Contextual Refinement')&&news.includes('Aurora Clarity')&&news.includes('Live Sync'),'release notes');
console.log(count+' comprobaciones de material y contratos de Aurora Clarity correctas.');
