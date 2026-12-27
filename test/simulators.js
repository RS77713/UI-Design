// Public HTTPS tests. Run only on a deployment you control.
// Each successful run creates one synthetic account per selected simulator.
import {chromium,webkit,devices} from 'playwright-core';
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const site='https://stockstart-app-rhut.onrender.com';
const profiles={
  android:[null,'Android emulator'],
  iphone:['iPhone 13','WebKit'],
  tablet:['iPad Mini','WebKit'],
  compact:['Galaxy S9+','Edge'],
  desktop:[null,'Edge']
};
const selected=process.argv.slice(2).filter(s=>!s.startsWith('--'));
if(!selected.length || selected.some(k=>!Object.hasOwn(profiles,k))) throw Error('Choose android, iphone, tablet, compact or desktop');
const exercise=process.argv.includes('--create-test-accounts');
const out=exercise?'docs/simulators':'tmp/simulators';
await mkdir(out,{recursive:true});
for(const key of selected){
  const [profile,engine]=profiles[key];
  const result={site,profile:profile||engine,engine,date:new Date().toISOString(),checks:[]};
  const pass=(step,details={})=>{result.checks.push({step,...details});console.log(key,step,details)};
  let adb,forward,b,c,p;
  try {
    if(key==='android'){
      const serial=process.env.STOCKSTART_AVD;
      if(!/^emulator-\d+$/.test(serial||'')) throw Error('Set STOCKSTART_AVD to the isolated emulator serial.');
      const bin=process.env.ANDROID_HOME?process.env.ANDROID_HOME+'/platform-tools/adb.exe':'adb';
      adb=(...args)=>execFileSync(bin,['-s',serial,...args],{encoding:'utf8',timeout:12000}).trim();
      result.androidRelease=adb('shell','getprop','ro.build.version.release');
      result.screen=adb('shell','wm','size');
      assert.equal(adb('shell','getprop','ro.kernel.qemu')||adb('shell','getprop','ro.boot.qemu'),'1');
      const port=adb('forward','tcp:0','localabstract:chrome_devtools_remote');
      assert.match(port,/^\d+$/);
      forward='tcp:'+port;
      b=await chromium.connectOverCDP('http://127.0.0.1:'+port,{timeout:15000});
      result.browserVersion=b.version();
      c=b.contexts()[0];
      p=await c.newPage();
    } else {
      b=key==='iphone'||key==='tablet'?await webkit.launch():await chromium.launch({channel:'msedge'});
      result.browserVersion=b.version();
      const options=profile?{...devices[profile]}:{viewport:{width:1440,height:900}};
      delete options.defaultBrowserType;
      c=await b.newContext(options);
      p=await c.newPage();
    }
    p.setDefaultTimeout(18000);
    const errors=[];
    p.on('pageerror',err=>errors.push(err.name));
    const btn=name=>p.getByRole('button',{name,exact:true});
    const link=name=>p.getByRole('link',{name,exact:true});
    const nav=name=>p.getByRole('navigation',{name:'Main'}).getByRole('link',{name,exact:true});
    async function dismissKeyboard(){
      if(key!=='android')return;
      if(/mInputShown=true/.test(adb('shell','dumpsys','input_method'))){
        adb('shell','input','keyevent','KEYCODE_BACK');
        await p.waitForFunction(()=>visualViewport.height>=innerHeight*.9,null,{timeout:5000});
      }
    }
    const click=async l=>{
      if(key==='android')await dismissKeyboard();
      if(key==='desktop'||key==='android')await l.click();else await l.tap()
    };
    const show=async name=>p.screenshot({path:out+'/'+key+'-'+name+'.png',animations:'disabled',scale:'css'});
    const go=async path=>{
      for(let attempt=0;attempt<=6;attempt++){
        const r=await p.goto(site+path,{timeout:100000});
        assert.equal(new URL(p.url()).origin,site);
        if(path==='/' && r.status()===503 && attempt<6){
          result.startupRetries=attempt+1;
          console.log(key,'503 on first load, retry',attempt+1);
          await new Promise(resolve=>setTimeout(resolve,5000));
          continue;
        }
        assert.equal(r.status(),200);
        break;
      }
    };
    const bounds=async label=>{
      const size=await p.evaluate(()=>({w:innerWidth,h:innerHeight,x:document.documentElement.scrollWidth}));
      assert.ok(size.x<=size.w,label+' horizontal overflow '+JSON.stringify(size));
      return size;
    };
    const chart=async()=>{
      const el=p.locator('svg.chart').first();
      await el.waitFor();
      const ok=await el.evaluate(svg=>svg.getBoundingClientRect().width>80 && svg.getBoundingClientRect().height>20 && svg.getAttribute('aria-label')?.includes('illustrative trend') && [...svg.querySelectorAll('path')].some(path=>path.getTotalLength()>80));
      assert.ok(ok,'chart path and text alternative');
    };
    await go('/');
    if(key==='android'&&await btn('Sign out').isVisible()){
      const current=await p.locator('form[data-api="/api/logout"] button').getAttribute('title');
      assert.match(current||'',/^pilot-[a-f0-9-]+@example\.test$/);
      await click(btn('Sign out'));
      await link('Sign in').waitFor();
    }
    if(key==='android'&&!(await p.locator('#consent').isVisible())){
      await c.clearCookies({name:'ss_choice',domain:'stockstart-app-rhut.onrender.com'});
      await go('/');
    }
    await p.locator('#consent').waitFor();
    await chart();
    const size=await bounds('home');
    const boxes=await p.getByRole('navigation',{name:'Main'}).getByRole('link').evaluateAll(as=>as.map(a=>{let r=a.getBoundingClientRect();return [r.width,r.height,r.y]}));
    assert.equal(boxes.length,4);
    assert.ok(boxes.every(([w,h])=>w>=44&&h>=44),JSON.stringify(boxes));
    if(size.w<=760)assert.ok(boxes.every(([w,h,y])=>y>=size.h*.75));
    pass('Dashboard, chart, navigation targets and width',size);
    await click(btn('Manage'));
    await p.getByRole('checkbox').check();
    await click(btn('Save preferences'));
    await click(link('Lessons'));
    await click(link('Next lesson'));
    await p.getByRole('heading',{name:'The role of cash'}).waitFor();
    await go('/learn');
    await p.getByRole('heading',{name:'The role of cash'}).waitFor();
    await click(btn('Cookie preferences'));
    await click(btn('Essential only'));
    await go('/learn');
    await p.getByRole('heading',{name:'Price and value'}).waitFor();
    pass('Lesson opt-in and withdrawal');
    await click(nav('Discover'));
    await p.getByRole('searchbox').fill('zzzzzz');
    await click(btn('Clear filters'));
    assert.equal(await p.locator('[data-company]:visible').count(),6);
    await p.getByRole('searchbox').fill('nvda');
    assert.equal(await p.locator('[data-company]:visible').count(),1);
    await click(p.locator('[data-company]:visible a'));
    await link('Create account').waitFor();
    await chart();
    await bounds('stock');
    await show('stock');
    pass('Search recovery, NVIDIA detail and SVG chart');
    if(profile){
      await p.setViewportSize({width:size.h,height:size.w});
      await bounds('landscape');
      await chart();
      await show('landscape');
      await p.setViewportSize({width:size.w,height:size.h});
      pass('Landscape layout and portrait return');
    }
    if(!exercise) continue;
    const email='pilot-'+randomUUID()+'@example.test',password=randomUUID();
    async function auth(action){
      assert.equal(new URL(p.url()).origin,site);
      await p.locator('[name=email]').fill(email);
      await p.locator('[name=password]').fill(password);
      await click(btn(action));
      await btn('Sign out').waitFor();
    }
    await click(link('Create account'));
    await auth('Create account');
    await btn('Add to watchlist').waitFor();
    assert.ok((await p.locator('main').innerText()).includes('$1,000.00'));
    pass('Registered and returned to company with $1,000');
    await click(btn('Add to watchlist'));
    await btn('Remove from watchlist').waitFor();
    await click(btn('Practice buy'));
    const quantity=p.getByLabel('Whole shares');
    await quantity.fill('0');
    assert.ok(await btn('Confirm practice buy').isDisabled());
    await quantity.fill('9');
    assert.ok(await btn('Confirm practice buy').isDisabled());
    await quantity.fill('1');
    assert.equal(await quantity.inputValue(),'1');
    assert.ok(await btn('One more share').isEnabled(),'stepper not enabled');
    await click(btn('One more share'));
    assert.match(await p.locator('#estimate').innerText(),/240\.00.*760\.00/);
    await bounds('buy');
    await show('review');
    await click(btn('Confirm practice buy'));
    await p.getByText('2 × NVDA',{exact:true}).waitFor();
    const portfolio=async()=>{
      const body=await p.locator('main').innerText();
      for(const field of ['$760.00','$240.00','$1,000.00','2 × NVDA'])assert.ok(body.includes(field),field);
      assert.equal(await p.getByText('2 × NVDA',{exact:true}).count(),1);
      await bounds('portfolio');
    };
    await portfolio();
    await show('purchase');
    pass('Invalid quantities blocked and two NVDA shares purchased',{cash:760,invested:240,total:1000});
    await click(nav('Home'));
    await click(p.locator('[data-company] a').first());
    await btn('Remove from watchlist').waitFor();
    await click(btn('Set price alert'));
    await p.getByLabel('Price above (USD)').fill('130');
    await click(btn('Save alert'));
    await click(btn('Pause'));
    await btn('Resume').waitFor();
    await bounds('alerts');
    await show('alerts');
    pass('Watchlist and paused $130 alert');
    await click(btn('Sign out'));
    await link('Sign in').waitFor();
    await go('/portfolio');
    assert.match(p.url(),/login\?next=\/portfolio/);
    await auth('Sign in');
    await p.getByText('2 × NVDA',{exact:true}).waitFor();
    await portfolio();
    await click(nav('Alerts'));
    await btn('Resume').waitFor();
    await click(btn('Sign out'));
    await link('Sign in').waitFor();
    assert.deepEqual(errors,[]);
    pass('Protected redirect, sign-in, purchase and alert persistence, sign-out');
    result.passed=true;
    await writeFile(out+'/'+key+'.json',JSON.stringify(result,null,2)+'\n');
  }catch(error){
    process.exitCode=1;
    if(p && new URL(p.url()).origin===site&&await p.locator('dialog[open]').isVisible().catch(()=>false)){
      await p.screenshot({path:'tmp/simulators/'+key+'-dialog.png',scale:'css'}).catch(()=>{});
    }
    console.error(key,error.message.split('\n').slice(0,15).join('\n'),error.stack.split('\n').filter(l=>l.includes('simulators.js')).join(' '));
  }finally{
    if(key==='android')await p?.close().catch(()=>{});
    else await c?.close().catch(()=>{});
    await b?.close().catch(()=>{});
    if(forward)adb('forward','--remove',forward);
  }
}
