/* Local, read-only inventory. Never prints secrets, SQL rows or upload filenames. */
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
function inventory(paths,read){
 const sql=paths.filter(p=>/\.sql$/i.test(p));
 const uploads=paths.filter(p=>/(^|\/)uploads\//i.test(p));
 const dataSql=sql.filter(p=>/\b(?:INSERT|REPLACE)\s+INTO\b/i.test(read(p)));
 const personalSql=sql.filter(p=>/\b(?:INSERT|REPLACE)\s+INTO\s+\x60?(?:usuario|cliente|correo|telefono|direccion)\x60?(?:\s|\()/i.test(read(p)));
 const prop=read('asurasCol/src/main/resources/application.properties');
 const keys={url:'URL',username:'USER',password:'PASSWORD'};
 const literalDbKeys=Object.keys(keys).filter(k=>{
   const line=prop.split(/\r?\n/).find(l=>l.startsWith('spring.datasource.'+k+'='));
   return !line||line.slice(line.indexOf('=')+1).trim()!=='$'+'{ASURAS_DB_'+keys[k]+'}';
 });
 const localSecrets=paths.filter(p=>/(^|\/)(?:asuras-local\.properties|\.env(?:\..*)?)$/i.test(p)&&!p.endsWith('.env.example'));
 const hostCounts=Object.create(null);
 for(const f of paths.filter(p=>/\/templates\/.*\.html$/.test(p))){
   for(const m of read(f).matchAll(/(?:src|href)\s*=\s*["']https?:\/\/([^/"'\s?#]+)/gi)){
     const host=m[1].toLowerCase();if(/^[a-z0-9.-]+(?::[0-9]+)?$/.test(host))hostCounts[host]=(hostCounts[host]||0)+1;
   }
 }
 const warnings=[];
 if(uploads.length)warnings.push('Hay archivos de uploads versionados; revisar privacidad y retención.');
 if(dataSql.length)warnings.push('Hay SQL con registros; revisar que sean sintéticos y autorizados.');
 if(personalSql.length)warnings.push('Hay SQL con inserciones en tablas de usuarios o contactos; revisar antes de distribuir.');
 if(literalDbKeys.length)warnings.push('Configuración DB ausente o no externalizada según contrato.');
 if(localSecrets.length)warnings.push('Hay archivos de configuración local potencialmente sensibles versionados.');
 return {sql:sql.length,sqlConDatos:dataSql.length,sqlConTablasPersonales:personalSql.length,uploads:uploads.length,configLocalVersionada:localSecrets.length,clavesDbNoConformes:literalDbKeys.length,referenciasExternasPorHost:hostCounts,warnings};
}
if(require.main===module){
 const result=spawnSync('git',['ls-files','-z'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024});
 if(result.error||result.status!==0){console.error('El inventario requiere una copia Git y git disponible. No se pudo verificar.');process.exitCode=2;}
 else {
   try {
     const paths=result.stdout.split('\0').filter(Boolean);
     const r=inventory(paths,p=>fs.readFileSync(path.join(root,p),'utf8'));
     console.log(JSON.stringify(r,null,2));
     console.log('Inspección del árbol de trabajo versionado, no del historial. No sustituye SCA, revisión de acceso o auditoría legal.');
     if(process.argv.includes('--strict')&&r.warnings.length)process.exitCode=1;
   }catch(e){console.error('No se pudo completar el inventario. Revisa que los archivos versionados existan.');process.exitCode=2;}
 }
}
module.exports={inventory};
