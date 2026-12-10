/* Run all repository JS regressions without installing dependencies. */
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const files=fs.readdirSync(__dirname).filter(n=>n.endsWith('.test.cjs')).sort();
if(!files.length){console.error('No se encontraron pruebas.');process.exit(1);}
const failures=[];
for(const name of files){
 console.log('\n--- '+name+' ---');
 const result=spawnSync(process.execPath,[path.join(__dirname,name)],{cwd:root,stdio:'inherit'});
 if(result.error||result.status!==0){failures.push(name);if(result.error)console.error(result.error.message);}
}
console.log('\nSuites JavaScript: '+(files.length-failures.length)+'/'+files.length+' correctas.');
if(failures.length){console.error('Fallidas: '+failures.join(', '));process.exitCode=1;}
