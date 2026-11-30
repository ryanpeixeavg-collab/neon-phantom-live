import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { DatabaseSync } from 'node:sqlite';
test('local accounts and billing safety',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'phanton-local-'));
 const port=18787,origin='http://127.0.0.1:'+port;
 const child=spawn(process.execPath,['backend/server.mjs'],{env:{...process.env,PORT:String(port),PHANTON_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 try{
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('server exited')}),new Promise((_,reject)=>setTimeout(()=>reject(Error('startup timeout')),5000).unref())]);
  const request=(path,method='GET',data,cookie,source=origin)=>fetch(origin+path,{method,headers:{Origin:source,...(data?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})},...(data?{body:JSON.stringify(data)}:{})});
  const credentials={email:'test@example.invalid',password:'test-only-password'};
  const page=await request('/');assert.equal(page.status,200);assert.match(await page.text(),/Laboratório|LABORATÓRIO/);assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);assert.equal((await request('/backend/server.mjs')).status,404);assert.equal((await request('/api/me/payments')).status,401);
  assert.equal((await request('/api/me')).status,401);
  assert.equal((await request('/api/register','POST',credentials,undefined,'http://invalid.example')).status,403);
  assert.equal((await request('/api/register','POST',{...credentials,password:'short'})).status,400);
  assert.equal((await request('/api/register','POST',{...credentials,role:'admin',plan:'vip_plus'})).status,201);
  assert.equal((await request('/api/register','POST',credentials)).status,409);
  assert.equal((await request('/api/login','POST',{...credentials,password:'incorrect-password'})).status,401);
  const login=await request('/api/login','POST',credentials);assert.equal(login.status,200);
  const cookie=login.headers.get('set-cookie').split(';')[0];
  const me=await (await request('/api/me','GET',undefined,cookie)).json();
  assert.equal(me.role,'customer');assert.equal(me.plan,'free');assert.equal(me.billingEnabled,false);
  assert.equal((await request('/api/admin/finance','GET',undefined,cookie)).status,403);
  assert.deepEqual((await (await request('/api/me/payments','GET',undefined,cookie)).json()).payments,[]);
  const db=new DatabaseSync(join(dir,'accounts.sqlite'));try{const user=db.prepare('SELECT id FROM users WHERE email=?').get(credentials.email);db.prepare('UPDATE users SET role=? WHERE id=?').run('admin',user.id);const admin=await request('/api/admin/finance','GET',undefined,cookie);assert.equal(admin.status,200);assert.equal((await admin.json()).billingEnabled,false);db.prepare('UPDATE users SET role=? WHERE id=?').run('customer',user.id);}finally{db.close();}
  const fixture=new DatabaseSync(join(dir,'accounts.sqlite'));
  try{
   const {id}=fixture.prepare('SELECT id FROM users WHERE email=?').get(credentials.email);
   const put=fixture.prepare('INSERT INTO subscriptions(user_id,plan,state,valid_until) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET plan=excluded.plan,state=excluded.state,valid_until=excluded.valid_until');
   const getPlan=async()=>(await (await request('/api/me','GET',undefined,cookie)).json()).plan;
   put.run(id,'vip','active',Date.now()+60000);assert.equal(await getPlan(),'vip');
   put.run(id,'vip_plus','active',Date.now()+60000);assert.equal(await getPlan(),'vip_plus');
   put.run(id,'vip_plus','active',Date.now()-1000);assert.equal(await getPlan(),'free');
   for(const state of ['canceled','expired','past_due','refunded']){put.run(id,'vip',state,Date.now()+60000);assert.equal(await getPlan(),'free');}
   fixture.prepare('INSERT INTO payments VALUES(?,?,?,?,?,?)').run('fixture-brl',id,'BRL',4990,'paid',Date.now());
   fixture.prepare('INSERT INTO payments VALUES(?,?,?,?,?,?)').run('fixture-usd',id,'USD',1799,'refunded',Date.now());
   const history=(await (await request('/api/me/payments','GET',undefined,cookie)).json()).payments;
   assert.equal(history.length,2);assert.ok(history.some(x=>x.currency==='BRL'&&x.amountMinor===4990&&x.state==='paid'));assert.ok(history.some(x=>x.currency==='USD'&&x.amountMinor===1799&&x.state==='refunded'));
   fixture.prepare('UPDATE users SET role=? WHERE id=?').run('admin',id);
   const finance=await (await request('/api/admin/finance','GET',undefined,cookie)).json();
   assert.equal(finance.amounts.length,2);assert.equal(finance.active.length,0);assert.equal(finance.billingEnabled,false);
   fixture.prepare('UPDATE users SET role=? WHERE id=?').run('customer',id);
  }finally{fixture.close();}
  assert.equal((await request('/api/checkout','POST',{},cookie)).status,503);
  assert.equal((await request('/api/webhook','POST',{})).status,503);
  assert.equal((await request('/api/logout','POST',undefined,cookie)).status,200);
  assert.equal((await request('/api/me','GET',undefined,cookie)).status,401);
 }finally{if(child.exitCode===null&&child.signalCode===null){const done=once(child,'exit');child.kill();await done;}rmSync(dir,{recursive:true,force:true});}
});
