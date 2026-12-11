const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{spawnSync}=require('node:child_process');
const {audit,credentialCount,sqlFlags,privatePath}=require('./release-data-audit.cjs');
let count=0;function check(v,m){assert.ok(v,m);count++;}
const cfg='asurasCol/src/main/resources/application.properties';
const safe=['spring.datasource.url=${ASURAS_DB_URL}','spring.datasource.username=${ASURAS_DB_USER}','spring.datasource.password=${ASURAS_DB_PASSWORD}'].join('\n');
const marker='SYNTHETIC_NOT_A_REAL_SECRET';
check(credentialCount(safe)===0,'externalized');
check(credentialCount('spring.datasource.password = '+marker)===1,'literal');
check(credentialCount('spring.datasource.password=${ASURAS_DB_PASSWORD:'+marker+'}')===1,'fallback');
check(credentialCount('# spring.datasource.password='+marker)===0,'comment');
check(sqlFlags('INSERT IGNORE INTO `schema`.`usuario` VALUES (1);').personal,'schema-qualified insert');
check(sqlFlags('REPLACE INTO cliente VALUES (1);').data,'replace');
check(sqlFlags('CREATE TABLE t (id int);').data===false,'schema');
check(privatePath('backups/test.sql.xz')&&!privatePath('.env.example'),'private paths');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'asuras-audit-'));
function git(...args){const r=spawnSync('git',args,{cwd:dir,encoding:'utf8',windowsHide:true});if(r.status!==0)throw Error('fixture Git failure');return r.stdout;}
function put(p,s){const file=path.join(dir,p);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,s);}
try{
 git('init','-q');git('config','user.email','fixture@example.invalid');git('config','user.name','Fixture');git('config','commit.gpgsign','false');
 put(cfg,safe.replace('${ASURAS_DB_PASSWORD}',marker));git('add','.');git('commit','-qm','synthetic old configuration');
 put(cfg,safe);put('database.sql','INSERT INTO usuario VALUES (1);');put('uploads/private-test.png','synthetic');put('backups/test.dump','synthetic');git('add','.');git('commit','-qm','externalized configuration');
 const r=audit(dir);check(r.sql===1&&r.sqlConDatos===1&&r.sqlConTablasSensibles===1,'SQL inventory');
 check(r.uploadsVersionados===1&&r.otrosArchivosPrivados===1,'private path counts');
 check(r.configConValoresLiterales===0&&!r.configPrincipalNoExternalizada,'current configuration');
 check(r.revisionesConfigExaminadas===2&&r.revisionesConValoresLiterales===1,'historical configuration');
 check(r.bloqueantes.length===3,'blocked distribution');
 check(!JSON.stringify(r).includes(marker)&&!JSON.stringify(r).includes('private-test.png'),'redacted output');
 put(cfg,safe.replace('${ASURAS_DB_PASSWORD}',marker)); // unstaged: intentionally not inspected
 check(audit(dir).configConValoresLiterales===0,'index rather than unstaged data');
 git('add',cfg);check(audit(dir).configConValoresLiterales===1,'staged literal');
 check(audit(dir,1).historialIncompleto,'bounded history');
 git('rm','-f',cfg);git('commit','-qm','delete synthetic config');
 const deleted=audit(dir);check(deleted.configPrincipalAusente&&deleted.revisionesConValoresLiterales===1,'deletion does not erase history');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
console.log(count+' comprobaciones RC4 P2 correctas.');
