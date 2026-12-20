/* Search contrast hierarchy and interaction CSS; P6 removes rejected hover. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../asurasCol/src/main/resources'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const css=read('static/css/aurora-navigation-responsive.css'),vars=new Map(),el={dataset:{},style:{setProperty:(k,v)=>vars.set(k,v),removeProperty:k=>vars.delete(k)}};
const window={},document={documentElement:el,readyState:'loading',addEventListener(){},dispatchEvent(){}};
vm.runInNewContext(read('static/js/aurora-cristal-sense.js'),{window,document,MutationObserver:class{observe(){}},CustomEvent:class{}});
let n=0;const check=(v,m)=>{assert.ok(v,m);n++};
const a=window.AuroraCristalSense,rgb=h=>h.slice(1).match(/../g).map(x=>parseInt(x,16));
for(const dark of [false,true]){
 let lighter=false;
 for(let level=0;level<=100;level++){
  const m=a.material(level,dark),[r,g,b,alpha]=m.searchResult.match(/[\d.]+/g).map(Number);
  lighter ||= alpha<m.alpha;
  check(alpha<=1&&alpha>=m.desired-.16-1e-9,'bounded search alpha '+level);
  check(m.searchSolid!==m.solid,'distinct tint including solid fallback');
  check([r,g,b].every((v,i)=>v===rgb(m.searchSolid)[i]),'result token uses dedicated tint');
  for(const fg of [m.text,m.muted,dark?'#f4f7fa':'#132c44'])check(a.ratio(rgb(m.searchSolid),rgb(fg))>=4.7,'solid fallback contrast');
  check(m.surface===m.chrome,'existing material remains unchanged');
  for(const back of [[0,0,0],[255,255,255],[166,197,224],[168,217,211]]){
   const mixed=[r,g,b].map((v,i)=>v*alpha+back[i]*(1-alpha));
   const conservative=dark?mixed.map(v=>v*.955+255*.045):mixed;
   for(const fg of [m.text,m.muted,dark?'#f4f7fa':'#132c44'])check(a.ratio(conservative,rgb(fg))>=4.7-1e-9,'text contrast '+level);
  }
 }
 check(lighter,'a distinct result material is possible for '+dark);
}
a.apply(50,false);check(vars.get('--ag-sense-search-result')===a.material(50,false).searchResult,'live search token');
check(vars.get('--ag-sense-search-solid')===a.material(50,false).searchSolid,'live solid tint');
check(css.includes('.ag-search-options{display:flex;flex-wrap:wrap;align-items:center')&&css.includes('select{flex:1 1 180px;min-width:0'),'compact adaptive controls');
check(css.includes('[role=status]:not(:empty){background-color:var(--ag-sense-solid,var(--mc-surface));border:0;box-shadow:none;'),'quiet readable status');
check(css.includes('@media(max-height:480px)')&&css.includes('small{max-width:100%;flex-shrink:1;text-align:start;'),'landscape and narrow results');
check(css.includes('42%,var(--ag-sense-chrome')&&css.includes('--ag-sense-search-result'),'three levels of glass');
check(css.includes('input:focus-visible{outline:none!important;box-shadow:none!important;caret-color:')&&css.includes(':has(input:focus-visible)>i'),'input focus only, glyph visible');
check(css.includes('input:focus-visible{outline:2px solid var(--glass-focus)!important'),'high contrast focus restored');
check(css.includes('[role=status]{width:fit-content;max-width:100%'),'compact status');
check(!/\.ag-search-result[^\n{]*:hover\b/.test(css),'no search card hover animation');
check(!css.includes('translate:0 -3px')&&!css.includes('translate:0 3px'),'no neighboring displacement');
check(css.includes('.ag-search-result:active{scale:.99;}')&&css.includes('scale 180ms'),'brief press feedback only');
check(css.includes('ag-search-result-in 190ms')&&css.includes('ag-search-bar-in 330ms')&&css.includes('ag-search-bar-out 210ms'),'approved entry/exit preserved');
check(css.includes('scale:none!important;translate:none!important'),'reduced motion');
check(css.includes(':not(.ag-search-entering,.ag-search-closing)'),'separate lifecycle phases');
console.log(n+' comprobaciones de Aurora Search Refinement correctas (contratos y contraste calculado).');

