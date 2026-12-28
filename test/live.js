// Explicit opt-in. This creates one synthetic account and two simulated orders.
import { chromium } from 'playwright-core';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

if(!process.argv.includes('--create-test-account')) throw Error('Read the live test instructions before running.');
const site='https://stockstart-app-rhut.onrender.com';
const out='docs/live';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const email='qa-'+randomUUID()+'@example.test', password=randomUUID();
const checks=[];
const evidence={site,started:new Date().toISOString(),browser:'Edge '+browser.version(),checks};
function pass(name,details={}){ checks.push({name,...details}); console.log('PASS', name); }
try {
  const c=await browser.newContext({baseURL:site,viewport:{width:1440,height:900}});
  const page=await c.newPage();
  page.setDefaultTimeout(25000);
  const btn=name=>page.getByRole('button',{name,exact:true});
  const nav=name=>page.getByRole('navigation',{name:'Main'}).getByRole('link',{name,exact:true});
  const snapshot=name=>page.screenshot({path:out+'/'+name+'.png',animations:'disabled'});
  const me=async()=>{const r=await c.request.get('/api/me');assert.equal(r.status(),200);return r.json();};
  async function submit(name,path){
    const [r]=await Promise.all([
      page.waitForResponse(r=>r.url()===site+path&&r.request().method()==='POST'),
      btn(name).click()
    ]);
    assert.equal(r.status(),200,path);
  }
  async function auth(register){
    assert.equal(new URL(page.url()).origin,site);
    await page.locator('[name=email]').fill(email);
    await page.locator('[name=password]').fill(password);
    await submit(register?'Create account':'Sign in',register?'/api/register':'/api/login');
    await btn('Sign out').waitFor();
    const cookie=(await c.cookies()).find(c=>c.name==='__Host-stockstart');
    assert.ok(cookie?.httpOnly&&cookie.secure&&cookie.sameSite==='Lax');
  }
  async function signOut(){
    await submit('Sign out','/api/logout');
    await page.getByRole('link',{name:'Sign in',exact:true}).waitFor();
    assert.equal((await c.request.get('/api/me')).status(),401);
  }
  async function company(symbol){
    await nav('Discover').click();
    await page.getByRole('searchbox').fill(symbol);
    await page.locator('[data-company]:visible a').click();
    await btn('Practice buy').waitFor();
  }
  await page.goto('/',{timeout:100000});
  const health=await c.request.get('/healthz');
  assert.equal(health.status(),200);
  assert.equal((await health.json()).ok,true);
  pass('Homepage and database health',{status:200});
  await page.locator('#only').click();
  await page.locator('.rate').filter({hasText:/Frankfurter|Retry/}).first().waitFor();
  await snapshot('home');
  await page.goto('/register');
  await auth(true);
  const fresh=await me();
  assert.equal(fresh.cash,1000); assert.equal(fresh.trades.length,0);
  pass('Registration, secure session and starting balance',{cash:fresh.cash,orders:0});
  await signOut();
  await page.goto('/portfolio');
  assert.match(page.url(),/login\?next=\/portfolio/);
  pass('Logout, API denial and private portfolio redirect',{api:401});
  await auth(false);
  await page.getByRole('heading',{name:'Your holdings'}).waitFor();
  pass('Login returns to the portfolio');
  await page.setViewportSize({width:390,height:844});
  await nav('Discover').click();
  await page.getByRole('searchbox').waitFor();
  await snapshot('browse');
  await page.getByRole('searchbox').fill('NVDA');
  await page.locator('[data-company]:visible a').click();
  await btn('Practice buy').click();
  const quantity=page.locator('#shares');
  await quantity.fill('9');
  assert.ok(await btn('Confirm practice buy').isDisabled());
  pass('Nine shares blocked above budget');
  await quantity.fill('2');
  assert.match(await page.locator('#estimate').innerText(),/240\.00.*241\.00.*759\.00/);
  await snapshot('review');
  await submit('Confirm practice buy','/api/buy');
  await page.getByText('2 × NVDA',{exact:true}).waitFor();
  const first=await me();
  assert.equal(first.cash,759);
  assert.equal(first.trades.length,1);
  assert.equal(first.holdings[0].shares,2);
  await snapshot('holdings');
  pass('First simulated purchase',{symbol:'NVDA',quantity:2,cost:240,cash:759});
  await page.setViewportSize({width:1280,height:900});
  await company('AAPL');
  await btn('Practice buy').click();
  await quantity.fill('1');
  await submit('Confirm practice buy','/api/buy');
  await page.getByText('1 × AAPL',{exact:true}).waitFor();
  const second=await me();
  assert.equal(second.cash,608); assert.equal(second.trades.length,2);
  pass('Second simulated purchase',{symbol:'AAPL',quantity:1,cost:150,cash:608});
  await signOut();
  await page.goto('/portfolio');
  await auth(false);
  await page.getByText('2 × NVDA',{exact:true}).waitFor();
  await page.getByText('1 × AAPL',{exact:true}).waitFor();
  const saved=await me();
  assert.equal(saved.cash,608);
  assert.deepEqual(saved.trades,second.trades);
  assert.deepEqual(saved.holdings.map(h=>[h.symbol,h.shares]).sort(),[['AAPL',1],['NVDA',2]]);
  const value=saved.holdings.reduce((n,h)=>n+h.shares*h.averagePrice,0);
  assert.equal(value+saved.cash,998);
  await snapshot('return');
  pass('Both orders persisted after signing in again',{cash:saved.cash,invested:value,total:saved.cash+value});
  await signOut();
  pass('Final sign-out and private API denial',{api:401});
  evidence.finished=new Date().toISOString();
  await writeFile(out+'/journey.json',JSON.stringify(evidence,null,2)+'\n');
} finally {
  await browser.close();
}
