import lighthouse from 'lighthouse';
import { launch } from 'chrome-launcher';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { writeFile,mkdir } from 'node:fs/promises';
import { connect } from '../server/db.js';
import { createApp } from '../server/app.js';
const live=process.argv.includes('--live');
const requested=process.argv.find(arg=>arg.startsWith('--output='))?.slice(9);
const route=process.argv.find(arg=>arg.startsWith('--path='))?.slice(7)||'/';
if(!/^\/[a-zA-Z0-9/-]*$/.test(route)||route.startsWith('//'))throw Error('Use a same-origin page path such as /strategies');
if(route!=='/'&&!requested)throw Error('Set --output to preserve the existing home-page audits.');
const output=requested||(live?'docs/live':'tmp');
let db,server,origin='https://stockstart-app-rhut.onrender.com';
if(!live){
  db=await connect({directory:'memory://'});
  server=createServer();
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  origin='http://127.0.0.1:'+server.address().port;
  server.on('request',createApp(db,{origin}));
}
let chrome;
try {
  chrome=await launch({chromePath:process.env.CHROME_PATH||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    chromeFlags:['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking']});
  await mkdir(output,{recursive:true});
  const summary=[];
  for(const [width,height,mobile] of [[390,844,true],[768,1024,true],[1440,900,false]]){
    const {lhr,report}=await lighthouse(origin+route,{
      port:chrome.port,output:'html',logLevel:'error',onlyCategories:['performance','seo','accessibility','best-practices'],
      formFactor:mobile?'mobile':'desktop',screenEmulation:{mobile,width,height,deviceScaleFactor:1,disabled:false},
      throttlingMethod:'provided',emulatedUserAgent:false
    });
    if(lhr.runtimeError)throw Error(lhr.runtimeError.message);
    if(live && (lhr.finalDisplayedUrl!==origin+route || !Object.values(lhr.audits['network-requests'].details.items).some(i=>i.url.startsWith(origin+'/assets/style.css') && i.statusCode===200)))
      throw Error('Audit did not load the requested StockStart page');
    const result={width,height,version:lhr.lighthouseVersion,session:'Fresh guest, '+(live?'Render':'local')+' '+route+', no throttling',
      ...(live?{url:lhr.finalDisplayedUrl,date:lhr.fetchTime,warnings:lhr.runWarnings}:{}),
      scores:Object.fromEntries(Object.entries(lhr.categories).map(([k,v])=>[k,Math.round(v.score*100)])),
      lcpMs:Math.round(lhr.audits['largest-contentful-paint'].numericValue),
      cls:lhr.audits['cumulative-layout-shift'].numericValue,
      failures:Object.values(lhr.audits).filter(a=>a.score===0).map(a=>a.id)};
    console.log(JSON.stringify(result));
    summary.push(result);
    await writeFile(output+'/lighthouse-'+width+'.html',report);
  }
  await writeFile(requested?output+'/measurements.json':live?'docs/live/measurements.json':'docs/measurements.json',JSON.stringify(summary,null,2)+'\n');
} finally {
  await chrome?.kill();
  server?.close();
  await db?.close();
}
