/* Version and presentation contracts; not a substitute for rendered UI or Maven. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const b='asurasCol/src/main/resources/',j='asurasCol/src/main/java/com/sena/meciccolombia/mediccolombia/';
let n=0;function check(ok,msg){assert.ok(ok,msg);n++;}
const prop=read(b+'application.properties'),pom=read('asurasCol/pom.xml'),model=read(j+'web/controller/advice/GlobalModelAttributes.java'),footer=read(b+'templates/fragments/footer.html'),azoe=read(b+'templates/fragments/azoe.html'),news=read(b+'templates/fragments/novedades-modal.html');
check(/^app.version=3\.3\.0$/m.test(prop),'app version');
check(/^app.azoe.version=1\.0$/m.test(prop),'Azoe version');
check(/<artifactId>mediccolombia<\/artifactId>\s*<version>3\.3\.0<\/version>\s*<packaging>war<\/packaging>/.test(pom),'Maven artifact');
check(model.includes('@Value("${app.version:3.3.0}")')&&model.includes('@ModelAttribute("appVersion")'),'app model');
check(model.includes('@Value("${app.azoe.version:1.0}")')&&model.includes('@ModelAttribute("azoeVersion")'),'Azoe model');
check(footer.includes('th:text="${appVersion}"')&&footer.includes('Instalación de pruebas'),'footer');
check(azoe.includes('th:text="${azoeVersion}"')&&!azoe.includes('v0.11'),'Azoe header');
check(news.includes('th:text="${azoeVersion}"')&&news.includes("'Versión ' + ${appVersion}")&&!news.includes('v0.11')&&!news.includes('3.3-rc.3'),'news versions');
check(news.includes('Contextual Refinement')&&news.includes('Aurora Clarity')&&news.includes('Live Sync')&&news.includes('no autoriza un despliegue público'),'news retains validated feature descriptions and scope');
for(const p of ['privacidad','terminos','cookies','reembolsos'])check(read(b+'templates/legal/'+p+'.html').includes('th:text="${appVersion}"')&&read(b+'templates/legal/'+p+'.html').includes('Documento preliminar'),'legal '+p);
check(JSON.parse(read('asurasCol/package.json')).version==='0.3.3','independent frontend tool version');
check(read('README.md').includes('3.3.0 · Azoe v1.0')&&read('README.md').includes('pendiente de aprobación final'),'README release scope');
console.log(n+' comprobaciones de consolidación 3.3.0 correctas.');
