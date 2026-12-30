'use strict';
const {test,after,before}=require('node:test');
const assert=require('node:assert/strict');
const {spawn}=require('node:child_process');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const data=fs.mkdtempSync(path.join(os.tmpdir(),'dk-test-'));
let child,base;
async function start(){
 child=spawn(process.execPath,['server.js'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,PORT:'0',DATA_DIR:data,NODE_ENV:'test',DEMO_MODE:'1'},stdio:['ignore','pipe','pipe']});
 await new Promise((resolve,reject)=>{child.stdout.on('data',chunk=>{const m=String(chunk).match(/port (\d+)/);if(m){base='http://127.0.0.1:'+m[1];resolve();}});child.on('error',reject);child.on('exit',code=>reject(Error('Server exited '+code)));});
}
async function stop(){if(!child||child.exitCode!==null)return;await new Promise(r=>{child.once('exit',r);child.kill();});}
before(start);after(async()=>{await stop();fs.rmSync(data,{recursive:true,force:true});});
async function call(route,method='GET',data,cookie,extra={}){
 const r=await fetch(base+route,{method,headers:{...(data?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),...extra},body:data?JSON.stringify(data):undefined,redirect:'manual'});
 const body=await r.json().catch(()=>null);return {status:r.status,body,cookie:r.headers.get('set-cookie')?.split(';')[0],headers:r.headers};
}
const signup=email=>call('/api/signup','POST',{fullName:'Test Owner',businessName:'Test Shop',email,mobile:'9876543210',password:'test-pass-123'});
test('real auth, ledger totals, ownership, validation, void history, restart persistence',async()=>{
 assert.match(await (await fetch(base+'/')).text(),/Free hosting demo/);
 assert.match(await (await fetch(base+'/signup.html')).text(),/Use fictional details only/);
 assert.equal((await call('/api/state')).status,401);
 assert.equal((await fetch(base+'/dashboard.html',{redirect:'manual'})).status,302);
 assert.equal((await fetch(base+'/data/khata.sqlite')).status,404);
 const a=await signup('a@example.com');assert.equal(a.status,201);assert.ok(a.cookie);
 assert.equal((await signup('a@example.com')).status,409);
 assert.equal((await call('/api/login','POST',{email:'a@example.com',password:'wrong'})).status,401);
 const b=await signup('b@example.com');assert.equal(b.status,201);
 const c=await call('/api/customers','POST',{name:'Sample Customer',mobile:'9876543210',notes:'<script>unsafe</script>'},a.cookie);assert.equal(c.status,201);
 const cid=c.body.id;
 const entry=(kind,amount,invoice=false,cookie=a.cookie)=>call('/api/entries','POST',{customer_id:cid,kind,amount,date:'2026-12-30',note:'Feed purchase',invoice},cookie);
 assert.equal((await entry('sale','0')).status,400);
 assert.equal((await entry('sale','12.345')).status,400);
 assert.equal((await entry('sale','30000',true,b.cookie)).status,404);
 assert.equal((await call('/api/customers','PATCH',{id:cid,name:'Stolen',notes:''},b.cookie)).status,404);
 const sale=await entry('sale','30000',true);assert.equal(sale.status,201);
 const payment=await entry('payment','10000.25');assert.equal(payment.status,201);
 const expense=await call('/api/expenses','POST',{category:'Transport',amount:'1200.50',date:'2026-12-30'},a.cookie);assert.equal(expense.status,201);
 let s=await call('/api/state','GET',undefined,a.cookie);assert.equal(s.body.customers[0].balance,1999975);assert.equal(s.body.customers[0].sales,3000000);assert.equal(s.body.customers[0].payments,1000025);assert.equal(s.body.entries[1].invoice,1);assert.equal(s.body.expenses[0].amount,120050);
 const other=await call('/api/state','GET',undefined,b.cookie);assert.deepEqual(other.body.customers,[]);assert.deepEqual(other.body.entries,[]);
 assert.equal((await call('/api/entries/void','POST',{id:payment.body.id},b.cookie)).status,404);
 assert.equal((await call('/api/entries/void','POST',{id:payment.body.id},a.cookie)).status,200);
 s=await call('/api/state','GET',undefined,a.cookie);assert.equal(s.body.customers[0].balance,3000000);assert.equal(s.body.entries[0].voided,1);
 assert.equal((await call('/api/expenses/void','POST',{id:expense.body.id},a.cookie)).status,200);
 assert.equal((await call('/api/customers','POST',{name:'Malicious'},a.cookie,{Origin:'https://evil.example'})).status,403);
 await stop();await start();
 s=await call('/api/state','GET',undefined,a.cookie);assert.equal(s.body.customers[0].balance,3000000);
 assert.equal((await call('/api/logout','POST',{},a.cookie)).status,200);
 assert.equal((await call('/api/state','GET',undefined,a.cookie)).status,401);
 const login=await call('/api/login','POST',{email:'a@example.com',password:'test-pass-123',remember:true});assert.equal(login.status,200);assert.match(login.headers.get('set-cookie'),/HttpOnly/);
});
