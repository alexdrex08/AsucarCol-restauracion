const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const b='asurasCol/src/main/resources/',j='asurasCol/src/main/java/com/sena/meciccolombia/mediccolombia/';
let n=0;function check(ok,msg){assert.ok(ok,msg);n++;}
const sec=read(j+'security/SecurityConfig.java'),specific=read(j+'security/MarcacionSecurityConfig.java'),controller=read(j+'web/controller/view/LegalViewController.java'),footer=read(b+'templates/fragments/footer.html'),login=read(b+'templates/auth/login.html');
for(const p of ['privacidad','terminos','cookies','reembolsos']){
 const page=read(b+'templates/legal/'+p+'.html');
 check(controller.includes('@GetMapping("/'+p+'")')&&sec.includes('"/'+p+'"'),'route '+p);
 check(footer.includes('@{/'+p+'}')&&login.includes('@{/'+p+'}'),'links '+p);
 check(page.includes('lang="es"')&&page.includes('<h1>')&&page.includes('Documento preliminar')&&!/https?:\/\/(?:cdn|cdnjs)/.test(page),'standalone '+p);
}
check(sec.includes('"/contacto").denyAll()')&&!footer.includes('@{/contacto}'),'subscription blocked');
check(!read(j+'web/controller/ContactoController.java').includes('suscriptorService'),'no legacy collection');
check(sec.includes('"Referrer-Policy", "no-referrer"')&&specific.includes('"Referrer-Policy", "no-referrer"'),'both chains');
check(!login.includes('name="recordar"')&&login.includes('id="aurora-login-form"'),'login no misleading remember');
for(const p of ['clientes/form-cliente','proveedores/form-proveedor','restauraciones/crear-restauracion','usuarios/nuevo-usuario'])check(read(b+'templates/'+p+'.html').includes('verifica que el titular'),'notice '+p);
check(read(b+'templates/clientes/form-cliente.html').includes('for="nombreCliente"')&&read(b+'templates/clientes/form-cliente.html').includes('for="identificacion"'),'client labels');
check(read(b+'templates/proveedores/form-proveedor.html').includes('for="nombreProv"')&&read(b+'templates/proveedores/form-proveedor.html').includes('for="nit"'),'provider labels');
check(login.includes('integrity="sha384-QWT')&&login.includes('integrity="sha512-SnH')&&login.includes('integrity="sha384-Yvp'),'known SRI');
const css=read(b+'static/css/legal.css');
check(css.includes(':root[data-theme="dark"]')&&css.includes(':root[data-theme="auto"]')&&css.includes('prefers-color-scheme:dark'),'theme explicit plus device fallback');
for(const p of ['privacidad','terminos','cookies','reembolsos']){
 const page=read(b+'templates/legal/'+p+'.html');
 check(page.includes("temaAurora == 'oscuro'")&&page.includes("temaAurora == 'claro'"),'account theme '+p);
 check(page.includes('th:if="${legalAutenticado}"')&&page.includes('@{/principal}')&&page.includes('th:unless="${legalAutenticado}"'),'session-aware return '+p);
}
for(const p of ['crear-restauracion','gestion-estado']){
 const page=read(b+'templates/restauraciones/'+p+'.html');
 check(page.includes('aria-label="Aviso de privacidad"')&&page.includes('verifica que el titular')&&page.includes('rel="noopener noreferrer"'),'visible restoration privacy '+p);
}
check(controller.includes('@ModelAttribute("legalAutenticado")')&&controller.includes('auth.isAuthenticated()')&&controller.includes('user.isEnabled()'),'session model');
console.log(n+' comprobaciones RC4 P3 correctas.');
