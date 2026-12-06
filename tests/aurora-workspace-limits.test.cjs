/* node tests/aurora-workspace-limits.test.cjs */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'../asurasCol/src/main/resources/static/js');
const load=(file,w)=>vm.runInNewContext(fs.readFileSync(path.join(root,file),'utf8'),{window:w});
let n=0;const check=(v,m)=>{assert.ok(v,m);n++;};
const w={AG_WORKSPACE:false};load('aurora-workspace.js',w);load('aurora-bubble.js',w);
const a=w.AuroraWorkspace;
for(let o=0;o<=3;o++)for(let m=0;m<=5;m++)for(const small of [false,true]){
 if(small&&o>1)continue;
 const items=[...Array.from({length:o},(_,i)=>({id:'o'+i,state:'open'})),...Array.from({length:m},(_,i)=>({id:'m'+i,state:'minimized'})),{id:'s',state:'static'}];
 for(const id of ['s',...(m?['m0']:[]),...(o?['o0']:[])]){
  const source=items.find(x=>x.id===id),p=a.planOpen(items,id,small);
  const expected=source.state==='open'||o<(small?1:3)||small&&m-(source.state==='minimized'?1:0)+o<=5;
  check(p.ok===expected,'plan open');
 }
 check(a.canMinimize(items)===(m<5),'minimize cap');
}
for(const rect of [{width:720,height:520},{width:300,height:180}]){
 for(const p of w.AuroraBubble.particles(rect)){check([p.x,p.y,p.dx,p.dy].every(Number.isFinite)&&p.x>=0&&p.x<=rect.width&&p.y>=0&&p.y<=rect.height&&(p.x===0||p.x===rect.width||p.y===0||p.y===rect.height),'edge particle');check(p.dx*(p.x-rect.width/2)+p.dy*(p.y-rect.height/2)>0,'outward');}
}
const catalog=[{id:'asesores',title:'Asesores',aliases:['asesores'],state:'open'},{id:'cumplimiento',title:'Cumplimiento',aliases:['ventas'],state:'static'}];
const local={AuroraWorkspace:{enabled:true,state:()=>catalog,limits:()=>({open:1,minimized:0,openMax:3,dockMax:5,mobile:false}),open:()=>true,diagnostics:()=>({effects:{count:2,slowGaps:1,maxGap:40}})}};
load('azoe-workspace.js',local);const z=local.AzoeWorkspace;
for(const q of ['cuantas ventanas puedo tener abiertas al mismo tiempo?','¿Cuántas ventanas puedo abrir?','¿Cuál es el límite de ventanas?','¿Cuántas ventanas caben en el dock?','¿Y cuántas puedo tener?']){const r=z.handle(q);check(r?.titulo==='Capacidad de Workspace'&&r.mensaje.includes('3')&&r.mensaje.includes('5'),q);}
check(z.handle('cuantas ventas')?.titulo==='Aclaremos la consulta','typo clarification');
check(z.handle('¿Cuánto vendí hoy?')===null,'sales route');
check(z.handle('Muestra ventas de este mes')===null,'data request, not window');
check(z.handle('cuantas ventanas')?.titulo==='Tus ventanas','short explicit count');
check(z.handle('¿Y cuántas tengo abiertas?')?.titulo==='Tus ventanas','contextual count');
check(z.handle('¿Cuánto vendí hoy?')===null,'sales route after count');
check(z.domain()===null,'context cleared');
check(z.handle('Abre ventas')?.mensaje.includes('He mostrado'),'window alias');
check(z.handle('¿Cuántas restauraciones he subido hoy?')===null,'rest route');
check(z.handle('¿Cómo va el rendimiento de Workspace?')?.datos.some(x=>x.valor==='40 ms'),'diagnostics');
check(z.handle('¿Qué ventanas tengo?')?.mensaje.includes('1 ventana'),'live count');
local.AuroraWorkspace.limits=()=>({open:1,minimized:5,openMax:1,dockMax:5,mobile:true});
check(z.handle('¿Cuántas ventanas puedo tener abiertas?')?.mensaje.includes('hasta 1'),'mobile cap');
local.AuroraWorkspace.open=()=>false;local.AuroraWorkspace.lastIssue=()=> 'Dock lleno (5 de 5)';
check(z.handle('Abre ventas')?.mensaje.includes('Dock lleno'),'real failure reason');
console.log(n+' comprobaciones de capacidad, partículas y enrutamiento correctas.');
