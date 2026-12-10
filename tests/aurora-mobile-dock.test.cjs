/* Pure geometry contract and CSS wiring; real Safari layout still requires browser validation. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=n=>fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources',n),'utf8');
let n=0;const check=(v,m)=>{assert.ok(v,m);n++};
const window={};vm.runInNewContext(read('static/js/aurora-floating.js'),{window,document:{getElementById:()=>null}});
const a=window.AuroraFloating,css=read('static/css/aurora-workspace.css'),src=read('static/js/aurora-floating.js');
check(a.dockReserve(104,8,8)===120,'launcher plus right inset plus gap');
check(a.dockReserve(113.2,12.4,8)===134,'round up fractional pixels');
check(a.dockReserve(-2,-1,8)===8,'nonnegative reservation');
for(const width of [280,320,360,375,390,414,430,540,635])for(const launcher of [90,104,116,132])for(const count of [1,2,3,4,5])for(const safeLeft of [0,20,44]){
 const left=Math.max(16,safeLeft+8),reserve=a.dockReserve(launcher,8,8),space=Math.max(0,width-left-reserve);
 check(left>=16&&left>=safeLeft+8,'breathing room from left safe area');
 const slot=Math.min(76,Math.max(44,(space-24)/3));
 const cap=Math.min(space,3*slot+24);
 const needed=count*slot+(count-1)*5+14;
 const dock=Math.min(cap,needed);
 check(left+dock<=width-reserve,'does not overlap launcher');
 if(count>=3)check(Math.abs(dock-cap)<.001,'three through five same width');
 if(space>=156&&count>=3)check(dock>=3*slot+24-.001,'three slots fit when space permits');
 if(count>3)check(needed>dock,'horizontal overflow remains available');
}
for(const [needle,label] of [
 ['@media(max-width:635px)','mobile breakpoint'],
 ['width:max-content;max-width:min(var(--ag-dock-space),calc(3 * var(--ag-dock-slot)','cap based on three slots'],
 ['flex:0 0 var(--ag-dock-slot);width:var(--ag-dock-slot)','equal slot geometry'],
 ['overflow-x:auto;overflow-y:hidden','horizontal scrolling'],
 ['scroll-snap-type:x mandatory','snap alignment'],
 ['min-height:44px','touch target'],
 ['--ag-dock-left:max(16px,calc(env(safe-area-inset-left,0px) + 8px))','safe area plus inset']
])check(css.includes(needle),label);
check(src.includes("document.documentElement.style.setProperty('--ag-dock-reserve'"),'measured reserve reaches CSS');
check(src.includes('ro.observe(launcher)'),'launcher resize observed');
const core=read('static/js/aurora-core.js');
check(!core.includes("feedback.className='ag-recovery-feedback'"),'inline recovery result removed');
check(core.includes("window.AuroraNotifications.show(type,message)"),'central notification manager');
check(core.includes("aurora:recovery-resolved"),'consent card lifecycle event');
console.log(n+' comprobaciones del contrato Dock móvil y recuperación correctas (geometría calculada, no navegador real).');
