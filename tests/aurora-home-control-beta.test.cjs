const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const b='asurasCol/src/main/resources/',read=p=>fs.readFileSync(path.resolve(__dirname,'..',p),'utf8');
const js=read(b+'static/js/aurora-home-control-beta.js'),css=read(b+'static/css/aurora-home-control-beta.css'),head=read(b+'templates/fragments/head.html'),header=read(b+'templates/fragments/header.html'),sidebar=read(b+'templates/fragments/sidebar.html'),home=read(b+'templates/principal/principal.html'),preview=read('docs/v4/aurora-home-control-p41-preview.html');
let n=0;const check=(v,m)=>{assert.ok(v,m);n++};
new Function(js);check(true,'syntax');
check(head.includes('aurora-home-workspace.js')&&!head.includes('aurora-home-control-beta.js')&&head.includes('aurora-home-control-beta.css'),'assets');
check(header.includes('id="ag-home-launch"')&&header.includes('<dialog id="ag-home-control"'),'launcher/dialog');
check(header.includes('th:unless="')&&sidebar.includes('th:unless="')&&home.includes('th:unless="'),'conditional menu');
check(js.includes('let saved=[],draft=[]'),'empty');
check(js.includes('d.showModal()')&&js.includes("addEventListener('cancel'"),'modal/escape');
check(js.includes('AuroraConfirm?.ask'),'dirty');
check(js.includes('draft.splice')&&js.includes("w.size=w.size==='S'?'M':'S'"),'edit');
check(!/localStorage|sessionStorage|fetch\(/.test(js),'no storage/network');
check(css.includes('::backdrop')&&css.includes('mask-image:radial-gradient'),'blur');
check(css.includes('prefers-reduced-motion:reduce')&&css.includes('forced-colors:active'),'accessibility');
check(preview.includes('data-hws-preview')&&preview.includes('aurora-home-control-beta.js'),'shared preview');
console.log(n+' comprobaciones estáticas P4.1 (no navegador).');

