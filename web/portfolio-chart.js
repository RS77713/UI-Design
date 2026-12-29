import { info } from './help.js';
export function portfolioChart(user){
  return `<section class="portfolio-chart" data-portfolio-chart data-signed-in="${Boolean(user)}"><div class="between"><h3>Portfolio performance ${info('portfolioHistory')}</h3>${user?'<small id="portfolio-change"></small>':''}</div>
    ${user?`<div class="portfolio-ranges" role="group" aria-label="Portfolio chart range">${['1D','1W','1M','ALL'].map(r=>`<button type="button" class="secondary" data-portfolio-range="${r}" aria-pressed="${r==='1W'}">${r}</button>`).join('')}</div>`:''}
    <svg id="portfolio-plot" viewBox="0 0 640 225" role="img" aria-label="Simulated portfolio value chart"><path d="M12 180 H548" stroke="#71819a" stroke-dasharray="4 5"/><text x="559" y="185" fill="#bac5d5" font-size="12">$1,000</text><circle cx="12" cy="180" r="4" fill="#83baff"/></svg>
    <div class="portfolio-chart-footer"><span id="portfolio-chart-status" role="status">${user?'Loading recorded account values…':'Starting account value. Sign in to record your portfolio performance.'}</span>${user?'<span id="portfolio-chart-readout"></span>':''}</div>
    ${user?'<details><summary>Recorded values</summary><div id="portfolio-values"></div></details>':''}</section>`;
}
