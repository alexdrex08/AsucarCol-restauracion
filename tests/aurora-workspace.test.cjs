/* Run: node tests/aurora-workspace.test.cjs from repository root. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const js=path.join(__dirname,'../asurasCol/src/main/resources/static/js');
const load=(name,window)=>vm.runInNewContext(fs.readFileSync(path.join(js,name),'utf8'),{window});
const catalog=[
 {id:'registro',title:'Registro diario',aliases:['registro de marcaciones','registro'],state:'static'},
 {id:'presupuesto',title:'Presupuestos semanales',aliases:['presupuesto semanal','presupuesto'],state:'static'},
 {id:'estadisticas',title:'Estadísticas y proyecciones',aliases:['estadisticas','comparativa'],state:'static'},
 {id:'historial',title:'Historial diario',aliases:['historial','registros diarios'],state:'static'}
];
const item=id=>catalog.find(x=>x.id===id);
const mgr={enabled:true,state:()=>catalog.map(x=>({...x})),open:id=>{item(id).state='open';return true;},close:id=>{item(id).state='static';return true;},minimize:id=>{item(id).state='minimized';return true;},maximize:id=>{item(id).maximized=!item(id).maximized;return true;},center:()=>true,all:action=>{let n=0;for(const x of catalog)if(action==='minimize'&&x.state==='open'||action==='close'&&x.state!=='static'||action==='restore'&&x.state==='minimized'){x.state={minimize:'minimized',close:'static',restore:'open'}[action];n++;}return n;}};
const w={AuroraWorkspace:mgr};load('azoe-workspace.js',w);const a=w.AzoeWorkspace;let count=0;const check=(value,message)=>{assert.ok(value,message);count++;};
check(a.handle('Abre la ventana de registro diario')?.mensaje.includes('He mostrado'),'open');
check(item('registro').state==='open','state');
check(a.handle('Abre presupesto')?.opciones.length>0,'typo');
check(item('presupuesto').state==='static','no guessing');
check(a.handle('primera')?.mensaje.includes('He mostrado'),'choose');
check(a.handle('minimizar todas las ventanas')?.mensaje.includes('2 ventana'),'min all');
check(a.handle('¿Qué ventanas tengo?')?.datos.filter(x=>x.valor==='En el dock').length===2,'dock');
check(a.handle('restaurar todas las ventanas')?.mensaje.includes('2 ventana'),'restore');
check(a.parse('cierra toda las ventanas')?.all,'agreement typo all');
check(a.parse('minimiza toda las ventanas')?.all,'minimize agreement typo');
check(!a.parse('cierra toda la ventana')?.all,'singular not global');
check(a.handle('cierra toda las ventanas')?.mensaje.includes('2 ventana'),'close typo');
check(a.handle('cerrar sesión')===null,'session');
check(a.handle('¿Cuántas restauraciones he subido hoy?')===null,'business');
check(a.handle('abre ventana inexistente')?.opciones.length>0,'unknown');
check(a.handle('ya no')?.mensaje.includes('De acuerdo'),'cancel');
check(a.handle('abre comparativa')?.mensaje.includes('He mostrado'),'alias');
check(a.handle('maximiza la ventana de estadísticas')?.mensaje.includes('tamaño'),'maximize');
check(a.handle('maximiza estadísticas')?.mensaje.includes('ya está'),'idempotent maximize');
check(a.handle('restaura estadísticas')?.mensaje.includes('tamaño anterior'),'restore size');
check(a.handle('minimízala')?.mensaje.includes('dock'),'pronoun');
check(a.handle('gracias')?.mensaje.includes('Workspace'),'social');
check(a.handle('cuántas ventanas tengo minimizadas')?.mensaje.includes('1 en el dock'),'count');
mgr.enabled=false;check(a.handle('ventanas disponibles')?.mensaje.includes('desactivado'),'disabled');
const fake={AG_WORKSPACE:false};load('aurora-workspace.js',fake);
for(const width of [240,320,600,1024,1920])for(const height of [180,360,720,1080])for(const x of [-100,0,1000]){
 const b={x:8,y:80,w:width,h:height},g=fake.AuroraWorkspace.fit({x,y:-100,w:800,h:600},b);
 check(g.x>=b.x&&g.y>=b.y&&g.x+g.w<=b.x+b.w+.001&&g.y+g.h<=b.y+b.h+.001,'geometry');
}
console.log(count+' comprobaciones correctas (parser, gestor simulado y geometría; no DOM real).');
