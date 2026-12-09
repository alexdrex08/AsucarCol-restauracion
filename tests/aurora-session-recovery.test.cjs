const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {URL}=require('node:url');
const src=fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/aurora-continuity.js'),'utf8');
let checks=0,now=100000000,scope='s1',account='1:ADMIN',mode='',data=new Map(),messages=[],channels=[];
const check=(v,m)=>{assert.ok(v,m);checks++;};
const storage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
const KEY='asuras.continuity.v1',REC='asuras.session-recovery.v1';
const entry=(origin='/shop/restauraciones/9',kind='guias',state='open',order=1)=>({origin,kind,state,order,maximized:true,rect:{x:1,y:2,w:300,h:400},html:'sensitive',form:'draft',token:'secret'});
function load(){
 const w={location:{href:'https://asuras.test/shop/principal',origin:'https://asuras.test',assign:u=>messages.push(u),reload(){}},addEventListener(){}};
 const doc={querySelector:s=>({content:s.includes('login-mode')?mode:s.includes('continuity-scope')?scope:account}),addEventListener(){}};
 class Channel{constructor(){channels.push(this)}postMessage(m){messages.push(m);}}
 vm.runInNewContext(src,{window:w,document:doc,sessionStorage:storage,Date:{now:()=>now},URL,BroadcastChannel:Channel});
 return w.AuroraContinuity;
}
function start(){data.clear();scope='s1';account='1:ADMIN';mode='';const a=load();a.saveWindows([entry(),entry('/shop/marcaciones?periodo=2026-12&semana=2','registro','minimized',2),entry('/shop/logout'),entry('/shop/restauraciones/1?private=1'),entry('/shop/restauraciones/8','unknown')]);a.setSpv('5394000002790');a.blockWrites();return a;}
function auth(s='s2',a='1:ADMIN'){scope=s;account=a;mode='';return load();}
function login(m='reauth'){scope='';account='';mode=m;return load();}
let a=start();check(a.readWindows().length===5,'normal continuity');check(!a.offer(),'no offer during old session');
login();check(!data.has(KEY)&&data.has(REC),'traditional page to login creates checkpoint');
let c=JSON.parse(data.get(REC));check(c.windows.length===2,'only allowlisted descriptors');check(!/sensitive|draft|secret|5394000002790|writeBlocked/.test(data.get(REC)),'no business data or context');
check(!load().offer(),'anonymous cannot see offer');login('error');check(data.has(REC),'wrong password retains checkpoint');
a=auth();check(a.offer().open===1&&a.offer().minimized===1,'same account gets counts');check(a.readWindows().length===0&&!a.spv()&&!a.writesBlocked(),'new session clean before choice');
a=auth();check(a.offer().total===2,'offer persists through refresh');
const saved=a.take();check(saved.length===2&&saved[0].rect.w===300&&saved[1].state==='minimized','accept yields descriptors');check(!a.offer()&&!data.has(REC)&&a.take().length===0,'one-time consumption');check(!a.spv(),'no old SPV');
start();login();a=auth('s2','2:USER');check(!a.offer()&&!data.has(REC),'other account discarded');
start();login();a=auth('s2','1:USER');check(!a.offer(),'role change discarded');
start();login();a=auth();check(a.discard()&&!a.offer(),'explicit discard');check(!a.discard(),'discard idempotent');
a=start();a.logout();check(!data.size&&!a.saveWindows([entry()]),'logout prevents late pagehide saving');login('logout');auth();check(!load().offer(),'no restore after logout');
a=start();channels.at(-1).onmessage({data:'logout'});check(!data.size&&!a.saveWindows([entry()]),'other active tab logout invalidates local storage');
start();login();now+=12*60*60*1000+1;a=auth();check(!a.offer()&&!data.has(REC),'expired checkpoint purged');
a=start();check(a.expire([entry()]),'AJAX reauth snapshots before invalidation');check(!a.spv()&&!a.setSpv('5394000002790'),'revoked page cannot write');login();a=auth();check(a.offer().total===1,'AJAX recovery survives login');
a=start();const valid={redirected:true,url:'https://asuras.test/shop/auth/login?reauth'};check(!!a.loginUrl(valid,'/shop'),'marked same origin redirect');check(!a.loginUrl({...valid,redirected:false},'/shop'),'nonredirect ignored');check(!a.loginUrl({...valid,url:'https://evil.test/shop/auth/login?reauth'},'/shop'),'external rejected');check(!a.loginUrl({...valid,url:'https://asuras.test/shop/auth/login?logout'},'/shop'),'logout not expiration');check(a.handleResponse(valid,'/shop')&&messages.at(-1)===valid.url&&data.has(REC),'legacy AJAX path');
start();login('normal');a=auth();check(!a.offer(),'manual login without reauth discarded');
start();login();a=auth('s1');check(!a.offer(),'no same namespace offer');
console.log(checks+' comprobaciones de Aurora Session Recovery correctas.');
