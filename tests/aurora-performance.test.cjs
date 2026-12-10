/* Local aggregate metrics and LRU cache, with deterministic canvas/clock doubles. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=n=>fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources',n),'utf8');
let count=0;const check=(v,m)=>{assert.ok(v,m);count++};
let generated=0,fieldCalls=0,clock=0,lastData,events={};
const document={createElement(tag){return {width:0,height:0,getContext(){return {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(img){lastData=img.data}}},toDataURL(){return 'data:image/png;base64,'+(++generated)}}}};
const window={addEventListener:(n,f)=>events[n]=f};
vm.runInNewContext(read('static/js/aurora-textures.js'),{window,document});
vm.runInNewContext(read('static/js/aurora-performance.js'),{window,performance:{now:()=>clock}});
const t=window.AuroraTextures,p=window.AuroraPerformance;
const field=(x,y,w,h,r)=>{fieldCalls++;return [128,129]};
const a=t.texture(40,20,4,2,8,field);check(fieldCalls===8&&generated===1,'first samples');
check(lastData[0]===128&&lastData[1]===129&&lastData[2]===128&&lastData[3]===255,'original pixel format');
check(t.texture(40,20,4,2,8,field)===a&&fieldCalls===8,'identical texture no new pixel work');
check(t.texture(40,20,4,2,9,field)!==a,'radius in cache key');
check(t.texture(40,20,10000,10000,8,field)===null,'oversized canvas rejected');
for(let i=0;i<30;i++)t.texture(50+i,20,4,2,8,field);
check(t.diagnostics().entries===24&&t.diagnostics().evictions===8,'bounded LRU');check(t.diagnostics().hits===1,'hit counted');
events.pagehide();check(!t.diagnostics().entries,'cache cleared on pagehide');
for(let i=1;i<=50;i++){const stop=p.start('navigation');clock+=i;stop();stop();}
let d=p.diagnostics();check(d.timing.navigation.count===40,'timing bounded');check(d.timing.navigation.meanMs===31&&d.timing.navigation.p95Ms===48&&d.timing.navigation.maxMs===50,'aggregate timing');p.start('unknown')();check(!p.diagnostics().timing.unknown,'only known metrics');p.reset();check(!Object.keys(p.diagnostics().timing).length,'reset');
const fragment=read('templates/fragments/flash.html'),login=read('templates/auth/login.html'),css=read('static/css/aurora-notifications.css');
check(/<div hidden th:attr="data-ag-flash/.test(fragment),'hidden at initial paint');check(fragment.includes('<noscript data-ag-flash-fallback>'),'no JS fallback');check(login.includes("notice('error', 'Correo o contraseña incorrectos.')")&&!login.includes('data-ag-flash="error"'),'login unified');check(css.includes('[data-ag-flash][hidden]{display:none!important}'),'CSS guard');
console.log(count+' comprobaciones de Aurora Performance correctas.');
