'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const { DatabaseSync } = require('node:sqlite');
const scrypt = promisify(crypto.scrypt);
process.umask(0o077);
const root = __dirname;
const dataDir = process.env.DATA_DIR || path.join(root, 'data');
fs.mkdirSync(dataDir, {recursive:true, mode:0o700});
const db = new DatabaseSync(path.join(dataDir, 'khata.sqlite'));
db.exec(`
 PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;
 CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY, name TEXT NOT NULL, business TEXT NOT NULL, email TEXT NOT NULL UNIQUE COLLATE NOCASE,
 mobile TEXT NOT NULL, password TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
 CREATE TABLE IF NOT EXISTS customers (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), name TEXT NOT NULL, mobile TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '');
 CREATE TABLE IF NOT EXISTS entries (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), customer_id INTEGER NOT NULL REFERENCES customers(id), kind TEXT NOT NULL CHECK(kind IN ('sale','payment')), amount INTEGER NOT NULL CHECK(amount>0), date TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', invoice INTEGER NOT NULL DEFAULT 0, voided INTEGER NOT NULL DEFAULT 0);
 CREATE TABLE IF NOT EXISTS expenses (id INTEGER PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), category TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount>0), date TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', voided INTEGER NOT NULL DEFAULT 0);
 CREATE INDEX IF NOT EXISTS customer_owner ON customers(user_id);
 CREATE INDEX IF NOT EXISTS entry_owner ON entries(user_id, customer_id);
 CREATE INDEX IF NOT EXISTS expense_owner ON expenses(user_id);
 CREATE INDEX IF NOT EXISTS session_expiry ON sessions(expires);
`);
const run=(sql,...args)=>db.prepare(sql).run(...args);
const all=(sql,...args)=>db.prepare(sql).all(...args);
const get=(sql,...args)=>db.prepare(sql).get(...args);
const error=(status,message)=>Object.assign(new Error(message),{status});
const tokenHash=s=>crypto.createHash('sha256').update(s).digest('hex');
const safeEqual=(a,b)=>a.length===b.length && crypto.timingSafeEqual(a,b);
async function hashPassword(password) {
 const salt=crypto.randomBytes(16).toString('hex');
 const hash=await scrypt(password,salt,64);
 return salt+':'+hash.toString('hex');
}
async function checkPassword(password,encoded) {
 const [salt,expected]=encoded.split(':');
 return safeEqual(await scrypt(password,salt,64),Buffer.from(expected,'hex'));
}
function str(v,label,max=200,required=true) {
 if(typeof v!=='string') throw error(400,label+' is invalid.');
 const s=v.trim();
 if((required&&!s)||s.length>max) throw error(400,label+' is invalid.');
 return s;
}
function email(v){const s=str(v,'Email',254).toLowerCase();if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s))throw error(400,'Enter a valid email.');return s;}
function phone(v,required=false){const s=str(v??'','Mobile',20,required).replace(/[\s-]/g,'');if(s&&!/^(?:\+91)?[6-9]\d{9}$/.test(s))throw error(400,'Enter a valid Indian mobile number.');return s.replace(/^\+91/,'');}
function password(v){if(typeof v!=='string'||v.length<8||v.length>128)throw error(400,'Password must be 8–128 characters.');return v;}
function amount(v){if(typeof v!=='string'||!/^\d{1,9}(\.\d{1,2})?$/.test(v))throw error(400,'Enter a positive amount with up to two decimals.');const [a,b='']=v.split('.');const n=Number(a)*100+Number(b.padEnd(2,'0'));if(n<=0)throw error(400,'Amount must be greater than zero.');return n;}
function date(v){if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))throw error(400,'Enter a valid date.');const d=new Date(v+'T00:00:00Z');if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==v||v<'1900-01-01'||v>'2100-12-31')throw error(400,'Enter a valid date.');return v;}
function id(v){const n=Number(v);if(!Number.isSafeInteger(n)||n<1)throw error(400,'Invalid record.');return n;}
const profile=u=>({id:u.id,name:u.name,business:u.business,email:u.email,mobile:u.mobile});
const token=req=>req.headers.cookie?.match(/(?:^|;\s*)dk_session=([a-f0-9]{64})(?:;|$)/)?.[1];
function user(req){
 const t=token(req); if(!t)return null;
 return get('SELECT u.* FROM users u JOIN sessions s ON u.id=s.user_id WHERE s.token=? AND s.expires>?',tokenHash(t),Date.now())||null;
}
const secure=process.env.NODE_ENV==='production';
function cookie(res,value,age){res.setHeader('Set-Cookie','dk_session='+value+'; Path=/; HttpOnly; SameSite=Lax'+(secure?'; Secure':'')+(age!==undefined?'; Max-Age='+age:''));}
function session(req,res,userId,remember){
 const old=token(req);if(old)run('DELETE FROM sessions WHERE token=?',tokenHash(old));
 run('DELETE FROM sessions WHERE expires<=?',Date.now());
 const t=crypto.randomBytes(32).toString('hex'), secs=remember?30*86400:86400;
 run('INSERT INTO sessions VALUES (?,?,?)',tokenHash(t),userId,Date.now()+secs*1000);
 cookie(res,t,remember?secs:undefined);
}
const attempts=new Map();
function limit(req,key){
 const now=Date.now();for(const [k,v] of attempts)if(v.until<now)attempts.delete(k);
 const k=(req.socket.remoteAddress||'')+':'+key;const v=attempts.get(k)||{count:0,until:now+15*60000};
 if(++v.count>15)throw error(429,'Too many attempts. Try again in 15 minutes.');attempts.set(k,v);
}
function json(res,status,body){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(body));}
async function body(req){
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw error(415,'JSON required.');
 const origin=req.headers.origin;
 let sameOrigin=true; if(origin){try{sameOrigin=new URL(origin).host===req.headers.host;}catch{sameOrigin=false;}}
 if(req.headers['sec-fetch-site']==='cross-site'||!sameOrigin)throw error(403,'Cross-site request rejected.');
 let s='';for await(const chunk of req){s+=chunk;if(Buffer.byteLength(s)>16384)throw error(413,'Request too large.');}
 let data;try{data=JSON.parse(s);}catch{throw error(400,'Invalid JSON.');}
 if(!data||typeof data!=='object'||Array.isArray(data))throw error(400,'Invalid JSON.');return data;
}
const ownedCustomer=(uid,cid)=>get('SELECT * FROM customers WHERE user_id=? AND id=?',uid,id(cid));
function state(uid){
 const customers=all(`SELECT c.id,c.name,c.mobile,c.notes,COALESCE(SUM(CASE WHEN e.kind='sale' THEN e.amount ELSE -e.amount END),0) balance,
 COALESCE(SUM(CASE WHEN e.kind='sale' THEN e.amount ELSE 0 END),0) sales,
 COALESCE(SUM(CASE WHEN e.kind='payment' THEN e.amount ELSE 0 END),0) payments
 FROM customers c LEFT JOIN entries e ON e.customer_id=c.id AND e.user_id=c.user_id AND e.voided=0 WHERE c.user_id=? GROUP BY c.id ORDER BY c.name COLLATE NOCASE`,uid);
 const entries=all('SELECT e.id,e.customer_id,c.name customer,e.kind,e.amount,e.date,e.note,e.invoice,e.voided FROM entries e JOIN customers c ON c.id=e.customer_id AND c.user_id=e.user_id WHERE e.user_id=? ORDER BY e.date DESC,e.id DESC',uid);
 const expenses=all('SELECT id,category,amount,date,note,voided FROM expenses WHERE user_id=? ORDER BY date DESC,id DESC',uid);
 return {customers,entries,expenses};
}
async function api(req,res,url){
 const route=url.pathname, method=req.method;
 if(route==='/api/health'&&method==='GET')return json(res,200,{ok:true});
 const data=method==='POST'||method==='PATCH'?await body(req):null;
 if(route==='/api/signup'&&method==='POST'){
  limit(req,'signup');
  const name=str(data.fullName,'Full name',100), business=str(data.businessName,'Business name',120), mail=email(data.email), mobile=phone(data.mobile,true), pass=password(data.password);
  if(get('SELECT id FROM users WHERE email=?',mail))throw error(409,'An account already exists with this email.');
  const hashed=await hashPassword(pass);
  let created;try{created=run('INSERT INTO users(name,business,email,mobile,password) VALUES(?,?,?,?,?)',name,business,mail,mobile,hashed);}catch(e){if(String(e.message).includes('UNIQUE'))throw error(409,'An account already exists with this email.');throw e;}
  session(req,res,Number(created.lastInsertRowid),false);return json(res,201,{ok:true});
 }
 if(route==='/api/login'&&method==='POST'){
  const mail=email(data.email);limit(req,'login');limit(req,'login:'+mail);
  const u=get('SELECT * FROM users WHERE email=?',mail);
  const p=typeof data.password==='string'&&data.password.length<=128?data.password:'';
  if(!u){await scrypt(p,'invalid-account-placeholder',64);throw error(401,'Email or password is incorrect.');}
  if(!await checkPassword(p,u.password))throw error(401,'Email or password is incorrect.');
  session(req,res,u.id,data.remember===true);return json(res,200,{ok:true});
 }
 const u=user(req);if(!u)throw error(401,'Please sign in.');
 if(route==='/api/logout'&&method==='POST'){run('DELETE FROM sessions WHERE token=?',tokenHash(token(req)));cookie(res,'',0);return json(res,200,{ok:true});}
 if(route==='/api/state'&&method==='GET')return json(res,200,{user:profile(u),...state(u.id)});
 if(route==='/api/customers'&&method==='POST'){
  const r=run('INSERT INTO customers(user_id,name,mobile,notes) VALUES(?,?,?,?)',u.id,str(data.name,'Name',120),phone(data.mobile),str(data.notes??'','Notes',500,false));
  return json(res,201,{id:Number(r.lastInsertRowid)});
 }
 if(route==='/api/customers'&&method==='PATCH'){
  if(!ownedCustomer(u.id,data.id))throw error(404,'Customer not found.');
  run('UPDATE customers SET name=?,mobile=?,notes=? WHERE user_id=? AND id=?',str(data.name,'Name',120),phone(data.mobile),str(data.notes??'','Notes',500,false),u.id,id(data.id));
  return json(res,200,{ok:true});
 }
 if(route==='/api/entries'&&method==='POST'){
  const c=ownedCustomer(u.id,data.customer_id);if(!c)throw error(404,'Customer not found.');
  if(!['sale','payment'].includes(data.kind))throw error(400,'Invalid entry type.');
  const invoice=data.invoice===true&&data.kind==='sale'?1:0;
  const r=run('INSERT INTO entries(user_id,customer_id,kind,amount,date,note,invoice) VALUES(?,?,?,?,?,?,?)',u.id,c.id,data.kind,amount(data.amount),date(data.date),str(data.note??'','Note',500,false),invoice);
  return json(res,201,{id:Number(r.lastInsertRowid)});
 }
 if(route==='/api/expenses'&&method==='POST'){
  const r=run('INSERT INTO expenses(user_id,category,amount,date,note) VALUES(?,?,?,?,?)',u.id,str(data.category,'Category',80),amount(data.amount),date(data.date),str(data.note??'','Note',500,false));
  return json(res,201,{id:Number(r.lastInsertRowid)});
 }
 if((route==='/api/entries/void'||route==='/api/expenses/void')&&method==='POST'){
  const table=route.includes('entries')?'entries':'expenses';
  const r=run('UPDATE '+table+' SET voided=1 WHERE id=? AND user_id=? AND voided=0',id(data.id),u.id);
  if(!r.changes)throw error(404,'Record not found or already voided.');return json(res,200,{ok:true});
 }
 if(route==='/api/profile'&&method==='PATCH'){
  run('UPDATE users SET name=?,business=?,mobile=? WHERE id=?',str(data.name,'Name',100),str(data.business,'Business name',120),phone(data.mobile,true),u.id);
  return json(res,200,{ok:true});
 }
 if(route==='/api/password'&&method==='POST'){
  limit(req,'password:'+u.id);
  if(typeof data.current!=='string'||data.current.length>128||!await checkPassword(data.current,u.password))throw error(400,'Current password is incorrect.');
  run('UPDATE users SET password=? WHERE id=?',await hashPassword(password(data.password)),u.id);
  run('DELETE FROM sessions WHERE user_id=?',u.id);session(req,res,u.id,false);return json(res,200,{ok:true});
 }
 throw error(404,'Endpoint not found.');
}
const files=new Set(['index.html','login.html','signup.html','dashboard.html','auth-script.js','auth-style.css','dashboard-script.js','dashboard-style.css','script.js','style.css']);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8'};
const server=http.createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Frame-Options','DENY');
 res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https://i.pravatar.cc; connect-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'");
 try{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname.startsWith('/api/'))return await api(req,res,url);
  if(req.method!=='GET'&&req.method!=='HEAD')throw error(405,'Method not allowed.');
  const file=url.pathname==='/'?'index.html':url.pathname.slice(1);
  if(!files.has(file))throw error(404,'Not found.');
  if(file==='dashboard.html'&&!user(req)){res.writeHead(302,{Location:'/login.html','Cache-Control':'no-store'});return res.end();}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)],'Cache-Control':'no-store'});
  if(req.method==='HEAD')return res.end();
  if(process.env.DEMO_MODE==='1'&&file.endsWith('.html')){
   const notice='<p role="note" style="background:#fff3cd;color:#664d03;border:1px solid #ffecb5;border-radius:8px;padding:10px 14px;margin:12px 0;font-size:14px;line-height:1.5"><strong>Free hosting demo:</strong> Use fictional details only. Accounts and ledger records may be erased when the server sleeps, restarts, or redeploys.</p>';
   let html=fs.readFileSync(path.join(root,file),'utf8');
   if(file==='index.html')html=html.replace('<div class="hero-btns">',notice+'<div class="hero-btns">');
   else if(file==='dashboard.html')html=html.replace('<div class="dashboard-content">','<div class="dashboard-content">'+notice);
   else html=html.replace(/<form class="auth-form[^"]*"[^>]*>/,tag=>tag+notice);
   return res.end(html);
  }
  fs.createReadStream(path.join(root,file)).pipe(res);
 }catch(e){if(!e.status)console.error(e);if(!res.headersSent)json(res,e.status||500,{error:e.status?e.message:'Something went wrong. Please try again.'});else res.end();}
});
const port=Number(process.env.PORT||3000);
server.listen(port,'0.0.0.0',()=>console.log('Digital Khata running on port '+server.address().port));
