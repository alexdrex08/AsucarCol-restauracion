const assert=require('node:assert/strict');
const {inspectWar,decision}=require('./release-verify.cjs');
let n=0;function check(ok,msg){assert.ok(ok,msg);n++;}
const base=['WEB-INF/classes/application.properties','WEB-INF/classes/application-release.properties','WEB-INF/classes/static/css/legal.css',...['privacidad','terminos','cookies','reembolsos'].map(x=>'WEB-INF/classes/templates/legal/'+x+'.html')].join('\n');
check(inspectWar(base).ok,'valid package names');
check(!inspectWar('').ok,'empty');
check(!inspectWar(base.replace('WEB-INF/classes/static/css/legal.css','')).ok,'missing required');
for(const name of ['uploads/secret.png','WEB-INF/classes/.env','WEB-INF/classes/asuras-local.properties','backups/dump.sql.gz','WEB-INF/classes/private.key','WEB-INF/classes/example.sql'])check(!inspectWar(base+'\n'+name).ok,'reject private or SQL entry');
const commit='a'.repeat(40);
const r={cleanBefore:true,cleanAfter:true,commitBefore:commit,commitAfter:commit,js:0,maven:0,dataAudit:0,strictDataAudit:1,war:inspectWar(base)};
check(decision(r),'historical findings allowed for local verification only');
check(decision({...r,strictDataAudit:0}),'strict clean');
for(const patch of [{cleanBefore:false},{cleanAfter:false},{commitAfter:'b'.repeat(40)},{js:1},{maven:1},{dataAudit:2},{strictDataAudit:2},{war:null},{war:{ok:false}}])check(!decision({...r,...patch}),'fail closed');
console.log(n+' comprobaciones RC4 P4 correctas.');
