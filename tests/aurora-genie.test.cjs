
/* Run from repository root: node tests/aurora-genie.test.cjs */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const window={};
const root=path.join(__dirname,'../asurasCol/src/main/resources/static/js');
vm.runInNewContext(fs.readFileSync(path.join(root,'aurora-genie.js'),'utf8'),{window});
let checks=0;
for(const from of [{left:20,top:80,width:720,height:520},{left:8,top:60,width:280,height:200}])
for(const to of [{left:12,top:700,width:76,height:52},{left:900,top:700,width:76,height:52}]){
 for(let i=0;i<=100;i++){
  const g=window.AuroraGenie.geometry(from,to,i/100);
  assert.ok([g.x,g.y,g.w,g.h].every(Number.isFinite)&&g.w>=1&&g.h>=1&&!g.clip.includes('NaN'));checks++;
 }
 const start=window.AuroraGenie.geometry(from,to,0);
 assert.ok(Math.abs(start.x-from.left)<.001&&Math.abs(start.y-from.top)<.001&&Math.abs(start.w-from.width)<.001&&Math.abs(start.h-from.height)<.001);checks++;
 const end=window.AuroraGenie.geometry(from,to,1);
 assert.ok(Math.abs(end.x+end.w/2-to.left-to.width/2)<.001&&Math.abs(end.y+end.h/2-to.top-to.height/2)<.001);checks++;
}
const fake={AuroraWorkspace:{enabled:true,state:()=>[{id:'registro',title:'Registro diario',aliases:['registro'],state:'open'}],minimize:()=>true,maximize:()=>true,open:()=>true}};
vm.runInNewContext(fs.readFileSync(path.join(root,'azoe-workspace.js'),'utf8'),{window:fake});
const a=fake.AzoeWorkspace;
assert.ok(a.handle('Manda registro al dock')?.mensaje.includes('dock'));checks++;
assert.ok(a.handle('Haz más grande registro')?.mensaje.includes('tamaño'));checks++;
assert.ok(a.handle('Abre regstro')?.opciones.length===1);checks++;
assert.ok(a.handle('Sí')?.mensaje.includes('He mostrado'));checks++;
assert.ok(a.handle('¿De qué estábamos hablando?')?.mensaje.includes('Workspace'));checks++;
assert.ok(a.handle('Cerrar sesión')===null);checks++;
console.log(checks+' comprobaciones de Genie y lenguaje local correctas.');
