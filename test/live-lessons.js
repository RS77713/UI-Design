// Guest-only check on Render. No account or purchase is created.
import { chromium } from 'playwright-core';
import { writeFile,mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
const site='https://stockstart-app-rhut.onrender.com';
const browser=await chromium.launch({channel:'msedge',headless:true});
try {
  const context=await browser.newContext({baseURL:site,viewport:{width:768,height:1024}});
  const page=await context.newPage();
  const button=name=>page.getByRole('button',{name,exact:true});
  const link=name=>page.getByRole('link',{name,exact:true});
  const lessonCookie=async()=>(await context.cookies()).find(c=>c.name==='ss_lesson')?.value;
  const evidence={site,date:new Date().toISOString(),session:'Guest, 768 x 1024'};
  await page.goto('/',{timeout:100000});
  assert.equal(await lessonCookie(),undefined);
  await button('Manage').click();
  await page.getByRole('checkbox').check();
  await button('Save preferences').click();
  await link('Lessons').click();
  await link('Next lesson').click();
  await page.getByRole('heading',{name:'The role of cash'}).waitFor();
  assert.equal(await lessonCookie(),'2');
  await page.goto('/');
  await link('Lessons').click();
  evidence.returnWithOptIn=await page.locator('h1').innerText();
  assert.equal(evidence.returnWithOptIn,'The role of cash');
  await button('Cookie preferences').click();
  await button('Essential only').click();
  assert.equal(await lessonCookie(),undefined);
  await page.goto('/');
  await link('Lessons').click();
  evidence.returnAfterWithdrawal=await page.locator('h1').innerText();
  assert.equal(evidence.returnAfterWithdrawal,'Price and value');
  assert.equal(await lessonCookie(),undefined);
  evidence.optionalCookieRemoved=true;
  await mkdir('docs/live',{recursive:true});
  await writeFile('docs/live/lessons.json',JSON.stringify(evidence,null,2)+'\n');
  console.log(evidence);
} finally {
  await browser.close();
}
