import {chromium} from 'playwright-core';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {connect} from '../server/db.js';
import {createApp} from '../server/app.js';
import {createServer} from 'node:http';

const db=await connect({directory:'memory://'});
const server=createServer();
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
server.on('request',createApp(db,{origin,provider:{exchange:async()=>({date:'2026-01-01',rate:.92})}}));
let browser;
try {
  await mkdir('tmp',{recursive:true});
  browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'msedge',headless:true});
  const errors=[];
  for(const [width,height] of [[1440,900],[768,1024],[390,844],[320,640]]){
    const page=await browser.newPage({viewport:{width,height},baseURL:origin});
    page.setDefaultTimeout(4500);
    page.on('pageerror',e=>errors.push(e.message));
    const button=name=>page.getByRole('button',{name,exact:true});
    const link=name=>page.getByRole('link',{name,exact:true});
    const check=async label=>{
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true,label+' overflow at '+width);
      await page.screenshot({path:'tmp/'+label+'-'+width+'.png',fullPage:true});
    };
    await page.goto('/');
    await check('home');
    const snapshot=async label=>page.screenshot({path:'tmp/'+label+'-'+width+'.png'});
    const nav=page.getByRole('navigation',{name:'Main'});
    for (const item of await nav.getByRole('link').all()){
      const box=await item.boundingBox();
      assert.ok(box.width>=44&&box.height>=44,'navigation target');
      if(width<760) assert.ok(box.y>=height*.8,'bottom navigation');
    }
    await button('Manage').click();
    await page.getByRole('checkbox').check();
    await button('Save preferences').click();
    await link('Lessons').click();
    await link('Next lesson').click();
    await page.getByRole('heading',{name:'The role of cash'}).waitFor();
    assert.ok((await page.context().cookies()).some(c=>c.name==='ss_lesson'&&c.value==='2'));
    await button('Cookie preferences').click();
    await button('Essential only').click();
    assert.ok(!(await page.context().cookies()).some(c=>c.name==='ss_lesson'));
    await page.goto('/');
    await snapshot('dashboard');
    await link('Discover').click();
    await page.getByRole('searchbox').fill('zzzzz');
    await page.getByText(/No matches/).waitFor();
    await button('Clear filters').click();
    assert.equal(await page.locator('[data-company]:visible').count(),6);
    await snapshot('browse');
    await page.getByRole('searchbox').fill('nvda');
    assert.equal(await page.locator('[data-company]:visible').count(),1);
    await page.locator('[data-company]:visible a').click();
    await link('Create account').click();
    const email='local'+width+'@example.test',password=randomUUID();
    async function auth(action){
      await page.locator('[name=email]').fill(email);
      await page.locator('[name=password]').fill(password);
      await button(action).click();
    }
    await auth('Create account');
    await button('Add to watchlist').click();
    await button('Remove from watchlist').waitFor();
    await check('company');
    await button('Practice buy').click();
    const shares=page.getByLabel('Whole shares');
    assert.ok(await shares.evaluate(e=>document.activeElement===e));
    await page.keyboard.press('Tab');
    assert.ok(await page.evaluate(()=>!!document.activeElement.closest('dialog')));
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('dialog[open]').count(),0);
    assert.ok(await button('Practice buy').evaluate(e=>e===document.activeElement));
    await button('Practice buy').click();
    await shares.fill('0');
    assert.ok(await button('Confirm practice buy').isDisabled());
    await shares.fill('9');
    assert.ok(await button('Confirm practice buy').isDisabled());
    await shares.fill('1');
    await button('One more share').click();
    assert.equal(await shares.inputValue(),'2');
    assert.match(await page.locator('#estimate').innerText(),/240\.00.*760\.00/);
    if(width<760){
      const box=await button('Confirm practice buy').boundingBox();
      assert.ok(box.y>height/2 && box.y+box.height<=height);
    }
    await snapshot('review');
    await button('Confirm practice buy').click();
    await page.getByText('2 × NVDA',{exact:true}).waitFor();
    await check('portfolio');
    await snapshot('holdings');
    await page.getByRole('navigation',{name:'Main'}).getByRole('link',{name:'Home'}).click();
    await page.locator('[data-company] a').click();
    await button('Set price alert').click();
    await page.getByLabel('Price above (USD)').fill('-1');
    assert.ok(await button('Save alert').isDisabled());
    await page.getByLabel('Price above (USD)').fill('130');
    await button('Save alert').click();
    await button('Pause').click();
    await button('Resume').waitFor();
    await check('alerts');
    await snapshot('paused');
    await button('Sign out').click();
    await link('Sign in').waitFor();
    await page.goto('/portfolio');
    await auth('Sign in');
    await page.getByText('2 × NVDA',{exact:true}).waitFor();
    assert.ok((await page.locator('main').innerText()).includes('$760.00'));
    await db.query("UPDATE sessions SET expires_at=now()-interval '1 minute'");
    await page.goto('/alerts');
    assert.match(page.url(),/login\?next=\/alerts/);
    await page.close();
    console.log('PASS',width,height,'consent, lessons, empty search, register, focus, cost, buy, alert, logout, login, persistence, expiry');
  }
  assert.deepEqual(errors,[]);
  if(process.argv.includes('--preview')){
    const page=await browser.newPage({viewport:{width:1200,height:630}});
    await page.goto(origin);
    await page.locator('#only').click();
    await page.reload();
    await page.screenshot({path:'web/public/preview.png'});
  }
} finally {
  await browser?.close();
  server.close();
  await db.close();
}
