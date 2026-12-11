/* Local release evidence. Requires explicit confirmation of an isolated test DB. */
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
function inspectWar(entries){
 const names=entries.split(/\r?\n/).filter(Boolean);
 const required=['WEB-INF/classes/application.properties','WEB-INF/classes/application-release.properties','WEB-INF/classes/static/css/legal.css',...['privacidad','terminos','cookies','reembolsos'].map(n=>'WEB-INF/classes/templates/legal/'+n+'.html')];
 const missing=required.filter(n=>!names.includes(n)).length;
 const forbidden=names.filter(n=>/(^|\/)(?:uploads|backups|local-data)(?:\/|$)|(?:^|\/)(?:asuras-local\.properties|\.env(?:\.[^/]+)?)$|\.(?:dump|bak|sql\.(?:gz|zip|xz|bz2|7z)|p12|pfx|jks|key|pem)$/i.test(n)).length;
 const sql=names.filter(n=>/\.sql$/i.test(n)).length;
 return {entries:names.length,missingRequired:missing,privatePaths:forbidden,sqlEntries:sql,ok:names.length>0&&!missing&&!forbidden&&!sql};
}
function decision(r){
 return r.cleanBefore&&r.cleanAfter&&r.commitBefore===r.commitAfter&&/^[a-f0-9]{40,64}$/.test(r.commitBefore)&&r.js===0&&r.maven===0&&r.dataAudit===0&&[0,1].includes(r.strictDataAudit)&&r.war?.ok===true;
}
function verify(cwd=root){
 function run(cmd,args,dir=cwd,capture=false){
  const r=spawnSync(cmd,args,{cwd:dir,encoding:'utf8',stdio:capture?'pipe':'inherit',maxBuffer:16*1024*1024,windowsHide:true,shell:process.platform==='win32'&&cmd==='mvn'});
  return {status:r.error||r.status===null?2:r.status,stdout:capture?r.stdout||'':''};
 }
 function git(args){const r=run('git',args,cwd,true);if(r.status!==0)throw Error('Git no disponible');return r.stdout.trim();}
 const report={commitBefore:git(['rev-parse','HEAD']),cleanBefore:!git(['status','--porcelain','--untracked-files=no']),js:null,maven:null,dataAudit:null,strictDataAudit:null,war:null,commitAfter:null,cleanAfter:false,localVerification:false,productionAuthorized:false};
 if(!report.cleanBefore)return report;
 report.js=run(process.execPath,['tests/run-all.cjs']).status;
 report.dataAudit=run(process.execPath,['tests/release-data-audit.cjs']).status;
 report.strictDataAudit=run(process.execPath,['tests/release-data-audit.cjs','--strict']).status;
 if(report.js===0&&report.dataAudit===0&&[0,1].includes(report.strictDataAudit)){
  const module=path.join(cwd,'asurasCol');
  report.maven=run('mvn',['clean','verify'],module).status;
  if(report.maven===0){
   const target=path.join(module,'target');
   const wars=fs.existsSync(target)?fs.readdirSync(target).filter(n=>n.endsWith('.war')&&fs.statSync(path.join(target,n)).isFile()):[];
   if(wars.length===1){const r=run('jar',['tf',path.join(target,wars[0])],module,true);if(r.status===0)report.war=inspectWar(r.stdout);}
  }
 }
 report.commitAfter=git(['rev-parse','HEAD']);
 report.cleanAfter=!git(['status','--porcelain','--untracked-files=no']);
 report.localVerification=decision(report);
 return report;
}
if(require.main===module){
 if(!process.argv.includes('--confirm-test-db')){
  console.error('No se ejecutó nada. Verifica que MySQL y uploads sean de prueba, luego usa --confirm-test-db.');process.exitCode=2;
 }else{
  try{const r=verify();console.log('\nRESUMEN RC4 P4 (sin secretos):\n'+JSON.stringify(r,null,2));console.log('Las salidas anteriores de Maven son locales; compartir únicamente el resumen. Inspección de nombres del WAR, no de contenido ni de CVE. Aprobación local no autoriza producción.');if(!r.localVerification)process.exitCode=1;}
  catch(e){console.error('No se pudo completar la verificación integrada.');process.exitCode=2;}
 }
}
module.exports={inspectWar,decision};
