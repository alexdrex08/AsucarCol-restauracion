/* Motion and login protocol with a simulated DOM/network. No credentials from real users. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=n=>fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources',n),'utf8');
const motion=read('static/js/aurora-motion.js'),login=read('static/js/auth/aurora-login.js');
let count=0;const check=(v,m)=>{assert.ok(v,m);count++};
function setup({reduced=false,animate=true,fetch=true}={}){
 const calls=[],notices=[],nav=[],animations=[],attrs={},events={};
 let complete,respond;
 const button={disabled:false},password={value:'ficticia',focus(){this.focused=true}};
 const status={textContent:'',classList:{remove(){}}};
 const form={action:'https://asuras.test/login',dataset:{destination:'/principal'},querySelector:s=>s.startsWith('button')?button:password,setAttribute:(k,v)=>attrs[k]=v,removeAttribute:k=>delete attrs[k],addEventListener:(k,f)=>events[k]=f};
 const body=animate?{animate(frames,options){const finished=new Promise(r=>complete=r);animations.push({frames,options});return {finished};}}:{};
 const document={body,getElementById:id=>id==='aurora-login-form'?form:status};
 const location={href:'https://asuras.test/auth/login',origin:'https://asuras.test',assign:url=>nav.push(url)};
 class FD{constructor(){this.fields=[['correo','test@example.invalid'],['contrasena','ficticia'],['_csrf','synthetic-token']];}}
 class Params{constructor(fd){this.fields=fd.fields;}}
 const window={location,FormData:FD,URLSearchParams:Params,matchMedia:()=>({matches:reduced}),addEventListener(){},AuroraNotifications:{show:(...a)=>notices.push(a)}};
 if(fetch)window.fetch=(url,options)=>{calls.push({url,options});return new Promise(r=>respond=r);};
 const scope={window,document,URL,FormData:FD,URLSearchParams:Params,setTimeout:()=>1,clearTimeout(){}};
 vm.runInNewContext(motion,scope);vm.runInNewContext(login,scope);
 const send=()=>{const e={defaultPrevented:false,preventDefault(){this.defaultPrevented=true;}};return {e,task:events.submit?.(e)}};
 const res=(status,header=null,redirected=false)=>respond({status,redirected,headers:{get:()=>header}});
 return {window,form,button,password,status,attrs,calls,notices,nav,animations,send,res,complete:()=>complete()};
}
async function run(){
 const a=setup();const req=a.send();check(req.e.defaultPrevented&&a.button.disabled&&a.calls.length===1,'enhanced submit');
 check(a.calls[0].options.body.fields.some(x=>x[0]==='_csrf'),'CSRF included');
 check(a.calls[0].options.credentials==='same-origin'&&a.calls[0].options.redirect==='error'&&a.calls[0].options.cache==='no-store','request boundaries');
 check(a.calls[0].options.headers['X-Asuras-Login']==='transition-v1','opt-in');
 check(!a.animations.length&&!a.nav.length,'no effect before response');
 await a.send().task;check(a.calls.length===1,'no duplicate POST');
 a.res(204,'accepted');await Promise.resolve();await Promise.resolve();
 check(a.animations.length===1&&!a.nav.length,'successful server response begins exit before navigation');
 check(a.animations[0].options.duration===260&&a.animations[0].frames[1].filter==='blur(9px)','exit motion');
 a.complete();await req.task;check(a.nav[0]==='https://asuras.test/principal','navigation after animation');
 for(const [status,header,redirected] of [[401,null,false],[403,null,false],[204,null,false],[200,'accepted',false],[204,'accepted',true]]){
   const b=setup();const q=b.send();b.res(status,header,redirected);await q.task;
   check(!b.animations.length&&!b.nav.length&&!b.button.disabled&&b.notices.length===1,'unconfirmed response '+status);
   if(status===401)check(b.password.value===''&&b.password.focused,'password cleared on rejected credentials');
 }
 for(const opts of [{reduced:true},{animate:false}]){
   const b=setup(opts),q=b.send();b.res(204,'accepted');await q.task;check(!b.animations.length&&b.nav.length===1,'direct navigation fallback');
 }
 const c=setup({fetch:false});check(!c.send().e.defaultPrevented,'native form fallback');
 const d=setup();d.form.action='https://other.test/login';check(!d.send().e.defaultPrevented&&!d.calls.length,'no cross-origin AJAX interception');
 const w={};vm.runInNewContext(motion,{window:w});let frames,options;
 const el={animate(f,o){frames=f;options=o;return {cancel(){}}}};
 check(w.AuroraMotion.bubbleIn(el,false)&&options.duration===300,'remote birth');
 check(frames[0].transform==='scale(.86)'&&frames[1].transform==='scale(1.025)'&&frames.at(-1).transform==='scale(1)','small overshoot and settle');
 check(!w.AuroraMotion.bubbleIn(el,true)&&!w.AuroraMotion.bubbleIn({},false),'reduced/no WAAPI');
 const ws=read('static/js/aurora-workspace.js'),core=read('static/js/aurora-core.js'),css=read('static/css/aurora-login.css'),tpl=read('templates/auth/login.html');
 check(ws.includes("remoteBirth=x.state==='static'&&x.owner!==currentOwner"),'new remote only');
 check(ws.includes('else transition(x,target,source,true,done)'),'local and dock keep Genie');
 check(ws.includes('if(!quiet)x.motion=window.AuroraMotion?.bubbleIn')&&core.includes('remote,fromRecovery'),'quiet recovery');
 check(tpl.includes('id="aurora-login-form"')&&tpl.includes('th:action="@{/login}"'),'native form kept');
 check(css.includes('body.aurora-login')&&css.includes('@media(prefers-reduced-motion:reduce)'),'scoped palette and motion preference');
 // Visual contract only: no new cards or panels, original template dimensions.
 const palette=['#a6c5e0','#a8d9d3','#e9b8c5','#f0d2a1','#b7bfdc','#142136','#304f73','#315d60'];
 for(const color of palette)check(css.includes(color),'original Aurora palette '+color);
 check(tpl.includes('max-width:400px;')&&tpl.includes('class="banner position-relative"'),'original composition');
 check(/\.login-form>\.card\s*\{[^}]*background:transparent!important;[^}]*border:0!important;[^}]*box-shadow:none!important;/.test(css),'transparent form, no card frame');
 check(/\.banner\s*\{[^}]*background:none!important;[^}]*border:0;box-shadow:none;/.test(css),'no solid side panel');
 check(css.includes('.banner-content::before')&&css.includes('filter:blur(24px)')&&css.includes('pointer-events:none'),'soft halo without interaction');
 check(css.includes('height:auto;min-height:100vh;min-height:100dvh;')&&!css.includes('min-height:420px'),'viewport minimum with intrinsic expansion');
 check(tpl.includes('class="aurora-login-page"')&&css.includes('html.aurora-login-page body.aurora-login'),'root reset scoped to login');
 check(css.includes('grid-template-rows:minmax(min-content,1fr)')&&css.includes('width:100%;margin:0;padding:0;gap:0'),'intrinsic row only grows when content needs it');
 check(/\.banner\s*\{[^}]*overflow:clip/.test(css),'clip decorative halo only');
 check(css.includes('@media(max-height:760px)')&&css.includes('@media(max-height:540px)'),'two compact vertical breakpoints');
 check(!/overflow(?:-y)?\s*:\s*hidden/.test(css),'no forced clipping when content needs space');
 check(css.includes('@media(max-height:760px)')&&css.includes('@media(max-width:380px)'),'compact narrow and short screens');
 check(!/url\s*\(/i.test(css),'no external image or copied artwork');
 check(css.includes('prefers-reduced-transparency:reduce')&&css.includes('forced-colors:active'),'accessible palette fallback');
 const theme=read('static/js/tema-init.js');
 for(const [pref,expected] of [['claro',false],['oscuro',true]]){
   let dark=null;vm.runInNewContext(theme,{window:{AG_ACCOUNT_THEME:pref},document:{documentElement:{setAttribute(){dark=true},removeAttribute(){dark=false}}}});
   check(dark===expected,'account preference '+pref);
 }
 console.log(count+' comprobaciones de Aurora Motion y tema correctas.');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
