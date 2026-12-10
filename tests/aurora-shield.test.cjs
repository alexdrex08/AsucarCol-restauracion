const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {URL}=require('node:url');
const source=fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/aurora-shield.js'),'utf8');
let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
async function run(){
 let token='masked-token',header='X-CSRF-TOKEN',calls=[],forms=[],response={ok:true,redirected:false},reauth=false,handle=0;
 const win={location:{origin:'https://asuras.test',href:'https://asuras.test/shop/principal'},AuroraContinuity:{handleResponse(r,b){handle++;check(b==='/shop','context path');return reauth;}}};
 const document={querySelector:s=>({content:s.includes('header')?header:s.includes('param')?'_csrf':token}),getElementById:()=>({dataset:{base:'/shop/'}}),createElement:tag=>({tag,children:[],append(n){this.children.push(n)},requestSubmit(){this.submitted=true}}),body:{append(f){forms.push(f)}}};
 vm.runInNewContext(source,{window:win,document,URL,Headers,fetch:async(u,o)=>{calls.push({u,o});return response;}});
 const a=win.AuroraShield;
 async function rejected(fn){try{await fn();return false;}catch(e){return true;}}
 const payload={file:true};await a.request('/shop/api/restauraciones/crear',{method:'POST',body:payload});
 check(calls[0].o.headers.get(header)===token,'csrf header');check(calls[0].o.credentials==='same-origin'&&calls[0].o.cache==='no-store','authenticated no-store');check(calls[0].o.body===payload,'multipart body unchanged');
 await a.request('/shop/api/restauraciones/asignar-guia',{method:'post',headers:{'Content-Type':'application/json'},body:'{}'});
 check(calls[1].o.headers.get('Content-Type')==='application/json','JSON header preserved');check(calls[1].o.method==='POST','method normalized');
 let before=calls.length;
 for(const u of ['https://external.test/write','//external.test/write','https://user@asuras.test/shop/write'])check(await rejected(()=>a.request(u,{method:'POST'})),'cross origin or credentials rejected');
 check(await rejected(()=>a.request('/shop/api/restauraciones',{method:'GET'})),'safe read not accepted by write adapter');
 token='';check(await rejected(()=>a.request('/shop/api/restauraciones/crear',{method:'POST'})),'missing csrf blocked');check(calls.length===before,'no request sent for invalid inputs');token='new-token';
 response={ok:false,redirected:false,status:403};check((await a.request('/shop/api/usuario/1/foto',{method:'DELETE'})).status===403,'403 surfaced without success');
 response={ok:true,redirected:true};check(await rejected(()=>a.request('/shop/api/usuario/1/foto',{method:'DELETE'})),'redirect not accepted as success');
 reauth=true;check(await rejected(()=>a.request('/shop/api/usuario/1/foto',{method:'DELETE'})),'reauth not accepted as success');check(calls.length===before+3,'no automatic retry');
 a.submitForm('/shop/clientes/1/eliminar',{_csrf:'fake',observacion:'Hola'});
 const form=forms[0];check(form.submitted&&form.method==='post','native POST');
 check(form.children.find(x=>x.name==='_csrf').value==='new-token','native csrf overrides caller');
 check(form.children.find(x=>x.name==='observacion').value==='Hola','field unchanged');
 check(await rejected(()=>a.submitForm('https://external.test/delete')),'native external rejected');
 token='';check(await rejected(()=>a.submitForm('/shop/clientes/1/eliminar')),'native requires token');check(forms.length===1,'no invalid forms');
 console.log(checks+' comprobaciones de Aurora Shield correctas (HTTP simulado).');
}
run().catch(e=>{console.error(e);process.exitCode=1;});
