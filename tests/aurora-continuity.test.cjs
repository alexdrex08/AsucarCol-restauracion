const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/aurora-continuity.js'),'utf8');
let scope='login-1',account='1:ADMIN',data=new Map(),checks=0;
const check=(v,m)=>{assert.ok(v,m);checks++;};
const storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
function load(){const w={};vm.runInNewContext(src,{window:w,sessionStorage:storage,document:{querySelector:s=>({content:s.includes('scope')?scope:account})}});return w.AuroraContinuity;}
let a=load();const r={x:10,y:80,w:600,h:400};const entry=(n,state,order)=>({origin:'/restauraciones/'+n,kind:'guias',state,rect:r,order,maximized:true,html:'secret',form:'draft'});
check(a.setSpv('5394000002790'),'save spv');check(a.saveWindows([entry(1,'open',1),entry(2,'minimized',2)]),'save windows');
a=load();check(a.spv()==='5394000002790','same login spv');check(a.readWindows().length===2,'same login windows');check(a.readWindows()[0].rect.w===600&&a.readWindows()[0].maximized,'geometry');check(!JSON.stringify([...data.values()]).includes('secret')&&!JSON.stringify([...data.values()]).includes('draft'),'no records or form');
check(a.sanitize([entry(1,'open',1),entry(1,'open',1),{...entry(3,'static',2)},{...entry(4,'open',2),origin:'//evil.test'}]).length===1,'reject duplicate and invalid');
check(!a.rect({x:0,y:0,w:-1,h:10}),'bad rect');check(!a.rect({x:Infinity,y:0,w:1,h:10}),'nonfinite');
const plan=a.recoveryPlan([entry(1,'open',1),entry(2,'open',2),entry(3,'open',3),entry(4,'minimized',4)],1,5);
check(plan.filter(x=>x.state==='open').length===1&&plan.at(-1).origin==='/restauraciones/3','mobile latest');check(plan.filter(x=>x.state==='minimized').length===3,'mobile dock');check(a.recoveryPlan(Array.from({length:8},(_,i)=>entry(i+1,i<5?'minimized':'open',i)),1,5).length===6,'dock cap');
a.blockWrites();check(a.writesBlocked(),'block persisted');a=load();check(a.writesBlocked(),'reload retains write block');a.setSpv('5394000002790');check(!a.writesBlocked(),'explicit SPV clears block');
 a.setSpv(null);check(a.spv()===null&&a.readWindows().length===2,'new conversation preserves windows');
a.setSpv('5394000002790');scope='login-2';a=load();check(!a.spv()&&!a.readWindows().length,'new login isolates');a.saveWindows([entry(1,'open',1)]);account='2:USER';a=load();check(!a.readWindows().length,'account isolates');
a.saveWindows([entry(1,'open',1)]);scope='';a=load();check(!a.readWindows().length,'anonymous purges');check(!a.saveWindows([]),'anonymous cannot write');
console.log(checks+' comprobaciones de Aurora Continuity correctas (almacenamiento simulado).');
