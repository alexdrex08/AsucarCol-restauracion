/* Read-only audit of staged files and reachable revisions. No values or private paths in output. */
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const mainConfig='asurasCol/src/main/resources/application.properties';
const configPath=p=>/(^|\/)application(?:-[^/]+)?\.properties$/i.test(p);
const privatePath=p=>/(^|\/)(?:uploads|backups|local-data)(?:\/|$)|(?:^|\/)(?:asuras-local\.properties|\.env(?:\.[^/]+)?)$|\.(?:dump|bak|sql\.(?:gz|zip|xz|bz2|7z)|p12|pfx|jks|key|pem)$/i.test(p)&&!/(?:^|\/)\.env\.example$/i.test(p);
const uploadPath=p=>/(^|\/)uploads\//i.test(p);
function credentialCount(s){
 const keys={url:'URL',username:'USER',password:'PASSWORD'};
 const found=new Set();
 for(const line of s.split(/\r?\n/)){
  const m=line.match(/^\s*spring\.datasource\.(url|username|password)\s*[:=]\s*(.*?)\s*$/);
  if(m&&m[2]&&m[2]!==('${ASURAS_DB_'+keys[m[1]]+'}'))found.add(m[1]);
 }
 return found.size;
}
function sqlFlags(s){
 const insert=/\b(?:INSERT(?:\s+IGNORE)?|REPLACE)\s+INTO\s+(?:(?:`[^`]+`|[\w]+)\.)?`?([\w]+)`?/gi;
 const tables=[...s.matchAll(insert)].map(m=>m[1].toLowerCase());
 return {data:tables.length>0||/\b(?:LOAD\s+DATA|DELETE\s+FROM|UPDATE\s+[`\w.]+\s+SET)\b/i.test(s),personal:tables.some(t=>/^(?:usuario|cliente|correo|telefono|direccion|proveedor|restauracion|historial_restauracion|foto_restauracion|configuracion_usuario|venta_registro|estado_usuario)$/.test(t))};
}
function audit(cwd,limit=500){
 function git(args){
  const r=spawnSync('git',args,{cwd,encoding:'utf8',maxBuffer:32*1024*1024,windowsHide:true});
  if(r.error||r.status!==0)throw Error('Git no disponible o inventario incompleto.');
  return r.stdout;
 }
 const list=s=>s.split('\0').filter(Boolean);
 if(git(['ls-files','--unmerged','-z']))throw Error('Índice con conflictos.');
 const paths=[...new Set(list(git(['ls-files','--cached','-z'])))];
 const result={archivosVersionados:paths.length,sql:0,sqlConDatos:0,sqlConTablasSensibles:0,uploadsVersionados:0,otrosArchivosPrivados:0,configConValoresLiterales:0,configPrincipalAusente:!paths.includes(mainConfig),configPrincipalNoExternalizada:false,revisionesConfigExaminadas:0,revisionesConValoresLiterales:0,historialIncompleto:false};
 for(const p of paths){
  if(uploadPath(p))result.uploadsVersionados++;
  else if(privatePath(p))result.otrosArchivosPrivados++;
  if(/\.sql$/i.test(p)){const f=sqlFlags(git(['show',':'+p]));result.sql++;if(f.data)result.sqlConDatos++;if(f.personal)result.sqlConTablasSensibles++;}
  if(configPath(p)){
   const s=git(['show',':'+p]);if(credentialCount(s))result.configConValoresLiterales++;
   if(p===mainConfig)result.configPrincipalNoExternalizada=!['url=${ASURAS_DB_URL}','username=${ASURAS_DB_USER}','password=${ASURAS_DB_PASSWORD}'].every(x=>s.split(/\r?\n/).includes('spring.datasource.'+x));
  }
 }
 const configs=new Set([mainConfig,...paths.filter(configPath)]);
 result.historialIncompleto=git(['rev-parse','--is-shallow-repository']).trim()==='true';
 const seen=new Set(),flagged=new Set();
 for(const p of configs){
  const revisions=git(['log','--all','--format=%H','--max-count='+String(limit+1),'--',p]).trim().split(/\s+/).filter(Boolean);
  if(revisions.length>limit)result.historialIncompleto=true;
  for(const rev of revisions.slice(0,limit)){
   if(!/^[a-f0-9]{40,64}$/.test(rev))throw Error('Revisión inválida.');
   if(!git(['ls-tree','-z',rev,'--',p]))continue; // deletion revision, no file to inspect
   seen.add(rev);
   if(credentialCount(git(['show',rev+':'+p])))flagged.add(rev);
  }
 }
 result.revisionesConfigExaminadas=seen.size;result.revisionesConValoresLiterales=flagged.size;
 result.bloqueantes=[];
 if(result.sqlConDatos)result.bloqueantes.push('SQL con datos o mutaciones: clasificar y sanear antes de distribuir.');
 if(result.uploadsVersionados||result.otrosArchivosPrivados)result.bloqueantes.push('Archivos privados versionados: revisar retención y distribución.');
 if(result.configPrincipalAusente||result.configPrincipalNoExternalizada||result.configConValoresLiterales)result.bloqueantes.push('Configuración actual: revisar externalización.');
 if(result.revisionesConValoresLiterales)result.bloqueantes.push('Valores de conexión históricos: rotar, revocar y revisar exposición; no equivale a saneamiento del historial.');
 if(result.historialIncompleto)result.bloqueantes.push('Historial incompleto: no declarar ausencia de credenciales.');
 return result;
}
if(require.main===module){
 try{const r=audit(root);console.log(JSON.stringify(r,null,2));console.log('Solo índice Git y revisiones alcanzables de configuración conocida; no escanea todos los secretos, ramas remotas no descargadas, reflogs ni datos locales.');if(process.argv.includes('--strict')&&r.bloqueantes.length)process.exitCode=1;}
 catch(e){console.error('No se pudo completar el inventario de datos e historial. No se imprimen rutas ni valores.');process.exitCode=2;}
}
module.exports={audit,credentialCount,sqlFlags,privatePath};
