const assert=require('node:assert/strict'),fs=require('node:fs');
global.window=global;
eval(fs.readFileSync('asurasCol/src/main/resources/static/js/aurora-home-photos.js','utf8'));
const P=window.AuroraHomePhotos;
let count=0;function check(v){assert.ok(v);count++;}
const id='w-aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',id2='w-bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const jpeg=new Blob(['test'],{type:'image/jpeg'}),png=new Blob(['test'],{type:'image/png'});
const response=(blob=jpeg,status=200)=>({ok:status===200,status,headers:{get:()=>blob.type},blob:async()=>blob});
(async()=>{
 let owner={account:'1',scope:'s'},requests=[],revoked=[],serial=0;
 let transport=async()=>response();
 const reader=P.create({base:'/',identity:()=>owner,request:(...args)=>{requests.push(args);return transport(...args)},urls:{createObjectURL:()=> 'blob:'+ ++serial,revokeObjectURL:u=>revoked.push(u)},timeoutMs:20});
 check(P.validFile(jpeg));check(P.validFile(png));check(!P.validFile(new Blob(['x'],{type:'image/svg+xml'})));check(!P.validFile(new Blob([],{type:'image/jpeg'})));check(!P.validFile(new Blob([new Uint8Array(3*1024*1024+1)],{type:'image/png'})));
 check(await reader.refresh([id]));check(reader.get(id)==='blob:1');check(requests[0][0].endsWith('/photos/'+id));check(requests[0][1].cache==='no-store');check(requests[0][1].credentials==='same-origin');check(requests[0][1].headers['X-Aurora-Scope']==='s');
 const already=requests.length;check(await reader.refresh([id],[]));check(reader.get(id)==='blob:1');check(requests.length===already);
 check(await reader.refresh([id2]));check(revoked.includes('blob:1'));check(!reader.get(id));check(reader.get(id2)==='blob:2');
 owner={account:'2',scope:'q'};check(!reader.get(id2));check(revoked.includes('blob:2'));
 transport=async()=>response(png);check(await reader.refresh([id]));check(!reader.get(id));
 transport=async()=>response(jpeg,403);check(!(await reader.refresh([id])));check(!reader.get(id));
 transport=async()=>response(new Blob([new Uint8Array(1024*1024+1)],{type:'image/jpeg'}));check(await reader.refresh([id]));check(!reader.get(id));
 const n=requests.length;check(!(await reader.refresh(['bad'])));check(!(await reader.refresh([id,id])));check(requests.length===n);
 let resolve;transport=()=>new Promise(r=>resolve=r);const late=reader.refresh([id]);reader.clear();check(!(await late));resolve(response());await Promise.resolve();check(!reader.get(id));
 transport=()=>new Promise(()=>{});check(!(await reader.refresh([id])));check(!reader.get(id));reader.close();check(!(await reader.refresh([id])));
 console.log(count+' comprobaciones Aurora Home Photos correctas.');
})().catch(e=>{console.error(e);process.exitCode=1;});
