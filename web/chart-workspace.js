import { strategies } from '../src/data/strategies.js';
import { info } from './help.js';
import { ranges,chartStyles,studyDefs,defaultChart } from '../src/data/charts.js';

const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
export function chartWorkspace(stock,user){
  const settings=defaultChart();
  return `<section class="analysis-workspace" data-chart-workspace data-symbol="${escape(stock.symbol)}" data-signed-in="${Boolean(user)}" data-is-demo="${stock.source!=='market'}">
  <div class="chart-title"><div><h2>Price analysis ${info("chart")}</h2><p>${stock.source==='market'?'Historical market candles · checked every minute':'Illustrative offline series · no market volume'}</p></div><button type="button" class="secondary chart-expand" id="chart-expand" aria-expanded="false">Expand chart</button></div>
  <div class="chart-range" role="group" aria-label="Chart time range">${Object.entries(ranges).map(([id,r])=>`<button type="button" class="chart-range-button secondary" data-range="${id}" title="${r.label}" aria-pressed="${id===settings.range}">${id}</button>`).join('')}</div>
  <div class="chart-control-help">Range and interval ${info("chartRange")} · Chart type ${info("chartTypes")} · Price scale ${info("chartScale")}</div><div class="chart-controls">
    <label>Chart type<select id="chart-type">${chartStyles.map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}</select></label>
    <label>Interval<select id="chart-interval" aria-label="Candle interval">${ranges[settings.range].intervals.map(i=>`<option value="${i}" ${i===settings.interval?'selected':''}>${i}</option>`).join('')}</select></label>
    <label>Price scale<select id="chart-scale"><option value="normal">Linear</option><option value="log">Log</option><option value="percent">Percent</option></select></label>
    <div class="chart-view-actions" role="group" aria-label="Zoom and chart view"><button class="secondary" type="button" id="chart-zoom-in" aria-label="Zoom in">+</button><button class="secondary" type="button" id="chart-zoom-out" aria-label="Zoom out">−</button><button class="secondary" type="button" id="chart-fit">Fit</button><button class="secondary" type="button" id="chart-latest">Latest</button></div>
  </div>
  <div class="strategy-chart-panel"><div class="between"><h3>Strategy practice</h3><a href="/strategies">All 30 strategies</a></div><div class="strategy-chart-select"><label>Strategy<select id="chart-strategy"><option value="">Select a strategy</option>${strategies.map(s=>`<option value="${s.id}">${escape(s.name)}</option>`).join('')}</select></label><button type="button" id="chart-apply-strategy" class="secondary">Apply preset</button></div><div id="chart-strategy-result" role="status" hidden></div></div><div class="chart-action-row"><button type="button" id="chart-indicator-toggle" class="secondary" aria-expanded="false">Indicators</button>${info("chartStudies")}<button type="button" id="chart-level-toggle" class="secondary" aria-expanded="false">Price levels</button>${info("chartLevels")}<label class="chart-grid-label"><input type="checkbox" id="chart-grid" checked> Grid</label><button type="button" id="chart-clear" class="secondary">Clear chart</button>${info("chartClear")}<button type="button" id="chart-reset" class="plain">Reset layout</button></div>
  <section id="chart-indicators" class="chart-options" hidden aria-label="Technical indicators">
    <div class="between"><h3>Technical indicators</h3><button type="button" class="plain" id="chart-close-indicators">Done</button></div><p>Choose studies and adjust their parameters. <a href="/guide#studies">View the study guide</a>.</p>
    <div class="chart-indicator-list">${Object.entries(studyDefs).map(([id,d])=>`<div class="chart-study" data-study="${id}"><div class="chart-study-heading"><label class="chart-study-label"><input type="checkbox" data-study-enabled="${id}"> ${escape(d.label)}</label>${info("study:"+id)}</div>
      <div class="chart-study-params" hidden>${d.params.map(p=>`<label>${escape(p.label)}<input type="number" data-study-param="${p.key}" min="${p.min}" max="${p.max}" step="${p.step}" value="${p.value}" aria-label="${escape(d.label+' '+p.label)}"></label>`).join('')}</div>
    </div>`).join('')}</div>
  </section>
  <section id="chart-levels" class="chart-options" hidden aria-label="Saved price levels"><div class="between"><h3>Price levels</h3><button type="button" class="plain" id="chart-close-levels">Done</button></div><p>Set horizontal price levels manually or choose a price on the chart.</p><div class="chart-level-form"><label>Price (USD)<input type="number" id="chart-level-price" min=".0001" max="1000000" step=".0001" placeholder="0.00"></label><label>Label<input id="chart-level-label" maxlength="40" placeholder="Support or resistance"></label><button type="button" id="chart-add-level">Add level</button><button type="button" class="secondary" id="chart-pick-level">Pick on chart</button></div><div id="chart-level-list"></div></section>
  <div class="chart-readout" id="chart-readout" aria-label="Candle open high low close">Waiting for candles…</div>
  <div id="chart-study-legend" class="chart-study-legend"></div>
  <div class="chart-canvas" id="chart-canvas" role="img" aria-label="Interactive price chart. Drag to pan, scroll or pinch to zoom. Use the candle data table below for text values."></div>
  <div class="chart-footer"><small id="chart-status" role="status">Loading chart data…</small><small id="chart-save-status" role="status">${user?'Settings are saved to your account.':'Sign in to save chart settings and price levels.'}</small><small>Charts powered by <a href="https://www.tradingview.com/" target="_blank" rel="noopener noreferrer">TradingView Lightweight Charts™</a> · <a href="/assets/vendor/lightweight-charts-license.txt">License</a>.</small></div>
  <details class="chart-data-table"><summary>Recent candle data (accessible table)</summary><div id="chart-candle-table"></div></details>
</section>`;
}
