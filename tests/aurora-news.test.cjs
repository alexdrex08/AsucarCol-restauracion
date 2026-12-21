/* Login notice contracts and deterministic simulated DOM. The real controller is tested in Maven. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../asurasCol/src/main'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const js=read('resources/static/js/aurora-news.js'),css=read('resources/static/css/aurora-news.css');
const view=read('resources/templates/novedades/index.html'),fragment=read('resources/templates/fragments/aurora-news.html');
const head=read('resources/templates/fragments/head.html'),scripts=read('resources/templates/fragments/scripts.html'),profile=read('resources/templates/perfil/perfil.html');
const java='java/com/sena/meciccolombia/mediccolombia/',config=read(java+'security/SecurityConfig.java'),controller=read(java+'web/controller/view/AuroraNewsController.java'),model=read(java+'web/controller/advice/GlobalModelAttributes.java'),handler=read(java+'security/NovedadesAuthenticationSuccessHandler.java');
let n=0;const check=(ok,m)=>{assert.ok(ok,m);n++};
function simulate({auto='true',ready='complete',blocked=false,landing=true,revoked=false,busy=false,bootstrap=true,draft=false,recovery=false,recovering=false,previous=false,absent=false}={}){
 let shown=0,focused='',hidden,listener,restored,closed=0;
 const modal={dataset:{agNewsAuto:auto},addEventListener(k,fn){if(k==='hidden.bs.modal')hidden=fn;}};
 const heading={setAttribute(k,v){this[k]=v},focus(){focused='heading'}};
 const body={},prior={isConnected:true,focus(){focused='prior'}};
 const document={readyState:ready,body,activeElement:previous?prior:body,getElementById:()=>absent?null:modal,
  querySelector:q=>q.includes(' h1')?heading:q.includes('inicio')?landing?{}:null:blocked?{}:null,
  addEventListener(k,fn){listener=fn;}};
 const window={addEventListener(k,fn){if(k==='pageshow')restored=fn;},AuroraContinuity:{isRevoked:()=>revoked},AuroraBusiness:{busy:()=>busy},AuroraDrafts:{dirty:()=>draft},
  AuroraCore:{recoveryOffer:()=>recovery,diagnostics:()=>({recovering})},bootstrap:bootstrap?{Modal:{getOrCreateInstance:()=>({show(){shown++},hide(){closed++}})}}:undefined};
 const run=()=>vm.runInNewContext(js,{window,document});run();
 return {get shown(){return shown},get focused(){return focused},get closed(){return closed},restore:()=>restored?.({persisted:true}),modal,heading,run,ready:()=>listener?.(),close:()=>hidden?.()};
}
let a=simulate();check(a.shown===1&&a.modal.dataset.agNewsAuto==='false','one-shot opening');
a.run();check(a.shown===1,'reinitialization cannot replay');a.close();check(a.focused==='heading'&&a.heading.tabindex==='-1','focus returns to Inicio');
a=simulate();a.restore();check(a.closed===1&&a.shown===1,'bfcache closes old notice');a.close();check(a.focused==='','obsolete notice does not recover focus');
a=simulate({previous:true});a.close();check(a.focused==='prior','previous focus restored');
a=simulate({ready:'loading'});check(a.shown===0,'wait for DOM');a.ready();a.ready();check(a.shown===1,'DOMContentLoaded once');
for(const options of [{auto:'false'},{blocked:true},{landing:false},{revoked:true},{busy:true},{bootstrap:false},{draft:true},{recovery:true},{recovering:true},{absent:true}]){
 a=simulate(options);check(a.shown===0,'safe suppression '+JSON.stringify(options));
}
check(fragment.includes('th:if="${mostrarNovedadesAhora}"')&&fragment.includes('aria-labelledby="ag-news-title"'),'server signal and dialog name');
check(fragment.includes('data-bs-dismiss="modal"')&&fragment.includes('Ver más')&&fragment.includes('@{/novedades}'),'dismiss and direct detail');
check(profile.includes('th:if="${auroraGlassBeta}" th:href="@{/novedades}"')&&profile.includes('abrirNovedadesManualmente()'),'manual beta and legacy paths');
check(scripts.includes('th:unless="${auroraGlassBeta}"')&&scripts.includes('fragments/novedades-modal :: modalNovedades')&&scripts.includes('fragments/aurora-news :: summary'),'legacy isolated');
check(head.includes('th:if="${auroraGlassBeta}" th:src="@{/js/aurora-news.js}"'),'beta gate script');
check(view.includes('th:if="${newsAdmin}"')&&view.includes('th:if="${newsPreferenceAvailable}"'),'configuration controls limited');
check(view.includes('method="post" th:action="@{/novedades/preferencia}"')&&view.includes('name="activo" value="true"')&&view.includes('name="activo" value="false"'),'native CSRF-capable form with two choices');
check(view.includes('Sprint 6.4 · Aprobado')&&view.includes('Correcciones aprobadas · P4')&&view.includes('3.3.1')&&view.includes('Azoe 1.0.1'),'honest release chronology');
check(config.includes('.requestMatchers("/novedades/preferencia").hasRole("ADMIN")'),'admin chain');
check(controller.includes('if (!beta)')&&controller.includes('HttpStatus.FORBIDDEN')&&controller.includes('HttpStatus.BAD_REQUEST'),'server guards');
check(controller.includes('configuracion.guardarNovedades(Boolean.parseBoolean(activo))'),'fixed preference, no arbitrary keys');
check(model.includes('Sec-Fetch-Dest')&&model.includes('synchronized (session)')&&model.includes('"/principal"'),'full landing one-shot');
check(handler.indexOf('removeAttribute("novedadesMostrar")')<handler.indexOf('obtenerValor("NOVEDADES_AL_INICIAR")'),'clear stale login flag');
check(css.includes('--ag-sense-chrome')&&css.includes('backdrop-filter:blur(8px)')&&css.includes('prefers-reduced-transparency:reduce'),'Aurora glass and solid fallback');
check(css.includes('min-height:44px')&&css.includes('prefers-reduced-motion:reduce')&&css.includes('forced-colors:active'),'accessibility fallbacks');
check(!/localStorage|sessionStorage|fetch\(|document\.cookie|innerHTML/.test(js),'no new data collection or storage');
console.log(n+' comprobaciones Aurora News correctas (DOM simulado y contratos).');
