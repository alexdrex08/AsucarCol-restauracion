/* Safe area geometry and integration contracts; no real Safari renderer. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=n=>fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources',n),'utf8');
let count=0;const check=(v,m)=>{assert.ok(v,m);count++};
const source=read('static/js/aurora-workspace.js');
const window={AG_WORKSPACE:false};vm.runInNewContext(source,{window,document:{}});
const safe=window.AuroraWorkspace.safeBounds;
for(const [width,height] of [[320,568],[390,844],[844,390],[1280,720]])for(const insets of [{},{top:59,bottom:34},{left:44,right:44,bottom:21},{top:24,right:10,left:5,bottom:10}]){
 const v={left:0,top:0,width,height},b=safe(v,insets);
 check(b.left>=Math.max(8,insets.left||0)&&b.top>=Math.max(8,insets.top||0),'safe start');
 check(b.left+b.width<=width-Math.max(8,insets.right||0)&&b.top+b.height<=height-Math.max(8,insets.bottom||0),'safe end');
 check(b.width>=0&&b.height>=0,'nonnegative bounds');
}
const b=safe({left:15,top:20,width:350,height:600},{top:30,bottom:24});
check(b.left===23&&b.top===50&&b.width===334&&b.height===546,'visual viewport offsets');
const head=read('templates/fragments/head.html'),login=read('templates/auth/login.html'),css=read('static/css/aurora-safe-area.css'),lc=read('static/css/aurora-login.css'),theme=read('static/js/tema-controller.js');
check(head.includes('viewport-fit=cover')&&login.includes('viewport-fit=cover'),'viewport opt-in');
check(head.includes('asuras-immersive-shell')&&head.includes('/css/aurora-safe-area.css'),'scope shared shell');
check(css.includes('background:transparent!important')&&css.includes('var(--aurora-1)')&&css.includes('var(--aurora-5)'),'canvas gradient');
for(const edge of ['top','right','bottom','left'])check(css.includes('--ag-safe-'+edge+':env(safe-area-inset-'+edge+',0px)'),'inset '+edge);
check(css.includes('padding:var(--ag-safe-top) var(--ag-safe-right) var(--ag-safe-bottom) var(--ag-safe-left)'),'body safe content');
check(lc.includes('height:auto;min-height:100vh;min-height:100dvh;')&&lc.includes('padding:env(safe-area-inset-top,0px)'),'login grid remains viewport fit');
check(css.includes('forced-colors:active')&&lc.includes('forced-colors:active'),'forced colors');
check(/html\.aurora-login-page\s*\{[^}]*radial-gradient/s.test(lc),'root owns gradient');
check(/html\.aurora-login-page body\.aurora-login\s*\{[^}]*background:transparent!important/s.test(lc),'transparent body');
check(!lc.includes('background-color:#b7bfdc')&&!login.includes('name="theme-color"'),'no forced lilac strips on login');
check(!lc.includes('background-attachment:fixed'),'no fixed attachment on rotating login');
check(lc.includes('background-size:100% 100%!important'),'gradient covers full canvas');
check(lc.includes('orientation:landscape')&&lc.includes('grid-template-areas:"notice notice" "brand form" "help form"'),'compact landscape layout');
check(lc.includes('grid-area:form;min-width:0')&&lc.includes('min-height:44px'),'landscape controls stay accessible');
check(lc.includes('html.aurora-login-page{min-height:100vh;min-height:100dvh;}'),'full viewport root');
check(!/overflow(?:-y)?\s*:\s*hidden/.test(lc),'no vertical clipping');
const meta={content:''},dataset={},doc={documentElement:{dataset},body:{classList:{add(){}}},querySelector:s=>s.includes('theme-color')?meta:null,querySelectorAll:()=>[],readyState:'complete'};
const w={};vm.runInNewContext(theme,{window:w,document:doc,requestAnimationFrame:f=>f()});
check(meta.content==='#c7d5e2','light tint');
w.MedicolombiaTheme.preview('oscuro');check(meta.content==='#26394e'&&dataset.theme==='dark','dark tint');
w.MedicolombiaTheme.preview('claro');check(meta.content==='#c7d5e2'&&!dataset.theme,'light again');
console.log(count+' comprobaciones de Aurora Safe Area correctas.');
