/* RC configuration contracts and privacy-safe inventory logic. */
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {inventory}=require('./release-preflight.cjs');
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
let count=0;const check=(v,m)=>{assert.ok(v,m);count++};
const p='asurasCol/src/main/resources/',base=read(p+'application.properties'),release=read(p+'application-release.properties'),ignore=read('.gitignore'),web=read('asurasCol/src/main/java/com/sena/meciccolombia/mediccolombia/security/WebConfig.java');
check(/^app\.version=3\.3\.0$/m.test(base),'consolidated application version');
check(/^spring.jpa.hibernate.ddl-auto=update$/m.test(base),'development startup unchanged');
check(!/^spring.profiles.active=/m.test(base),'release opt-in');
check(!/^server.servlet.session.cookie.secure=true$/m.test(base),'HTTP dev not broken');
check(/^server.servlet.session.cookie.http-only=true$/m.test(base)&&/^server.servlet.session.cookie.same-site=lax$/m.test(base),'cookie baseline');
for(const line of ['spring.jpa.hibernate.ddl-auto=validate','spring.sql.init.mode=never','server.servlet.session.cookie.secure=true','server.servlet.session.cookie.http-only=true','server.servlet.session.cookie.same-site=lax','spring.thymeleaf.cache=true','app.upload.dir=$'+'{ASURAS_UPLOAD_DIR}'])check(release.split(/\r?\n/).includes(line),'release '+line);
check(web.includes('CacheControl.noStore().cachePrivate()'),'private resource cache policy');
check(web.includes('toAbsolutePath().normalize().toUri()'),'portable filesystem URI');
check(ignore.includes('/uploads/')&&ignore.includes('/backups/')&&ignore.includes('/asurasCol/asuras-local.properties'),'ignore runtime and secrets');
const synthetic={
 'a.sql':'CREATE TABLE usuario (id int); INSERT INTO \x60usuario\x60 VALUES (1);',
 'b.sql':'CREATE TABLE t (id int);',
 'c.sql':'INSERT INTO categoria VALUES (1);',
 'uploads/private.jpg':'not read',
 'asurasCol/asuras-local.properties':'sensitive sentinel',
 'asurasCol/src/main/resources/application.properties':base,
 'asurasCol/src/main/resources/templates/x.html':'<script src="https://example.com/library.js"></script>'
};
const r=inventory(Object.keys(synthetic),p=>{if(p.includes('uploads/')||p.endsWith('asuras-local.properties'))throw Error('must never read private files');return synthetic[p]});
check(r.sql===3&&r.sqlConDatos===2&&r.sqlConTablasPersonales===1,'SQL counts');
check(r.uploads===1&&r.configLocalVersionada===1,'path-only inventory');
check(r.clavesDbNoConformes===0,'DB environment contract');
check(r.referenciasExternasPorHost['example.com']===1,'CDN host only');
check(!JSON.stringify(r).includes('sensitive sentinel')&&!JSON.stringify(r).includes('private.jpg')&&!JSON.stringify(r).includes('library.js'),'no private contents or paths');
check(r.warnings.length===4,'known risks reported');
const bad=inventory([],()=>base.replace('spring.datasource.password=$'+'{ASURAS_DB_PASSWORD}','spring.datasource.password=example-only'));
check(bad.clavesDbNoConformes===1&&!JSON.stringify(bad).includes('example-only'),'literal DB configuration detected without exposing value');
console.log(count+' comprobaciones de contrato RC1 correctas.');
