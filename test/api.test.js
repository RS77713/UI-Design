import { test,after,before } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { connect,one } from '../server/db.js';
import {defaultChart,newStudy} from '../src/data/charts.js';
import { createApp } from '../server/app.js';

let db,server,base,first,second;
let marketPrice=100;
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
  const provider={history:async()=>({source:'Market fixture',hasVolume:true,demo:false,checkedAt:new Date().toISOString(),bars:[{time:1700000000,open:99,high:101,low:98,close:100,volume:1000}]}),exchange:async()=>({date:'2026-01-01',rate:.92}),
    scan:async()=>[{id:'MKT:AMD',ticker:'AMD',name:'Advanced Micro Devices',price:marketPrice,change:2,volume:100000,marketCap:100000000,pe:20,date:'2026-12-28T15:00:00Z'},{id:'MKT:OTHER',ticker:'OTHER',name:'Example listing',price:20,change:-1,volume:1000,marketCap:10000000,pe:null,date:'2026-12-28T15:00:00Z'}],
    search:async()=>[{symbol:'AMD',description:'Advanced Micro Devices',type:'Common Stock'},{symbol:'AMD.X',description:'Unsupported',type:'Crypto'}],
    quote:async symbol=>{if(symbol==='AMD')return {price:marketPrice,date:'2026-12-28T15:00:00Z',change:2};throw new Error('offline');}};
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
  for(const path of ['/portfolio','/alerts','/profile']){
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
  assert.equal(titles.size,17);
  assert.match(await (await fetch(base+'/robots.txt')).text(),/Sitemap/);
  assert.match(await (await fetch(base+'/assets/stockstart-license.txt')).text(),/Edgars Mihailovskis/);
  const csp=(await fetch(base+'/strategies')).headers.get('content-security-policy');
  assert.match(csp,/style-src 'self' 'sha256-3pRED1tOXas1FXFoPb9TGCjmYe9XQsmO9OV23khV2nY='/);
  assert.ok(!csp.includes("'unsafe-inline'"));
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
  assert.equal((await getMe(first)).cash,699);
  assert.equal((await getMe(first)).trades.length,1);
  assert.equal((await getMe(second)).cash,1000);
});
test('concurrent purchases cannot overdraw cash and refused orders roll back',async()=>{
  const orders=await Promise.all([1,2].map(()=>api('buy',{symbol:'MSFT',shares:2,requestId:randomUUID()},first)));
  assert.deepEqual(orders.map(r=>r.status).sort(),[200,409]);
  const data=await getMe(first);
  assert.equal(data.cash,98);
  assert.equal(data.trades.length,2);
});
test('selling charges commission and prevents duplicate or concurrent overselling',async()=>{
  const order={symbol:'AAPL',shares:1,requestId:randomUUID()};
  assert.equal((await api('sell',order,second)).status,409);
  assert.equal((await api('sell',{...order,shares:3},first)).status,409);
  assert.deepEqual((await Promise.all([api('sell',order,first),api('sell',order,first)])).map(r=>r.status),[200,200]);
  assert.equal((await getMe(first)).cash,247);
  const two=await Promise.all([1,2].map(()=>api('sell',{...order,requestId:randomUUID()},first)));
  assert.deepEqual(two.map(r=>r.status).sort(),[200,409]);
  const data=await getMe(first);
  assert.equal(data.cash,396);
  assert.equal(data.feesPaid,4);
  assert.equal(data.holdings.some(h=>h.symbol==='AAPL'),false);
  assert.equal(data.trades.filter(t=>t.side==='sell').length,2);
  assert.equal((await api('buy',order,first)).status,409);
});
test('broker profile controls margin and commissions by category and keeps other accounts private',async()=>{
  const profile=await (await api('profile',null,second)).json();
  assert.equal(profile.stocks.leverage,1);
  profile.broker='Example broker';
  profile.stocks={leverage:2,flat:2,percent:1,perUnit:.25};
  profile.futures={leverage:5,flat:3,percent:0,perUnit:0};
  profile.indices={leverage:10,flat:0,percent:1,perUnit:0};
  assert.equal((await api('profile',{...profile,stocks:{...profile.stocks,leverage:0}},second)).status,400);
  const updated=await (await api('profile',profile,second)).json();
  assert.equal(updated.futures.leverage,5);
  assert.equal((await (await api('profile',null,first)).json()).stocks.leverage,1);
  const market=await (await api('market/search?q=AMD')).json();
  assert.deepEqual(market,[{id:'MKT:AMD',ticker:'AMD',name:'Advanced Micro Devices'}]);
  const instrument=await (await api('instruments/MKT:AMD')).json();
  assert.equal(instrument.price,100);
  let order={symbol:'MKT:AMD',shares:2,requestId:randomUUID(),expectedPrice:100,expectedRevision:updated.revision};
  assert.equal((await api('buy',{...order,expectedPrice:101},second)).status,409);
  assert.equal((await api('buy',{...order,expectedRevision:0},second)).status,409);
  assert.equal((await api('buy',order,second)).status,200);
  let data=await getMe(second);
  assert.equal(data.cash,895.5);
  assert.equal(data.holdings[0].margin,100);
  assert.equal(data.holdings[0].entryCost,200);
  assert.equal(data.holdings[0].notional,200);
  assert.equal(data.feesPaid,4.5);
  assert.equal((await api('watchlist',{symbol:'MKT:AMD',watching:true},second)).status,200);
  // Change leverage before selling: the original reserved margin is released.
  profile.stocks.leverage=10;
  const changed=await (await api('profile',profile,second)).json();
  assert.equal((await api('sell',{...order,shares:1,requestId:randomUUID(),expectedRevision:changed.revision},second)).status,200);
  data=await getMe(second);
  assert.equal(data.cash,942.25);
  assert.equal(data.holdings[0].margin,50);
  assert.equal(data.holdings[0].shares,1);
  assert.equal((await api('buy',{symbol:'SIM-FUT',shares:1,requestId:randomUUID()},second)).status,200);
  assert.equal((await api('buy',{symbol:'SIM-IDX',shares:1,requestId:randomUUID()},second)).status,200);
  data=await getMe(second);
  assert.equal(data.cash,834.25);
  assert.equal(data.holdings.find(h=>h.symbol==='SIM-FUT').margin,50);
  assert.equal(data.holdings.find(h=>h.symbol==='SIM-IDX').margin,50);
  assert.equal(data.instruments['MKT:AMD'].name,'Advanced Micro Devices');
});
test('price changes affect exposure equity and sale proceeds at the original margin',async()=>{
  marketPrice=60;
  await db.query("UPDATE market_instruments SET fetched_at=now()-interval '2 minutes' WHERE symbol='MKT:AMD'");
  const updated=await getMe(second);
  const position=updated.holdings.find(h=>h.symbol==='MKT:AMD');
  assert.equal(position.margin,50);
  assert.equal(position.profit,-40);
  assert.equal(position.profitPercent,-40);
  assert.equal(position.marginReturnPercent,-80);
  assert.equal(position.equity,10);
  const result=await api('sell',{symbol:'MKT:AMD',shares:1,requestId:randomUUID(),expectedPrice:60,expectedRevision:updated.profile.revision},second);
  assert.equal(result.status,200);
  assert.equal((await result.json()).net,7.15);
  const after=await getMe(second);
  assert.equal(after.cash,841.4);
  assert.equal(after.holdings.some(h=>h.symbol==='MKT:AMD'),false);
});
test('real-stock scanner offers provider listings and quote batches refresh after one minute',async()=>{
  const results=await (await api('market/scan?preset=active')).json();
  assert.equal(results.results.length,2);
  assert.equal(results.results[0].ticker,'AMD');
  let quotes=await (await api('market/quotes?symbols=MKT%3AAMD')).json();
  assert.equal(quotes[0].price,60);
  marketPrice=65;
  await db.query("UPDATE market_instruments SET fetched_at=now()-interval '61 seconds' WHERE symbol='MKT:AMD'");
  quotes=await (await api('market/quotes?symbols=MKT%3AAMD')).json();
  assert.equal(quotes[0].price,65);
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
test('chart preferences and price levels persist across sessions and remain private',async()=>{
  assert.equal((await api('chart/preferences')).status,401);
  const prefs={...defaultChart(),style:'heikin',strategyId:'rsi-recovery',studies:[newStudy('rsi'),{id:'ema',period:45}]};
  assert.equal((await api('chart/preferences', {...prefs,interval:'bad'},first)).status,400);
  assert.equal((await api('chart/preferences',prefs,first)).status,200);
  assert.equal((await api('chart/levels/MKT:AMD',{levels:[{price:100,label:'Reference'}]},first)).status,200);
  const signedIn=session(await api('login',credentials));
  assert.deepEqual(await (await api('chart/preferences',null,signedIn)).json(),prefs);
  assert.deepEqual(await (await api('chart/levels/MKT:AMD',null,signedIn)).json(),[{price:100,label:'Reference'}]);
  assert.deepEqual(await (await api('chart/preferences',null,second)).json(),defaultChart());
  assert.deepEqual(await (await api('chart/levels/MKT:AMD',null,second)).json(),[]);
  assert.equal((await api('chart/levels/MKT:AMD',{levels:[]},signedIn)).status,200);
  assert.equal((await api('chart/preferences',{...prefs,studies:[]},signedIn)).status,200);
  assert.deepEqual(await (await api('chart/levels/MKT:AMD',null,first)).json(),[]);
  assert.deepEqual((await (await api('chart/preferences',null,first)).json()).studies,[]);
  const market=await (await api('chart/history/MKT:AMD?range=5D&interval=15m')).json();
  assert.equal(market.bars[0].volume,1000);
  assert.equal(market.demo,false);
  const demo=await (await api('chart/history/NVDA?range=5D&interval=15m')).json();
  assert.equal(demo.demo,true);
  assert.equal(demo.hasVolume,false);
  assert.equal((await api('chart/history/NVDA?range=5D&interval=1mo')).status,400);
});
test('portfolio history records observed account values and stays private',async()=>{
  assert.equal((await api('portfolio/history')).status,401);
  assert.equal((await api('portfolio/history?range=bad',null,first)).status,400);
  const a=await getMe(first),b=await getMe(second);
  const firstHistory=await (await api('portfolio/history?range=ALL',null,first)).json();
  const secondHistory=await (await api('portfolio/history?range=ALL',null,second)).json();
  assert.equal(firstHistory.points[0].total,1000);
  assert.equal(firstHistory.points.at(-1).total,a.cash+a.holdings.reduce((n,h)=>n+h.equity,0));
  assert.equal(secondHistory.points.at(-1).total,b.cash+b.holdings.reduce((n,h)=>n+h.equity,0));
  assert.notEqual(firstHistory.points.at(-1).cash,secondHistory.points.at(-1).cash);
  const sameAccount=session(await api('login',credentials));
  assert.deepEqual((await (await api('portfolio/history?range=ALL',null,sameAccount)).json()).points,firstHistory.points);
});
test('strategy calculator preferences persist and are kept private',async()=>{
  assert.equal((await api('strategy-lab/preferences')).status,401);
  const settings=await (await api('strategy-lab/preferences',null,first)).json();
  const changed={...settings,strategies:['vwap-reclaim','rsi-recovery'],ticker:'AAPL',entryMode:'any',capital:2500};
  assert.equal((await api('strategy-lab/preferences',{...changed,strategies:['invalid']},first)).status,400);
  assert.equal((await api('strategy-lab/preferences',changed,first)).status,200);
  const same=session(await api('login',credentials));
  assert.deepEqual(await (await api('strategy-lab/preferences',null,same)).json(),changed);
  assert.deepEqual(await (await api('strategy-lab/preferences',null,second)).json(),settings);
});
test('logout and expiration invalidate server sessions',async()=>{
  await api('logout',{},first);
  assert.equal((await api('me',null,first)).status,401);
  await db.query("UPDATE sessions SET expires_at=now()-interval '1 minute'");
  assert.equal((await api('me',null,second)).status,401);
});
