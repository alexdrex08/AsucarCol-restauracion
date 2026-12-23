/* Static regression checks; real widths must be verified in Safari/Chromium. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../asurasCol/src/main/resources');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const main=read('static/css/main.css'),css=read('static/css/liquid-glass.css'),header=read('templates/fragments/header.html');
let count=0;function check(v,m){assert.ok(v,m);count++;}
check(main.includes('@media (min-width: 992px)')&&main.includes('display: inline'),'desktop labels shown');
check(main.includes('.asuras-glass-nav .navbar-nav .nav-link .nav-text'),'compact labels scoped to navbar');
check(css.includes('flex-wrap:wrap;gap:.3rem .45rem;'),'desktop fallback wraps');
check(css.includes('flex:1 1 28rem;min-width:0;'),'destination group may shrink and wrap');
check(css.includes('.asuras-glass-nav .glass-nav-actions{margin-left:auto;}'),'actions remain separate');
check(css.includes('min-width:44px;min-height:44px;'),'compact link target');
const responsive=read('static/css/aurora-navigation-responsive.css');
check(responsive.includes('@media(min-width:992px)')&&responsive.includes('.nav-text{display:inline!important;}')&&!responsive.includes('.nav-text{display:none!important;}'),'V4 override preserves desktop labels');
// P3: icon-bearing top-level controls keep explicit accessible names.
// Account destinations are now text-labelled links inside Cuenta, not standalone controls.
for(const label of ['Inicio','Dashboard','Restauraciones','Marcaciones','Clientes','Análisis','Cuenta','Cerrar sesión'])check(header.includes('aria-label="'+label+'" title="'+label+'"'),'accessible label '+label);
const account=header.match(/<ul class="dropdown-menu dropdown-menu-dark" aria-labelledby="agNavbarCuenta">([\s\S]*?)<\/ul>/)?.[1]||'';
check(/<a\b[^>]*\bid="agNavbarCuenta"[^>]*\bdata-bs-toggle="dropdown"[^>]*\baria-expanded="false"[^>]*>/.test(header),'account dropdown control');
for(const [id,route,label] of [['perfil','/perfil','Mi perfil'],['config-perfil','/configuracion/perfil','Mi configuración']]){
 const link=[...account.matchAll(/<a\b([^>]*)>([^<]*)<\/a>/g)].find(m=>m[1].includes('data-ag-destination="'+id+'"'));
 check(!!link&&link[1].includes('th:href="@{'+route+'}"')&&link[2].trim()===label,'accessible account destination '+id);
}
check(header.includes('id="asuras-theme-toggle"'),'theme button preserved');
check(header.includes('data-bs-target="#navbarSupportedContent"'),'mobile collapse preserved');
console.log(count+' comprobaciones estáticas de navbar correctas.');
