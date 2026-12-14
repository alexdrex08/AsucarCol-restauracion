const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),b='asurasCol/src/main/resources/';
const css=read(b+'static/css/aurora-glass-beta.css'),head=read(b+'templates/fragments/head.html'),prop=read(b+'application.properties'),hover=read(b+'static/js/aurora-sense-hover.js');
let count=0;function check(v,m){assert.ok(v,m);count++}
check(/^app\.aurora\.glass-beta=false$/m.test(prop),'default off');
check(head.includes('th:if="${auroraGlassBeta}" name="asuras-glass-beta"'),'meta gated');
check(head.includes('th:if="${auroraGlassBeta}" rel="stylesheet" th:href="@{/css/aurora-home-control-beta.css}"'),'CSS gated');
check(hover.includes("target.closest('#inicio-container .ag-home')"),'no dynamic content lens on beta');
check(css.includes('backdrop-filter:none!important'),'solid content');
check(css.includes('min-height:44px'),'touch size');
check(css.includes('prefers-reduced-motion:reduce')&&css.includes('forced-colors:active'),'accessibility fallbacks');
check(!/transition\s*:\s*all|@import|url\s*\(/i.test(css),'no blanket transitions or external resources');
check(!/z-index\s*:|position\s*:\s*fixed|overflow\s*:\s*hidden/.test(css),'no stacking/viewport changes');
function lum(hex){const a=hex.match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return a[0]*.2126+a[1]*.7152+a[2]*.0722}
function ratio(a,b){const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
for(const [name,block] of [['light',css.split('html[data-theme="dark"]')[0]],['dark',css.split('html[data-theme="dark"]')[1].split('}')[0]]]){
 const token=n=>block.match(new RegExp('--ag-beta-'+n+':(#[0-9a-f]{6})','i'))[1];
 for(const n of ['text','muted','focus']){const r=ratio(token(n),token('content'));console.log(name,n,r.toFixed(2));check(r>=4.5,name+' '+n+' contrast')}
}
console.log(count+' comprobaciones estáticas de tokens históricos y gate actual correctas (no navegador).');
