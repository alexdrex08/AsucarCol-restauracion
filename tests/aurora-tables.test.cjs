/* Table containment contracts: no browser layout engine. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=n=>fs.readFileSync(path.join(__dirname,'../asurasCol/src/main/resources',n),'utf8');
let n=0;const check=(v,m)=>{assert.ok(v,m);n++};
const css=read('static/css/aurora-tables.css'),head=read('templates/fragments/head.html'),profile=read('templates/perfil/perfil.html'),source=read('static/js/aurora-tables.js');
for(const [file,count] of [['templates/perfil/perfil.html',3],['templates/reportes/detalle-reporte.html',13],['templates/ventas/detalle-venta.html',2]]){
 const html=read(file),tables=[...html.matchAll(/<table\b[^>]*>/gi)];
 check(tables.length===count,'preserve table count '+file);
 for(const table of tables){
   const parent=html.slice(0,table.index).match(/<div\b[^>]*>\s*$/i)?.[0]||'';
   check(/class="[^"]*\btable-responsive(?:-premium)?\b/.test(parent),'native wrapper '+file);
 }
}
check(profile.includes('ag-profile-view')&&profile.includes('ag-table-comment')&&!profile.includes('text-truncate" style="max-width: 250px;"'),'full comments');
check(css.includes('overflow-x:auto')&&css.includes('scrollbar-width:none!important')&&css.includes('::-webkit-scrollbar'),'native scrolling without visual scrollbar');
check(css.includes('min-width:0;width:100%;max-width:100%'),'bounded wrapper');
check(css.includes('#wrapper,#page-content-wrapper,main,.ag-window-content,.modal-body'),'bounded shell');
check(css.includes('forced-colors:active')&&css.includes('prefers-contrast:more')&&css.includes(':focus-visible'),'accessible alternatives');
check(css.includes('@media print')&&css.includes('overflow:visible!important'),'print content not clipped');
check(!/touch-action\s*:\s*none|overflow-x\s*:\s*hidden/.test(css),'no gesture suppression');
check(head.includes('/css/aurora-tables.css')&&head.includes('/js/aurora-tables.js'),'shared wiring');
check(read('static/js/aurora-components.js').includes('window.AuroraTables?.mount(root)'),'partial view wiring');
function region(attrs={},title='Actividad Reciente'){
 return {attrs,hasAttribute:k=>Object.hasOwn(attrs,k),setAttribute:(k,v)=>attrs[k]=v,closest:()=>({querySelector:()=>({textContent:title})})};
}
const dashboard=read('templates/dashboard/dashboard.html'),main=read('static/css/main.css');
check(/\.dash-table\s*\{[^}]*overflow:\s*visible/.test(main),'dashboard card not forced scroll');
check(!/\.dash-table\s*\{[^}]*overflow:\s*scroll/.test(main),'legacy phantom scrollbar removed');
check(css.includes('.dash-table>.card-body>.table-responsive')&&css.includes('overflow-x:auto;scrollbar-gutter:auto'),'only inner table owns scroll');
check(/class="[^"]*dash-table[^"]*"[\s\S]*?<div class="table-responsive">\s*<table/.test(dashboard),'dashboard responsive structure');
const a=region(),b=region({'tabindex':'-1','aria-label':'Etiqueta existente','role':'group'}),c=region({},'  ');
const document={querySelectorAll:()=>[a,b,c]},window={};vm.runInNewContext(source,{window,document});
check(a.attrs.tabindex==='0'&&a.attrs.role==='region','keyboard and role');
check(a.attrs['aria-label']==='Actividad Reciente — tabla desplazable','meaningful label');
check(b.attrs.tabindex==='-1'&&b.attrs.role==='group'&&b.attrs['aria-label']==='Etiqueta existente','preserve existing semantics');
check(c.attrs['aria-label']==='Tabla desplazable horizontalmente','fallback');
const remote=region({},'Movimientos');window.AuroraTables.mount({querySelectorAll:()=>[remote]});
check(remote.attrs.tabindex==='0'&&remote.attrs['aria-label'].startsWith('Movimientos'),'remote mount');
window.AuroraTables.mount(document);check(a.attrs['aria-label']==='Actividad Reciente — tabla desplazable','idempotent');
console.log(n+' comprobaciones de Aurora Table Containment correctas.');
