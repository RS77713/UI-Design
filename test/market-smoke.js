import {connect} from '../server/db.js';
import {createApp} from '../server/app.js';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import assert from 'node:assert/strict';
const db=await connect({directory:'memory://'});
const server=createServer();
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
server.on('request',createApp(db,{origin,apiKey:process.env.FINNHUB_API_KEY||''}));
let cookie='';
async function call(path,body) {
  const response=await fetch(origin+'/api/'+path,{method:body?'POST':'GET',headers:{origin,cookie,'content-type':'application/json','x-stockstart':'web'},body:body?JSON.stringify(body):undefined});
  const data=await response.json();
  if(!response.ok)throw Error(path.split('?')[0]+' HTTP '+response.status+': '+data.error);
  if(response.headers.get('set-cookie'))cookie=response.headers.get('set-cookie').split(';')[0];
  return data;
}
try{
  const results=await call('market/search?q=AMD');
  assert.ok(results.some(row=>row.ticker==='AMD'));
  const scan=await call('market/scan?preset=active');
  assert.ok(scan.results.length>0);
  let stock;
  for(const candidate of scan.results.slice(0,8)){
    try{
      const quote=await call('instruments/'+encodeURIComponent(candidate.id));
      if(quote.price<1000){stock=quote;break;}
    }catch{ /* The current quote may be unavailable for an individual listing. */ }
  }
  assert.ok(stock,'At least one affordable scan result has an available quote.');
  assert.ok(stock.price>0&&stock.source==='market');
  await call('register',{email:'market-smoke@sample.test',password:randomUUID()});
  const profile=await call('profile');
  profile.stocks={leverage:2,flat:1,percent:0,perUnit:0};
  const saved=await call('profile',profile);
  const order={symbol:stock.symbol,shares:1,expectedPrice:stock.price,expectedRevision:saved.revision};
  const bought=await call('buy',{...order,requestId:randomUUID()});
  assert.equal(bought.margin,Math.ceil(stock.price*100/2)/100);
  const account=await call('me');
  assert.equal(account.holdings[0].symbol,stock.symbol);
  assert.equal(account.holdings[0].notional,stock.price);
  const sold=await call('sell',{...order,requestId:randomUUID()});
  assert.equal(sold.fee,1);
  const final=await call('me');
  assert.equal(final.holdings.length,0);
  assert.equal(final.cash,998);
  console.log('PASS genuine provider scan, search, quote, leveraged buy, sale, commissions and final cash; disposable database only.');
}finally{
  server.close();
  await db.close();
}
