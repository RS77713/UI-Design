import { getHelp, tips, logicExamples, studyHelp } from '../src/data/help.js';
import { studyDefs } from '../src/data/charts.js';
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function info(id) {
  const item = getHelp(id);
  if (!item) throw Error('Unknown help topic '+id);
  return `<button type="button" class="info-button" data-help="${escape(id)}" aria-label="About ${escape(item.title)}" title="About ${escape(item.title)}">i</button>`;
}
export const helpDialog = `<dialog id="help-dialog" aria-labelledby="help-title" aria-describedby="help-body"><h2 id="help-title">Information</h2><p id="help-body"></p><div class="actions"><button type="button" data-close>Close</button><a class="button secondary" href="/guide">Trading guide</a></div></dialog>`;
export function guide() {
  const sections = items => items.map(item=>`<article class="guide-card"><h3>${escape(item.title)}</h3><p>${escape(item.body)}</p></article>`).join('');
  return `<header class="intro"><small class="eyebrow">Learning centre</small><h1>Trading guide</h1><p>Learn how to read charts, explore practice trading strategies and understand the effects of orders.</p></header>
  <nav class="guide-nav" aria-label="Guide sections"><a href="#tips">Practical tips</a><a href="/strategies">30 trading strategies</a><a href="#logic">Quick examples</a><a href="#studies">30 technical studies</a></nav>
  <section class="panel" id="tips"><h2>Practical tips</h2><div class="guide-grid">${sections(tips)}</div></section>
  <section class="panel" id="logic"><h2>Trading logic examples</h2><p><a class="button" href="/strategies">Explore the complete strategy library</a></p><p>Use these exercises with simulated money and review historical results. Indicators describe historical data and cannot guarantee future returns.</p><div class="guide-grid">${sections(logicExamples)}</div></section>
  <section class="panel" id="studies"><h2>30 technical studies</h2><p>These are available from the Indicators menu on every company chart.</p><div class="guide-grid">${Object.entries(studyDefs).map(([id,d])=>`<article class="guide-card"><h3>${escape(d.label)} ${info('study:'+id)}</h3><p>${escape(studyHelp[id])}</p><small>${d.params.length?escape(d.params.map(p=>p.label+' '+p.value).join(' · ')):'No adjustable parameters'}</small></article>`).join('')}</div></section>`;
}
