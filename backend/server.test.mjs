import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
test('local accounts and billing safety',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'phanton-local-'));
 const port=18787,origin='http://127.0.0.1:'+port;
 const child=spawn(process.execPath,['backend/server.mjs'],{env:{...process.env,PORT:String(port),PHANTON_DATA_DIR:dir},stdio:['ignore','pipe','pipe']});
 try{
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('server exited')}),new Promise((_,reject)=>setTimeout(()=>reject(Error('startup timeout')),5000).unref())]);
  const request=(path,method='GET',data,cookie,source=origin)=>fetch(origin+path,{method,headers:{Origin:source,...(data?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{})},...(data?{body:JSON.stringify(data)}:{})});
  const credentials={email:'test@example.invalid',password:'test-only-password'};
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
  assert.equal((await request('/api/checkout','POST',{},cookie)).status,503);
  assert.equal((await request('/api/webhook','POST',{})).status,503);
  assert.equal((await request('/api/logout','POST',undefined,cookie)).status,200);
  assert.equal((await request('/api/me','GET',undefined,cookie)).status,401);
 }finally{child.kill();await once(child,'exit');}
});
