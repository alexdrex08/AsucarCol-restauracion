const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const w={};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources/static/js/azoe-trato.js'),'utf8'),{window:w});
const p=w.AzoeTrato.parse;let checks=0;const check=(v,m)=>{assert.ok(v,m);checks++;};
for(const q of ['llámame de otra forma','llamame de ota forma','quiero cambiar mi nombr','mejor dime','ahora me llamo','Escribir mi nombre o alias'])check(p(q)?.mode==='ask',q);
for(const q of ['llámame Tivo','mejor dime Tivo','ahora me llamo Tivo','mi alias es Tivo','quiero que me llames Tivo'])check(p(q)?.alias==='Tivo',q);
check(p('Tivo',true)?.alias==='Tivo','bare name');check(!p('Tivo'),'not prompted');check(p('Álex María',true)?.alias==='Álex María','accent');
check(p('Usar mi nombre del sistema')?.mode==='system','system');check(p('Preguntarme después',true)?.mode==='later','later');check(!p('Preguntarme después'),'not prompted');
for(const q of ['abre su historial','¿Cuánto vendí hoy?','Cambiar estado SPV 2790','2790','mejor dime cuánto vendí','buscar cliente','cierra todas las ventanas','hola','gracias','pásalo a tienda','cámbialo a entregado','ahora pásalo a tienda'])check(!p(q,true),q);
check(p('llámame <script>')?.mode==='invalid','invalid');console.log(checks+' comprobaciones de trato correctas.');
