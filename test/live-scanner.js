import { chromium } from 'playwright-core';
import { randomUUID } from 'node:crypto';
import { mkdir,writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
if(!process.argv.includes('--create-test-account'))throw Error('Use --create-test-account to authorize the synthetic account and simulated orders.');
const site='https://stockstart-app-rhut.onrender.com';
const out='docs/scanner/live';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const email='market-release-'+randomUUID()+'@example.test',password=randomUUID();
const evidence={site,date:new Date().toISOString(),checks:[]};
const pass=(name,details={})=>{evidence.checks.push({name,...details});console.log('PASS',name);};
try{
 const context=await browser.newContext({baseURL:site,viewport:{width:1440,height:900}});
 const page=await context.newPage();
 page.setDefaultTimeout(30000);
 const headers={origin:site,'X-StockStart':'web','Content-Type':'application/json'};
 async function request(path,data,status=200){
   const response=data===undefined?await context.request.get('/api/'+path,{headers}):await context.request.post('/api/'+path,{headers,data});
   assert.equal(response.status(),status,path);
   return response.json();
 }
 await page.goto('/discover',{timeout:60000});
 await page.locator('#scan-results li').first().waitFor({timeout:40000});
 const scan=await request('market/scan?preset=active');
 assert.ok(scan.results.length>0);
 pass('Live market scanner returns listed stocks',{count:scan.results.length,first:scan.results[0].ticker});
 await page.screenshot({path:out+'/scanner-desktop.png'});
 await page.locator('#scan-results li').first().scrollIntoViewIfNeeded();
 await page.screenshot({path:out+'/market-results.png'});
 await page.getByRole('searchbox').fill('AMD');
 await page.getByRole('button',{name:'Search all US stocks',exact:true}).click();
 await page.locator('#market-results li').first().waitFor();
 const search=await request('market/search?q=AMD');
 assert.ok(search.some(item=>item.ticker==='AMD'));
 pass('Name and ticker lookup includes AMD');
 let instrument;
 for(const candidate of scan.results.slice(0,8)){
   try{const q=await request('instruments/'+encodeURIComponent(candidate.id));if(q.price<1000){instrument=q;break;}}catch{}
 }
 assert.ok(instrument,'Market quote for a tradeable scan result');
 pass('Dated market quote for scan result',{symbol:instrument.ticker,price:instrument.price,quoteDate:instrument.date,provider:instrument.provider});
 await request('register',{email,password});
 const profile=await request('profile');
 profile.broker='Example broker';
 profile.stocks={leverage:2,flat:1,percent:0,perUnit:0};
 profile.futures.leverage=5;profile.indices.leverage=10;
 const saved=await request('profile',profile);
 const buy=await request('buy',{symbol:instrument.symbol,shares:1,expectedPrice:instrument.price,expectedRevision:saved.revision,requestId:randomUUID()});
 assert.equal(buy.margin,Math.ceil(instrument.price*100/2)/100);
 assert.equal(buy.fee,1);
 let account=await request('me');
 assert.equal(account.holdings[0].symbol,instrument.symbol);
 await page.goto('/portfolio');
 await page.getByText('Your holdings',{exact:true}).waitFor();
 await page.screenshot({path:out+'/leveraged-position.png'});
 pass('Live leveraged purchase through broker profile',{symbol:instrument.ticker,margin:buy.margin,fee:buy.fee,cash:account.cash});
 const current=await request('instruments/'+encodeURIComponent(instrument.symbol));
 const sell=await request('sell',{symbol:instrument.symbol,shares:1,expectedPrice:current.price,expectedRevision:saved.revision,requestId:randomUUID()});
 const final=await request('me');
 assert.equal(final.holdings.length,0);
 assert.equal(final.feesPaid,2);
 assert.equal(Math.round(final.cash*100),Math.round((1000-buy.net+sell.net)*100));
 await request('logout',{});
 await request('me',undefined,401);
 await request('login',{email,password});
 const returned=await request('me');
 assert.equal(returned.cash,final.cash);assert.equal(returned.trades.length,2);
 await request('logout',{});
 pass('Live sale, two commissions, authenticated persistence and logout',{finalCash:returned.cash,fees:returned.feesPaid,orders:returned.trades.length});
 await page.setViewportSize({width:390,height:844});
 await page.goto('/discover');
 await page.locator('#scan-results li').first().waitFor();
 await page.locator('#scan-results li').first().scrollIntoViewIfNeeded();
 await page.screenshot({path:out+'/scanner-mobile.png'});
 pass('Live scanner rendered on a mobile viewport');
 await writeFile(out+'/verification.json',JSON.stringify(evidence,null,2)+'\n');
} finally {await browser.close();}
