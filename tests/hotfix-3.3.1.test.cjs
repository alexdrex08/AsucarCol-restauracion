/* In-memory draft tracking: fixture DOM, not a browser. */
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/aurora-drafts.js'),'utf8');
const f={id:'nombre',type:'text',value:'',matches:()=>true};
const form={tagName:'FORM',method:'post',elements:[f],parentElement:null,closest:()=>null,matches:s=>s==='[data-ag-draft]',querySelector:()=>f};
const events={},window={addEventListener:(k,fn)=>events[k]=fn,AuroraConfirm:{registerDirty(){},leaving:()=>false}},docEvents={};
const document={readyState:'complete',querySelectorAll:()=>[form],addEventListener:(k,fn)=>docEvents[k]=fn};
const timers=[];
vm.runInNewContext(source,{window,document,setTimeout:fn=>timers.push(fn)});
const d=window.AuroraDrafts;let n=0;function check(v,m){assert.ok(v,m);n++}
check(!d.dirty(),'initial clean');
f.value='Prueba';check(d.dirty(),'field change');
f.value='';check(!d.dirty(),'revert clean');
let extra=[];d.extra(form,()=>extra);check(!d.dirty(),'initial extra does not cause dirty');
extra=['foto'];check(d.dirty(),'external file or cart state');
d.saved(form);check(!d.dirty(),'successful save');
f.value='Cambios';let prevented=false;events.beforeunload({preventDefault(){prevented=true}});check(prevented,'native beforeunload');
events.submit({target:form,defaultPrevented:true});check(d.dirty(),'failed or AJAX submit stays dirty');
events.submit({target:form,defaultPrevented:false});check(!d.dirty(),'native submit temporarily skips own form');
timers.shift()();check(d.dirty(),'submission skip expires');
console.log(n+' comprobaciones de borradores 3.3.1 correctas.');
