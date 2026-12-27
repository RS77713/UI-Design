import { test,after,before } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { connect,one } from '../server/db.js';
import { createApp } from '../server/app.js';

let db,server,base,first,second;
const origin='https://practice.example';
const credentials={ email:'practice@example.test', password:randomUUID() };
const api=(path,data,cookie='',headers={})=>fetch(base+'/api/'+path,{
  method:data?'POST':'GET',body:data?JSON.stringify(data):undefined,
  headers:{origin,cookie,'content-type':'application/json','x-stockstart':'web',...headers}
});
const getMe=async cookie=>(await api('me',null,cookie)).json();
const session=response=>response.headers.get('set-cookie').split(';')[0];
before(async()=>{
  db=await connect({directory:'memory://'});
  const provider={exchange:async()=>({date:'2026-01-01',rate:.92}),quote:async()=>{throw new Error('offline');}};
  server=createApp(db,{origin,apiKey:'test-only',provider}).listen(0,'127.0.0.1');
  await once(server,'listening');
  base='http://127.0.0.1:'+server.address().port;
});
after(async()=>{server?.close();await db?.close();});
test('health endpoint checks the database without a user session',async()=>{
  const response=await fetch(base+'/healthz');
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{ok:true});
});
test('public HTML, metadata, sitemaps and private route redirects',async()=>{
  for(const path of ['/portfolio','/alerts']){
    const res=await fetch(base+path,{redirect:'manual'});
    assert.equal(res.status,302);
    assert.equal(res.headers.get('location'),'/login?next='+path);
  }
  assert.equal((await api('me')).status,401);
  const sitemap=await (await fetch(base+'/sitemap.xml')).text();
  assert.ok(!sitemap.includes('/portfolio'));
  const titles=new Set();
  for(const [,path] of sitemap.matchAll(/<loc>https:\/\/practice\.example(.*?)<\/loc>/g)){
    const html=await (await fetch(base+path)).text();
    assert.match(html,/og:description/);
    assert.equal(html.match(/<h1>/g).length,1);
    titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
  }
  assert.equal(titles.size,11);
  assert.match(await (await fetch(base+'/robots.txt')).text(),/Sitemap/);
});
test('password rules and origin checks',async()=>{
  assert.equal((await api('register',{...credentials,password:'short'})).status,400);
  assert.equal((await api('register',credentials,'',{origin:'https://other.example'})).status,403);
});
test('two accounts, session cookies, stored hash and failed login',async()=>{
  const result=await api('register',credentials);
  assert.equal(result.status,200);
  assert.match(result.headers.get('set-cookie'),/__Host-stockstart=.*HttpOnly.*Secure.*SameSite=Lax/);
  first=session(result);
  second=session(await api('register',{...credentials,email:'another@example.test'}));
  const row=await one(db,'SELECT password_hash FROM accounts LIMIT 1',[]);
  assert.ok(!row.password_hash.includes(credentials.password));
  assert.equal((await api('login',{...credentials,password:randomUUID()})).status,401);
  assert.equal((await api('register',credentials)).status,409);
});
test('watchlist persists across sessions and stays private',async()=>{
  assert.equal((await api('watchlist',{symbol:'NVDA',watching:true},first)).status,200);
  const otherSession=session(await api('login',credentials));
  assert.deepEqual((await getMe(otherSession)).watchlist,['NVDA']);
  assert.deepEqual((await getMe(second)).watchlist,[]);
});
test('alert input rules, ownership, pause and remove',async()=>{
  for (const target of [-10,0,1.005,'50',1000001]) assert.equal((await api('alerts',{symbol:'AAPL',target},first)).status,400);
  const {id}=await (await api('alerts',{symbol:'AAPL',target:160.55},first)).json();
  assert.equal((await api('alerts/'+id,{action:'remove'},second)).status,404);
  assert.equal((await api('alerts/'+id,{action:'disable'},first)).status,200);
  assert.equal((await getMe(first)).alerts[0].enabled,false);
  assert.equal((await api('alerts/'+id,{action:'remove'},first)).status,200);
  assert.equal((await getMe(first)).alerts.length,0);
});
test('practice purchases use server price, reject invalid quantities and ignore duplicates',async()=>{
  const order={symbol:'AAPL',shares:2,price:1,requestId:randomUUID()};
  for (const shares of [-1,0,1.5,'1']) assert.equal((await api('buy',{...order,shares},first)).status,400);
  const results=await Promise.all([api('buy',order,first),api('buy',order,first)]);
  assert.deepEqual(results.map(r=>r.status),[200,200]);
  assert.equal((await getMe(first)).cash,700);
  assert.equal((await getMe(first)).trades.length,1);
  assert.equal((await getMe(second)).cash,1000);
});
test('concurrent purchases cannot overdraw cash and refused orders roll back',async()=>{
  const orders=await Promise.all([1,2].map(()=>api('buy',{symbol:'MSFT',shares:2,requestId:randomUUID()},first)));
  assert.deepEqual(orders.map(r=>r.status).sort(),[200,409]);
  const data=await getMe(first);
  assert.equal(data.cash,100);
  assert.equal(data.trades.length,2);
});
test('external success and provider failure with safe feedback',async()=>{
  assert.equal((await (await api('exchange')).json()).rate,.92);
  assert.equal((await api('quote/UNKNOWN')).status,404);
  assert.equal((await api('quote/NVDA')).status,503);
});
test('mobile session and order references',async()=>{
  const {token}=await (await api('login',credentials,'',{'x-stockstart':'native',origin:''})).json();
  const headers={authorization:'Bearer '+token};
  assert.equal((await api('order-reference',null,'',headers)).status,200);
  await api('logout',{},'',headers);
  assert.equal((await api('me',null,'',headers)).status,401);
});
test('logout and expiration invalidate server sessions',async()=>{
  await api('logout',{},first);
  assert.equal((await api('me',null,first)).status,401);
  await db.query("UPDATE sessions SET expires_at=now()-interval '1 minute'");
  assert.equal((await api('me',null,second)).status,401);
});
