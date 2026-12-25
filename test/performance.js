import lighthouse from 'lighthouse';
import { launch } from 'chrome-launcher';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { writeFile,mkdir } from 'node:fs/promises';
import { connect } from '../server/db.js';
import { createApp } from '../server/app.js';
const db=await connect({directory:'memory://'});
const server=createServer();
server.listen(0,'127.0.0.1');
await once(server,'listening');
const origin='http://127.0.0.1:'+server.address().port;
server.on('request',createApp(db,{origin}));
let chrome;
try {
  chrome=await launch({chromePath:process.env.CHROME_PATH||'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    chromeFlags:['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking']});
  await mkdir('tmp',{recursive:true});
  const summary=[];
  for(const [width,height,mobile] of [[390,844,true],[768,1024,true],[1440,900,false]]){
    const {lhr,report}=await lighthouse(origin+'/',{
      port:chrome.port,output:'html',logLevel:'error',onlyCategories:['performance','seo','accessibility','best-practices'],
      formFactor:mobile?'mobile':'desktop',screenEmulation:{mobile,width,height,deviceScaleFactor:1,disabled:false},
      throttlingMethod:'provided',emulatedUserAgent:false
    });
    if(lhr.runtimeError)throw Error(lhr.runtimeError.message);
    const result={width,height,version:lhr.lighthouseVersion,session:'Fresh guest, local Home, no throttling',
      scores:Object.fromEntries(Object.entries(lhr.categories).map(([k,v])=>[k,Math.round(v.score*100)])),
      lcpMs:Math.round(lhr.audits['largest-contentful-paint'].numericValue),
      cls:lhr.audits['cumulative-layout-shift'].numericValue,
      failures:Object.values(lhr.audits).filter(a=>a.score===0).map(a=>a.id)};
    console.log(JSON.stringify(result));
    summary.push(result);
    await writeFile('tmp/lighthouse-'+width+'.html',report);
  }
  await writeFile('docs/measurements.json',JSON.stringify(summary,null,2)+'\n');
} finally {
  await chrome?.kill();
  server.close();
  await db.close();
}
