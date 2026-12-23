/* Static regression checks; real widths must be verified in Safari/Chromium. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../asurasCol/src/main/resources');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const main=read('static/css/main.css'),css=read('static/css/liquid-glass.css'),header=read('templates/fragments/header.html');
let count=0;function check(v,m){assert.ok(v,m);count++;}
check(/@media \(min-width: 992px\)\s*\{\s*\.asuras-glass-nav \.navbar-nav \.nav-link \.nav-text\s*\{\s*display: inline;/.test(main),'desktop labels visible from 992px');
check(!/\.asuras-glass-nav[^{}]*\.nav-text\s*\{[^}]*display:\s*none/i.test(main),'no desktop icon-only rule');
check(main.includes('.asuras-glass-nav .navbar-nav .nav-link .nav-text'),'labels scoped to navbar');
check(css.includes('flex-wrap:wrap;gap:.3rem .45rem;'),'desktop fallback wraps');
check(css.includes('flex:1 1 28rem;min-width:0;'),'destination group can shrink without overlapping controls');
check(css.includes('flex-wrap:wrap;justify-content:flex-start;gap:.15rem;min-width:0;'),'destinations wrap between complete labels');
check(css.includes('max-width:clamp(9rem,18vw,18rem)')&&css.includes('text-overflow:ellipsis;white-space:nowrap;'),'long brand cannot push labels out');
check(css.includes('.asuras-glass-nav .glass-nav-actions{margin-left:auto;}'),'actions remain separate');
check(css.includes('min-width:44px;min-height:44px;')&&css.includes('font-size:.9rem;text-align:center;'),'compact labeled link target');
check(css.includes('@media(max-width:991.98px)')&&css.includes('.glass-logout .nav-text{display:none;}'),'mobile action compactness preserved');
for(const label of ['Inicio','Dashboard','Restauraciones','Marcaciones','Clientes','Análisis','Cuenta','Cerrar sesión'])check(header.includes('aria-label="'+label+'" title="'+label+'"'),'accessible label '+label);
const labels=['Inicio','Dashboard','Restauraciones','Marcaciones','Clientes','Análisis','Cuenta'];
check(labels.every((v,i)=>i===0||header.indexOf('aria-label="'+labels[i-1]+'"')<header.indexOf('aria-label="'+v+'"')),'orden superior');
for(const route of ['/restauraciones/nueva','/reportes/principal','/reportes/general','/exportaciones','/perfil','/configuracion/perfil'])check(header.includes('@{'+route+'}'),'ruta '+route);
check(header.includes('id="asuras-theme-toggle"'),'theme button preserved');
check(header.includes('data-bs-target="#navbarSupportedContent"'),'mobile collapse preserved');
console.log(count+' comprobaciones estáticas de navbar correctas.');
