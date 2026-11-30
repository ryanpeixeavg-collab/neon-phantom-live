import { createServer } from 'node:http';
import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const dir=resolve(process.env.PHANTON_DATA_DIR || 'private-data');
mkdirSync(dir,{recursive:true,mode:0o700});
const db=new DatabaseSync(resolve(dir,'accounts.sqlite'));
db.exec(`PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,salt TEXT NOT NULL,password_hash TEXT NOT NULL,role TEXT NOT NULL DEFAULT 'customer' CHECK(role IN ('customer','admin')),created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(hash TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS subscriptions(user_id TEXT PRIMARY KEY REFERENCES users(id),plan TEXT NOT NULL CHECK(plan IN ('vip','vip_plus')),state TEXT NOT NULL CHECK(state IN ('active','canceled','expired','past_due','refunded')),valid_until INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS payments(id TEXT PRIMARY KEY,user_id TEXT NOT NULL REFERENCES users(id),currency TEXT NOT NULL CHECK(currency IN ('BRL','USD')),amount_minor INTEGER NOT NULL CHECK(amount_minor>0),state TEXT NOT NULL CHECK(state IN ('paid','refunded')),created_at INTEGER NOT NULL);`);
const hash=x=>createHash('sha256').update(x).digest('hex');
const derive=(password,salt)=>scryptSync(password,Buffer.from(salt,'hex'),64);
const valid=(email,password)=>typeof email==='string'&&email.length<=254&&email.endsWith('.invalid')&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&typeof password==='string'&&password.length>=12&&password.length<=128;
const port=Number(process.env.PORT||8787);
if(!Number.isInteger(port)||port<1024||port>65535)throw Error('Invalid local port');
const origin='http://127.0.0.1:'+port;
const assets=new Map([['/',['local.html','text/html; charset=utf-8']],['/local.js',['local.js','text/javascript; charset=utf-8']],['/local.css',['local.css','text/css; charset=utf-8']]]);
const csp="default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
let windowStart=Date.now(),attempts=0;
function answer(res,status,data,headers={}){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers});res.end(JSON.stringify(data));}
async function body(req){if(String(req.headers['content-type']||'').split(';')[0].trim().toLowerCase()!=='application/json')throw Error('Invalid content type');let size=0;const chunks=[];for await(const chunk of req){size+=chunk.length;if(size>4096)throw Error('Request too large');chunks.push(chunk);}const data=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(!data||typeof data!=='object'||Array.isArray(data))throw Error('Invalid JSON');return data;}
function session(req){const token=String(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith('phanton_session='))?.slice('phanton_session='.length);if(!token||!/^[a-f0-9]{64}$/.test(token))return null;return db.prepare('SELECT users.id,users.email,users.role,sessions.hash FROM sessions JOIN users ON users.id=sessions.user_id WHERE sessions.hash=? AND expires_at>?').get(hash(token),Date.now())||null;}
function entitlement(id){const s=db.prepare('SELECT plan,state,valid_until FROM subscriptions WHERE user_id=?').get(id);return s?.state==='active'&&s.valid_until>Date.now()?s.plan:'free';}
const server=createServer(async(req,res)=>{
 try{
  if(req.headers.host!=='127.0.0.1:'+port)return answer(res,403,{error:'local_only'});
  const path=new URL(req.url,origin).pathname,method=req.method;
  if(method==='GET'&&assets.has(path)){const [file,type]=assets.get(path);const content=readFileSync(fileURLToPath(new URL('./ui/'+file,import.meta.url)));res.writeHead(200,{'Content-Type':type,'Content-Security-Policy':csp,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});return res.end(content);}
  if(method==='POST'&&req.headers.origin!==origin)return answer(res,403,{error:'origin'});
  if(method==='POST'&&['/api/register','/api/login'].includes(path)){
   if(Date.now()-windowStart>60000){windowStart=Date.now();attempts=0;}if(++attempts>10)return answer(res,429,{error:'rate_limit'});
   const data=await body(req);const email=typeof data.email==='string'?data.email.trim().toLowerCase():null;const password=data.password;
   if(!valid(email,password))return answer(res,400,{error:'invalid_credentials'});
   if(path==='/api/register'){
    if(db.prepare('SELECT id FROM users WHERE email=?').get(email))return answer(res,409,{error:'account_unavailable'});
    const salt=randomBytes(16).toString('hex');db.prepare('INSERT INTO users(id,email,salt,password_hash,created_at) VALUES(?,?,?,?,?)').run(randomBytes(16).toString('hex'),email,salt,derive(password,salt).toString('hex'),Date.now());return answer(res,201,{created:true,plan:'free'});
   }
   const user=db.prepare('SELECT * FROM users WHERE email=?').get(email);const derived=derive(password,user?.salt||'0'.repeat(32));const expected=Buffer.from(user?.password_hash||'0'.repeat(128),'hex');if(!timingSafeEqual(derived,expected)||!user)return answer(res,401,{error:'invalid_credentials'});
   const token=randomBytes(32).toString('hex');db.prepare('DELETE FROM sessions WHERE expires_at<=?').run(Date.now());db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(hash(token),user.id,Date.now()+3600000);return answer(res,200,{authenticated:true,plan:entitlement(user.id)},{'Set-Cookie':'phanton_session='+token+'; HttpOnly; SameSite=Strict; Path=/; Max-Age=3600'});
  }
  const user=session(req);
  if(method==='GET'&&path==='/api/me'){if(!user)return answer(res,401,{error:'authentication_required'});return answer(res,200,{email:user.email,role:user.role,plan:entitlement(user.id),billingEnabled:false});}
  if(method==='GET'&&path==='/api/me/payments'){if(!user)return answer(res,401,{error:'authentication_required'});const payments=db.prepare('SELECT currency,amount_minor AS amountMinor,state,created_at AS createdAt FROM payments WHERE user_id=? ORDER BY created_at DESC LIMIT 100').all(user.id);return answer(res,200,{payments,billingEnabled:false});}
  if(method==='POST'&&path==='/api/logout'){if(user)db.prepare('DELETE FROM sessions WHERE hash=?').run(user.hash);return answer(res,200,{loggedOut:true},{'Set-Cookie':'phanton_session=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'});}
  if(method==='GET'&&path==='/api/admin/finance'){
   if(!user)return answer(res,401,{error:'authentication_required'});if(user.role!=='admin')return answer(res,403,{error:'forbidden'});
   const customers=db.prepare("SELECT COUNT(*) AS total FROM users WHERE role='customer'").get().total;
   const active=db.prepare("SELECT plan,COUNT(*) AS total FROM subscriptions WHERE state='active' AND valid_until>? GROUP BY plan").all(Date.now());
   const amounts=db.prepare("SELECT currency,state,SUM(amount_minor) AS amountMinor,COUNT(*) AS total FROM payments GROUP BY currency,state").all();
   return answer(res,200,{customers,active,amounts,billingEnabled:false});
  }
  if(path.startsWith('/api/checkout')||path.startsWith('/api/webhook'))return answer(res,503,{error:'billing_disabled'});
  return answer(res,404,{error:'not_found'});
 }catch{if(!res.headersSent)answer(res,400,{error:'request_rejected'});else res.end();}
});
server.requestTimeout=15000;
server.headersTimeout=10000;
server.listen(port,'127.0.0.1',()=>console.log('PHANTON local prototype: '+origin));
