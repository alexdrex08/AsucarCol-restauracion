/* Static regression checks; real widths must be verified in Safari/Chromium. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../asurasCol/src/main/resources');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const main=read('static/css/main.css'),css=read('static/css/liquid-glass.css'),header=read('templates/fragments/header.html');
let count=0;function check(v,m){assert.ok(v,m);count++;}
check(main.includes('max-width: 1399.98px')&&!main.includes('max-width: 1165px'),'compact range extended');
check(main.includes('.asuras-glass-nav .navbar-nav .nav-link .nav-text'),'compact labels scoped to navbar');
check(css.includes('flex-wrap:wrap;gap:.3rem .45rem;'),'desktop fallback wraps');
check(css.includes('flex:1 0 auto;min-width:max-content;'),'navigation cannot shrink under actions');
check(css.includes('.asuras-glass-nav .glass-nav-actions{margin-left:auto;}'),'actions remain separate');
check(css.includes('min-width:44px;text-align:center;'),'compact link target');
for(const label of ['Inicio','Dashboard','Restauraciones','Marcaciones','Clientes','Análisis','Cuenta','Cerrar sesión'])check(header.includes('aria-label="'+label+'" title="'+label+'"'),'accessible label '+label);
const labels=['Inicio','Dashboard','Restauraciones','Marcaciones','Clientes','Análisis','Cuenta'];
check(labels.every((v,i)=>i===0||header.indexOf('aria-label="'+labels[i-1]+'"')<header.indexOf('aria-label="'+v+'"')),'orden superior');
for(const route of ['/restauraciones/nueva','/reportes/principal','/reportes/general','/exportaciones','/perfil','/configuracion/perfil'])check(header.includes('@{'+route+'}'),'ruta '+route);
check(header.includes('id="asuras-theme-toggle"'),'theme button preserved');
check(header.includes('data-bs-target="#navbarSupportedContent"'),'mobile collapse preserved');
console.log(count+' comprobaciones estáticas de navbar correctas.');
