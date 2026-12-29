import { randomUUID,createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parse } from 'cookie';
import { stocks,findStock,practiceContracts,demoInstruments,categoryOf } from '../src/data/marketData.js';
import { marketCategories,defaultProfile } from '../src/data/broker.js';
import { info,helpDialog,guide } from './help.js';
import { portfolioChart } from './portfolio-chart.js';
import { strategyLibrary } from './strategy-library.js';
import { chartWorkspace } from './chart-workspace.js';
import { summary } from '../server/portfolio.js';

const assetVersion=createHash('sha256')
  .update(readFileSync(new URL('./public/style.css',import.meta.url)))
  .update(readFileSync(new URL('./public/client.js',import.meta.url)))
  .update(readFileSync(new URL('./public/charts-ui.js',import.meta.url)))
  .update(readFileSync(new URL('../src/data/charts.js',import.meta.url)))
  .update(readFileSync(new URL('../src/data/help.js',import.meta.url)))
  .update(readFileSync(new URL('../src/data/strategies.js',import.meta.url)))
  .update(readFileSync(new URL('../src/data/strategy-lab.js',import.meta.url)))
  .update(readFileSync(new URL('./public/strategy-lab-ui.js',import.meta.url)))
  .update(readFileSync(new URL('./public/help-ui.js',import.meta.url)))
  .update(readFileSync(new URL('./public/portfolio-ui.js',import.meta.url)))
  .update(readFileSync(new URL('../src/data/portfolio-chart.js',import.meta.url)))
  .digest('hex').slice(0,12);
const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const percent = n=>(n>0?'+':'')+n.toFixed(2)+'%';
const money = n=> n.toLocaleString('en-US',{style:'currency',currency:'USD'});
const symbols = {
  Home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  Discover:'M20 20L16 16M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 1 1 18 10.5',
  Portfolio:'M4 20V12H7V20ZM11 20V4H14V20ZM18 20V8H21V20Z',
  Strategies:'M3 19V5M3 19H21M6 15L11 10L15 13L21 6',
  Alerts:'M4 17H20L18 14V9A6 6 0 0 0 6 9V14ZM10 20Q12 23 14 20'
};
const nav = {'/':'Home','/discover':'Discover','/portfolio':'Portfolio','/strategies':'Strategies','/alerts':'Alerts'};
const routes = Object.fromEntries(demoInstruments.map(s=>['/stocks/'+s.symbol.toLowerCase(),s]));
const publicPaths = ['/', '/discover','/learn','/tools','/guide','/strategies','/license', ...Object.keys(routes)];
const icon = label=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[label]}"/></svg>`;
const href = s=>s.symbol.startsWith('MKT:')?'/market/'+encodeURIComponent(s.symbol.slice(4).toLowerCase()):'/stocks/'+encodeURIComponent(s.symbol.toLowerCase());
const ticker=s=>s.ticker||s.symbol;
const instrumentFor=(user,id)=>user.instruments[id]||findStock(id);
const move = s=>`<span class="${s.change<0?'negative':'positive'}">${s.change>0?'+':''}${s.change.toFixed(2)}%</span>`;
function chart(s,big=false){
  const values=s.points, min=Math.min(...values), spread=Math.max(...values)-min || 1;
  const w=big?540:122,h=big?172:42, id=(big?'major':'mini')+s.symbol;
  const points=values.map((v,i)=>[6+(w-12)*i/(values.length-1),h-7-(h-14)*(v-min)/spread]);
  const path=points.map(([x,y],i)=>{
    if(!i) return 'M'+x+' '+y;
    const [px,py]=points[i-1],m=(x+px)/2;
    return `C${m} ${py},${m} ${y},${x} ${y}`;
  }).join(' ');
  return `<svg class="${big?'chart':'spark'} ${s.change<0?'negative':'positive'}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${s.symbol} chart, ${values.at(-1)>values[0]?'up':'down'} over ${values.length} sample points">
    <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".29"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
    ${big?[.2,.5,.8].map(y=>`<path d="M0 ${y*h}H${w}" stroke="currentColor" opacity=".17" stroke-dasharray="4 5"/>`).join(''):''}
    <path data-chart-area d="${path} L${w-6} ${h} H6 Z" fill="url(#${id})"/>
    <path data-chart-line d="${path}" stroke="currentColor" stroke-width="${big?3.5:2.5}" fill="none"/>
    <circle data-chart-end cx="${w-6}" cy="${points.at(-1)[1]}" r="${big?5:3}" fill="currentColor"/></svg>`;
}
const row=s=>`<li data-company="${s.name} ${s.symbol}" data-sector="${s.sector}" data-symbol="${s.symbol}"><a class="stock" href="${href(s)}">
  <span class="mark ${s.symbol}" aria-hidden="true">${s.name[0]}</span><span><b>${s.symbol}</b><small>${s.name}</small></span>
  ${chart(s)}<span class="right"><b>${money(s.price)}</b>${move(s)}</span><span aria-hidden="true">›</span></a></li>`;
const marketRow=s=>`<li data-market-row="${escape(s.symbol)}"><a class="stock" href="${href(s)}"><span class="mark" aria-hidden="true">${escape(ticker(s)[0])}</span><span><b>${escape(ticker(s))}</b><small>${escape(s.name)}</small></span><span class="right"><b data-market-price>${money(s.price)}</b><span data-market-change class="${s.change<0?'negative':'positive'}">${s.change>0?'+':''}${s.change.toFixed(2)}%</span><small data-market-date>${s.stale?'Last saved quote':'Market reference'}</small></span></a></li>`;
const list = set=>`<ul class="stocks">${set.filter(Boolean).map(s=>s.source==='market'?marketRow(s):row(s)).join('')}</ul>`;
const header=(label,title,sub)=>`<header class="intro"><small class="eyebrow">${label}</small><h1>${title}</h1><p>${sub}</p></header>`;
const link=(url,label,secondary=false)=>`<a class="button${secondary?' secondary':''}" href="${url}">${label}</a>`;
const lessons=[
  ['Price and value','Price tells you what one share costs. Multiply it by the number of shares to estimate the company’s market value.','A company with 100 shares at $20 has a market value of $2,000.'],
  ['The role of cash','Your portfolio includes unspent cash. Buying a share moves money from cash into holdings. The commission reduces your total slightly at each trade.','Spend $150 on shares plus a $1 commission and you hold $849 in cash plus a $150 share.'],
  ['Reading a percentage','A percentage describes a change relative to a starting amount. Always check the comparison period.','A $5 increase on $100 is 5%. The same $5 on $200 is 2.5%.']
];
const totals=user=>{
  const held=user.holdings.reduce((n,h)=>n+h.equity,0);
  const margin=user.holdings.reduce((n,h)=>n+h.margin,0);
  return `<div class="amount" data-account-total>${money(held+user.cash)}</div><p><span data-account-cash>${money(user.cash)}</span> cash ${info("cash")} &nbsp; · &nbsp; <span data-account-equity>${money(held)}</span> position equity ${info("equity")}</p><p>Reserved margin ${info("margin")} <span data-account-margin>${money(margin)}</span></p><p>Net return ${info("returns")} <strong data-account-return class="${held+user.cash<1000?'negative':'positive'}">${money(held+user.cash-1000)} (${percent((held+user.cash-1000)/1000*100)})</strong> · Fees paid ${info("commission")} <span data-account-fees>${money(user.feesPaid)}</span></p>`;
};
function home(user,step){
  return `${header('Practice dashboard', user?'Your practice portfolio':'Learn investing by doing.',user?'Your simulated balance includes cash and positions. Market values refresh every minute.':'Scan real listed stocks and practise trades with $1,000 in virtual cash.')}
  <div class="grid">
  <section class="panel hero"><div><h2 class="eyebrow">${user?'Total simulated value':'Starting practice cash'} ${info('balance')}</h2>
  ${user?totals(user):'<div class="amount">$1,000.00</div><p>No deposit or brokerage account needed.</p>'}
  ${portfolioChart(user)}
  <div class="actions">${link(user?'/discover':'/register',user?'Scan stocks':'Start practising')}${link(user?'/portfolio':'/discover',user?'View portfolio':'Explore market',true)}</div></div></section>
  <section class="panel"><div class="between"><h2>Market movers ${info("scanner")}</h2><a href="/discover">Open scanner →</a></div>
  <p id="home-scan-status" role="status">Loading market data…</p><div id="home-scan-results"></div></section>
  <section class="panel strategy-home"><div><small class="eyebrow">Strategy library</small><h2>Explore trading strategies</h2><p>30 strategies with indicator settings, entry and exit functions, worked examples and chart presets.</p><div class="actions">${link("/strategies","Browse strategies")}${link("/guide","Learn indicators",true)}</div></div></section>
  <section class="panel"><div class="between"><h2>${user?'Your watchlist':'Your first trade'} ${info(user?"watchlist":"trade")}</h2><a href="/discover">Discover →</a></div>
  ${user?(!user.watchlist.length?'<p>Scan stocks and save a company to your watchlist. Market quotes refresh every minute.</p>':list(user.watchlist.map(id=>instrumentFor(user,id)))):'<p>Choose a stock from the live scanner. Review its quote, commission and margin before placing a simulated order.</p>'}</section>
  <section class="panel lesson"><small class="eyebrow">Quick lesson · ${step+1} of 3</small><h2>${lessons[step][0]}</h2><p>${lessons[step][1]}</p>
  <a href="/learn?lesson=${step+1}">See an example →</a><hr><h3>USD to EUR ${info("currency")}</h3>${exchange(1)}<a href="/tools">Trading calculators →</a><p><a href="/guide">Trading guide and indicators →</a></p></section></div>`;
}
const exchange=amount=>`<div class="rate" data-usd="${amount}" role="status">Loading reference rate…</div>`;
function discover(){
  return `${header('Market discovery','Stock scanner','Find listed US stocks, compare market movements and place simulated orders. Visible market data refreshes every minute.')}
  <section class="panel"><h2>Search any supported stock ${info("search")}</h2>
    <div class="filters"><label>Company or ticker<input type="search" id="search" placeholder="Try AMD or Apple"></label><div class="actions search-action"><button type="button" id="search-market">Search all US stocks</button></div></div>
    <div id="market-results" aria-live="polite"></div></section>
  <section class="panel"><div class="between"><h2>Market scanner ${info("scanner")}</h2><span class="pill">60-second refresh</span></div>
    <div class="scan-filters">
      <label>Market list<select id="scan-preset"><option value="active">Most active</option><option value="gainers">Top gainers</option><option value="losers">Top losers</option><option value="small">Small-cap stocks</option><option value="penny">Penny stocks</option></select></label>
      <label>Min. share price (USD)<input id="scan-minPrice" type="number" min="0" step="0.01" placeholder="Any"></label>
      <label>Max. share price (USD)<input id="scan-maxPrice" type="number" min="0" step="0.01" placeholder="Any"></label>
      <label>Min. daily change (%)<input id="scan-minChange" type="number" step="0.1" placeholder="Any"></label>
      </div><details class="scan-advanced"><summary>Advanced filters and sorting</summary><p>Volume ${info("volume")} · Market cap ${info("cap")} · P/E ${info("pe")} · Sector and country ${info("sector")}</p><div class="scan-filters">
      <label>Min. volume<input id="scan-minVolume" type="number" min="0" step="1" placeholder="Any"></label>
      <label>Min. market cap (USD)<input id="scan-minMarketCap" type="number" min="0" step="1" placeholder="Any"></label>
      <label>Max. market cap (USD)<input id="scan-maxMarketCap" type="number" min="0" step="1" placeholder="Any"></label>
      <label>Sector<select id="scan-sector"><option value="">All available sectors</option></select></label>
      <label>Country<select id="scan-country"><option value="">All available countries</option></select></label>
      <label>Max. P/E<input id="scan-maxPE" type="number" step="0.1" placeholder="Any"></label>
      <label>Sort by<select id="scan-sort"><option value="">Provider order</option><option value="gain">Largest gain</option><option value="loss">Largest loss</option><option value="price">Lowest price</option><option value="volume">Highest volume</option><option value="cap">Largest market cap</option><option value="pe">Lowest P/E</option></select></label>
    </div></details><div class="actions"><button id="run-scan">Run scan</button><button class="secondary" id="clear-scan">Clear scan filters</button></div>
    <p id="scan-status" role="status">Loading market data…</p><div id="scan-results"></div><p>Prices may be delayed or show the last closed trading session. Select a result to review its latest quote and place a simulated trade.</p></section>
  <section class="panel"><h2>Offline practice examples</h2><p>Fixed sample prices are retained for offline lessons and existing positions.</p>
    <div class="filters"><label>Sector<select id="sector"><option value="">All sectors</option>${[...new Set(stocks.map(s=>s.sector))].map(s=>`<option>${s}</option>`).join('')}</select></label>
    <label>Price movement<select id="movement"><option value="">All movements</option><option value="up">Gainers</option><option value="down">Decliners</option></select></label>
    <label>Sort by<select id="sort"><option value="">Default order</option><option value="gain">Largest gain</option><option value="price">Lowest price</option><option value="value">Lowest P/E</option></select></label></div>
    <div class="between"><h3 id="count" aria-live="polite">6 companies</h3><button id="clear" class="secondary" hidden>Clear filters</button></div>${list(stocks)}</section>
  <section class="panel"><h2>Futures and indices ${info("contracts")}</h2><p>Practice contracts use a simple $1 per point multiplier with no expiry or automatic liquidation.</p><ul class="stocks">${practiceContracts.map(s=>`<li><a class="stock" href="${href(s)}"><span class="mark" aria-hidden="true">${escape(s.name[0])}</span><span><b>${escape(s.name)}</b><small>${escape(s.sector)}</small></span><span class="right"><b>${money(s.price)}</b><small>Demo</small></span></a></li>`).join('')}</ul></section>`;
}
function tradeDialog(s,user,side){
  const buy=side==='buy';
  const position=user.holdings.find(h=>h.symbol===s.symbol);
  const owned=position?.shares || 0;
  const settings=user.profile[categoryOf(s)];
  const title=buy?'Buy':'Sell';
  const input=buy?'shares':'sell-shares', estimate=buy?'estimate':'sell-estimate';
  return `<dialog id="${side}" aria-labelledby="${side}-title"><form data-api="/api/${side}" action="/portfolio">
  <small class="eyebrow">Simulated order</small><h2 id="${side}-title">${title} ${escape(s.name)} (${escape(ticker(s))})</h2>
  <p><span data-order-price>${money(s.price)}</span> per unit · ${buy?money(user.cash)+' available':owned+' units owned'}<br><small>${buy?settings.leverage+':1 leverage':'Margin released from the existing position'} · Broker ${escape(user.profile.broker)}</small></p>
  <input type="hidden" name="requestId" value="${randomUUID()}"><input type="hidden" name="symbol" value="${escape(s.symbol)}"><input type="hidden" name="expectedPrice" value="${s.price}"><input type="hidden" name="expectedRevision" value="${user.profile.revision}">
  <label for="${input}">Whole shares</label>${info("quantity")}<div class="stepper">
  <button type="button" data-step="-1" class="secondary" aria-label="One fewer share">−</button>
  <input autofocus id="${input}" name="shares" type="number" inputmode="numeric" min="1" step="1" value="1" data-price="${s.price}" data-cash="${user.cash}" data-owned="${owned}" data-side="${side}" data-leverage="${settings.leverage}" data-flat="${settings.flat}" data-percent="${settings.percent}" data-per-unit="${settings.perUnit}" data-margin="${position?.margin||0}" data-entry-cost="${position?.entryCost||0}" aria-describedby="${estimate}" required>
  <button type="button" data-step="1" class="secondary" aria-label="One more share">+</button></div>
  <p>Costs ${info("commission")} · Margin ${info("margin")} · Cash ${info("cash")}</p><output id="${estimate}" for="${input}" class="trade-estimate" aria-live="polite" aria-atomic="true"></output>
  <div class="actions"><button type="submit">Confirm practice ${side}</button><button class="secondary" type="button" data-close>Cancel</button></div></form></dialog>`;
}
function company(s,user,key){
  const watched=user?.watchlist.includes(s.symbol);
  const target=Number((s.price*1.05).toFixed(2));
  const owned=user?.holdings.find(h=>h.symbol===s.symbol)?.shares || 0;
  const settings=user?.profile[categoryOf(s)];
  return `${header(escape(s.sector), escape(s.name)+' · '+escape(ticker(s)),escape(s.description))}
  <div class="grid instrument-grid"><section class="panel instrument-analysis" ${s.source==='market'?`data-live-instrument="${escape(s.symbol)}"`:''}><h2 class="eyebrow">${s.source==='market'?'Market price':'Practice price'} ${info('price')}</h2>
  <div class="amount" data-live-price>${money(s.price)}</div><span data-live-movement>${move(s)}</span> ${s.source==='market'?'daily movement':'demo move'} ${info('movement')}
  ${s.source==='market'?`<small data-live-date>${s.stale?'Last saved quote':escape(s.provider)} · ${escape(new Date(s.date).toLocaleString())}</small>`:'<small>Offline practice reference</small>'}
  ${chartWorkspace(s,user)}
  <hr>${exchange(s.price)}
  ${key&&s.source!=='market'&&!s.category?`<h3>Market reference · Finnhub</h3><div data-quote="${s.symbol}" role="status">Loading quote…</div>`:''}
  <p>${s.source==='market'?'Practice orders use the quoted USD reference. Refresh and review if the price changes.':'Practice orders use the fixed example price shown above.'}</p></section>
  <section class="panel"><h2>Practice desk ${info("trade")}</h2>
  ${user?`<p>Available cash ${info("cash")} <strong>${money(user.cash)}</strong></p><div class="stack">
  <button data-open="buy" ${s.stale?'disabled':''}>Practice buy</button>${owned&&!s.stale?'<button class="secondary" data-open="sell">Practice sell</button>':''}<small>Owned: ${owned} units · ${settings.leverage}:1 for new positions</small><a href="/profile">Broker commissions and leverage</a>${s.stale?'<p>Trading is unavailable until a new reference can be retrieved.</p>':''}<button class="secondary" data-open="target">Set price alert</button>
  <form data-api="/api/watchlist" data-message="${watched?'Removed from':'Added to'} watchlist"><input type="hidden" name="symbol" value="${s.symbol}"><input type="hidden" name="watching" value="${!watched}"><button class="secondary">${watched?'Remove from':'Add to'} watchlist</button></form></div>
  ${tradeDialog(s,user,'buy')}${tradeDialog(s,user,'sell')}
  <dialog id="target" aria-labelledby="target-title"><form data-api="/api/alerts" data-message="Alert saved" action="/alerts">
  <h2 id="target-title">Set a ${escape(ticker(s))} alert</h2>${info("alert")}<p>Checked on the Alerts page only. No emails or push notifications.</p>
  <input type="hidden" name="symbol" value="${s.symbol}"><label>Price above (USD)<input autofocus type="number" inputmode="decimal" name="target" min="0.01" max="1000000" step="0.01" value="${target}" required aria-describedby="target-help"></label>
  <small id="target-help" role="status">Enter $0.01 to $1,000,000 with up to two decimals.</small>
  <div class="actions"><button>Save alert</button><button class="secondary" type="button" data-close>Cancel</button></div></form></dialog>`:
  `<p>Sign in to save ${escape(ticker(s))} to your watchlist, practise an order or set a price target.</p><div class="actions">${link('/login?next='+href(s),'Sign in')}${link('/register?next='+href(s),'Create account',true)}</div>`}
  <hr><a href="/tools?symbol=${encodeURIComponent(s.symbol)}">Calculate a future price scenario →</a><h3>Market value · ${s.marketCap||'Unavailable'} ${info("cap")}</h3><p>Share price multiplied by shares outstanding.</p><h3>P/E ratio · ${s.pe||'Unavailable'} ${info("pe")}</h3><p>Price divided by earnings per share. Available demo metrics are examples.</p></section></div>`;
}
function portfolio(user){
  return `${header('Portfolio','Your holdings','Review cash, exposure and unrealised position P/L in dollars and percentage. Portfolio return includes paid commissions.')}
  <section class="panel hero"><h2 class="eyebrow">Total simulated value ${info("balance")}</h2>${totals(user)}${portfolioChart(user)}
  ${user.cash<0?'<p class="negative">Negative cash. Close positions to reduce exposure. This simulator does not model automatic liquidation.</p>':''}
  ${link('/discover','Explore stocks')}</section>
  <section class="panel"><h2>Holdings ${info("pnl")}</h2><p>Exposure ${info("exposure")} · Margin ${info("margin")} · Return on margin ${info("marginReturn")}</p>${user.holdings.length?user.holdings.map(h=>{
    const stock=instrumentFor(user,h.symbol);
    return `<div class="entry" data-position="${escape(h.symbol)}"><span><a href="${href(stock)}">${escape(ticker(stock))}</a><small>${escape(stock.name)}</small></span>
    <span>${h.shares} × ${money(h.averagePrice)}<small data-position-exposure>Exposure ${money(h.notional)}</small><small data-position-margin>Margin ${money(h.margin)}</small></span>
    <span><b data-position-equity>${money(h.equity)}</b><small data-position-profit class="${h.profit<0?'negative':'positive'}">P/L ${money(h.profit)} (${percent(h.profitPercent)})</small><small data-position-margin-return>${Math.abs(h.margin-h.entryCost)>.01?'Return on margin '+percent(h.marginReturnPercent):''}</small><small data-position-stale>${stock.stale?'Last saved quote':''}</small></span><a href="${href(stock)}">Trade →</a></div>`;
  }).join(''):'<p>Choose Practice buy on an instrument page to add your first holding.</p>'}</section>
  <section class="panel"><h2>Practice order history ${info("history")}</h2>${user.trades.map(t=>`<div class="entry"><time>${new Date(t.created_at).toISOString().slice(0,10)} UTC</time><b>${t.side==='sell'?'Sold':'Bought'} <span>${t.shares} × ${escape(t.symbol.replace(/^MKT:/,''))}</span></b><span>${money(t.shares*t.price)}<small>Fee ${money(t.fee)} · ${t.side==='sell'?'Cash received':'Cash charged'} ${money(t.net)}</small><small>Margin ${money(t.margin)}</small></span></div>`).join('')||'<p>No orders yet.</p>'}</section>`;
}
function alerts(user){
  return `${header('Alerts','Price targets','Checked against reference prices every minute while this page is open. No external notifications.')}
  <section class="panel"><div class="between"><h2>Saved alerts ${info("alert")}</h2><a href="/discover">Add from Discover →</a></div>
  ${user.alerts.map(a=>`<div class="entry" data-alert-id="${a.id}"><span><a href="${href(instrumentFor(user,a.symbol))}">${escape(ticker(instrumentFor(user,a.symbol)))}</a> above ${money(a.target)}<small data-alert-status>${!a.enabled?'Paused':instrumentFor(user,a.symbol).price>a.target?'Target exceeded':'Below or at target'} · Reference price ${money(instrumentFor(user,a.symbol).price)}</small></span>
  <form data-api="/api/alerts/${a.id}" data-message="Alert updated" class="actions"><button name="action" value="${a.enabled?'disable':'enable'}" class="secondary">${a.enabled?'Pause':'Resume'}</button><button name="action" value="remove" class="danger">Remove</button></form></div>`).join('')||'<p>No alerts yet. Open a company and select Set price alert.</p>'}</section>`;
}
function tools(symbol,selected,user){
  const choices=selected&&selected.source==='market'?[...demoInstruments,selected]:demoInstruments;
  const profile=user?.profile||defaultProfile;
  return `${header('Learning tools','Trading calculators','Explore hypothetical prices or splits without changing your account.')}
  <div class="grid"><section class="panel"><h2>Profit and loss scenario ${info("calculator")}</h2><p>Uses your broker commission and leverage settings when signed in.</p>
  <form id="profit-calc"><label>Company<select name="symbol">${choices.map(s=>{const b=profile[categoryOf(s)];return `<option value="${escape(s.symbol)}" data-price="${s.price}" data-leverage="${b.leverage}" data-flat="${b.flat}" data-percent="${b.percent}" data-per-unit="${b.perUnit}" ${s.symbol===symbol?'selected':''}>${escape(s.name)} · ${escape(ticker(s))}</option>`;}).join('')}</select></label>
  <label>Shares<input name="quantity" type="number" min="1" max="10000" step="1" value="2" required></label>
  <label>Hypothetical selling price (USD)<input name="future" type="number" min="0" max="1000000" step="0.01" value="${selected?.price || findStock(symbol)?.price || stocks[0].price}" required></label>
  <button>Calculate profit or loss</button><output class="trade-estimate" aria-live="polite"></output></form></section>
  <section class="panel"><h2>Stock split calculator ${info("split")}</h2><p>See how a split changes share count and price.</p><form id="split-calc">
  <label>Share price (USD)<input name="price" type="number" value="100" min="0.01" max="1000000" step="0.01" required></label>
  <label>Shares held<input name="held" type="number" value="4" min="0.01" max="1000000" step="0.01" required></label>
  <div class="filters"><label>Old shares<input name="old" type="number" value="1" min="1" max="1000000" step="1" required></label><label>New shares<input name="new" type="number" value="2" min="1" max="1000000" step="1" required></label></div>
  <button>Calculate split</button><output class="trade-estimate" aria-live="polite"></output></form></section></div>`;
}
const categoryLabel={stocks:'Stocks',futures:'Futures',indices:'Indices'};
function profilePage(user) {
  return `${header('Account','Broker profile','Configure the trading costs and leverage used for new simulated orders.')}
  <form data-api="/api/profile" data-message="Broker profile saved" action="/profile" class="profile-form">
    <section class="panel"><h2>Broker details ${info("broker")}</h2><label>Broker name<input name="broker" maxlength="80" value="${escape(user.profile.broker)}" required></label>
    <p>These are your custom practice settings. No broker account credentials are needed.</p></section>
    <div class="profile-grid">${marketCategories.map(category=>{const b=user.profile[category];return `<section class="panel"><h2>${categoryLabel[category]}</h2><p>Leverage ${info("leverage")} · Commission ${info("commission")}</p>
      <label>Leverage multiplier (n:1)<input name="${category}.leverage" type="number" min="1" max="100" step="1" value="${b.leverage}" required></label>
      <label>Fixed commission per order (USD)<input name="${category}.flat" type="number" min="0" max="10000" step="0.01" value="${b.flat}" required></label>
      <label>Commission per unit (USD)<input name="${category}.perUnit" type="number" min="0" max="10000" step="0.01" value="${b.perUnit}" required></label>
      <label>Commission (% of trade value)<input name="${category}.percent" type="number" min="0" max="10" step="0.0001" value="${b.percent}" required></label>
    </section>`;}).join('')}</div>
    <section class="panel"><h2>How leverage affects orders ${info("leverage")}</h2><p>At 5:1 leverage a $500 position requires $100 of margin, plus commission. Profit and loss still change with the full $500 exposure. Settings affect new purchases, while closing a position releases the original margin. Large losses may create negative cash. This simulator does not calculate funding costs or automatically liquidate positions.</p>
    <div class="actions"><button>Save broker profile</button></div></section>
  </form>`;
}
function account(register,next,expired){
  const title=register?'Create account':'Sign in';
  return `<section class="panel auth"><h1>${title}</h1>${info("session")}<p>${expired?'Your session has ended. Sign in again to continue.':register?'Start with $1,000 in practice cash.':'Continue with your saved portfolio.'}</p>
  <form method="post" data-api="/api/${register?'register':'login'}" action="${next}" data-message="${register?'Account created':'Signed in'}">
  <label>Email<input name="email" type="email" autocomplete="username" maxlength="254" required></label>
  <label>Password<input name="password" type="password" autocomplete="${register?'new':'current'}-password" minlength="12" maxlength="128" required aria-describedby="hint"></label>
  <small id="hint">Use 12 to 128 characters.</small><button>${title}</button></form>
  <a href="/${register?'login':'register'}?next=${next}">${register?'Already registered? Sign in':'New here? Create account'}</a></section>`;
}

function learn(step) {
  const [title,copy,example]=lessons[step];
  return `<article class="panel reader">${header('Lesson '+(step+1)+' of 3',title,copy)}<h2>Example ${info("lessons")}</h2><p><a href="/guide">Explore practical tips and trading logic →</a></p><p>${example}</p>
  <div class="actions">${step?link('/learn?lesson='+step,'Previous',true):''}
  ${step===2?link('/discover','Explore companies'):link('/learn?lesson='+(step+2),'Next lesson')}</div></article>`;
}
const prefs=`<dialog id="cookies" aria-labelledby="cookie-title"><h2 id="cookie-title">Cookie preferences</h2>${info("cookies")}
  <p>Essential cookies keep you signed in and store this choice. You can change it at any time. No advertising or analytics cookies.</p>
  <label class="check"><input type="checkbox" id="remember"> Remember my last lesson on this device for 30 days</label>
  <div class="actions"><button id="save">Save preferences</button><button id="reject" class="secondary">Essential only</button><button data-close class="secondary">Cancel</button></div></dialog>`;

export function pages(app,db,origin,key,market){
  const paths=[...publicPaths,'/portfolio','/alerts','/profile','/login','/register','/market/:ticker'];
  app.get('/robots.txt',(req,res)=>res.type('text').send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /portfolio\nDisallow: /alerts\nDisallow: /profile\nSitemap: ${origin}/sitemap.xml\n`));
  const indexable=[...publicPaths,'/learn?lesson=2','/learn?lesson=3'];
  app.get('/sitemap.xml',(req,res)=>res.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${indexable.map(p=>`<url><loc>${origin}${p}</loc></url>`).join('')}</urlset>`));
  app.get(paths,async(req,res)=>{
    const path=req.path.toLowerCase().replace(/\/$/,'')||'/';
    if(path!==req.path) return res.redirect(301,path);
    if (!req.account && ['/portfolio','/alerts','/profile'].includes(path)) return res.redirect('/login?next='+path);
    const user=req.account?await summary(db,req.account,market):null;
    const stock=routes[path] || (req.params.ticker?await market.instrument('MKT:'+req.params.ticker.toUpperCase(),{allowStale:true}):null);
    if(req.params.ticker&&!stock)return res.status(404).send('Stock not found. <a href="/discover">Return to Discover</a>');
    const cookies=parse(req.headers.cookie || '');
    const optional=cookies.ss_choice==='lessons';
    const lesson=Number(req.query.lesson || (optional && cookies.ss_lesson) || 1);
    const step=[1,2,3].includes(lesson)?lesson-1:0;
    const next=publicPaths.concat(['/portfolio','/alerts','/profile']).includes(req.query.next)||typeof req.query.next==='string'&&/^\/market\/[a-z0-9.-]{1,16}$/.test(req.query.next)?req.query.next:'/portfolio';
    const login=['/register','/login'].includes(path);
    if(login && user) return res.redirect(next);
    const selectedTool=path==='/tools'&&typeof req.query.symbol==='string'?await market.instrument(req.query.symbol,{allowStale:true}):null;
    const [label,description,render]=stock?[stock.name+' ('+ticker(stock)+')',stock.description+' Learn using a simulated '+stock.symbol+' order.',()=>company(stock,user,key)]:({
      '/':['Home','Practise investing with virtual cash, short lessons, a personal watchlist and simulated trades.',()=>home(user,step)],
      '/discover':['Discover','Search US stocks, filter sample companies and explore futures and indices.',discover],
      '/license':['Copyright and license','StockStart ownership and terms of permitted use.',()=>`<section class="panel reader"><h1>Copyright and license</h1><p>© 2026 Edgars Mihailovskis. All rights reserved.</p><p>StockStart's original code, design and assets are proprietary. Unauthorized copying, redistribution, reuse, deployment or commercial exploitation is prohibited. Access to the authorized hosted demo is permitted for personal learning and coursework evaluation. Third-party components and earlier releases retain their respective licenses.</p><p><a href="/assets/stockstart-license.txt">Read the full license notice</a>.</p></section>`],
      '/strategies':['Trading strategies','Explore 30 detailed practice strategies with chart settings, rules and examples.',()=>strategyLibrary(user)],
      '/guide':['Trading guide','Trading tips, simulated trading logic and 30 technical studies.',guide],
      '/tools':['Trading calculators','Calculate hypothetical trading returns and stock splits.',()=>tools(req.query.symbol,selectedTool,user)],
      '/learn':[lessons[step][0],lessons[step][1],()=>learn(step)],
      '/profile':['Broker profile','Configure simulated brokerage commissions and leverage.',()=>profilePage(user)],
      '/portfolio':['Portfolio','Review simulated holdings, available cash and practice orders.',()=>portfolio(user)],
      '/alerts':['Alerts','Manage saved practice price targets and review their status.',()=>alerts(user)],
      '/login':['Sign in','Access your personal practice portfolio and saved stocks.',()=>account(false,next,req.query.expired==='1')],
      '/register':['Create account','Create a StockStart account with virtual cash for practice.',()=>account(true,next,false)]
    })[path];
    const title=escape(label+' · StockStart'), desc=escape(description), url=origin+path+(path==='/learn' && step?'?lesson='+(step+1):'');
    const active=stock?'/discover':path;
    res.send(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title}</title><meta name="description" content="${desc}"><link rel="canonical" href="${url}">
    <meta property="og:type" content="website"><meta property="og:title" content="${title}"><meta property="og:description" content="${desc}">
    <meta property="og:url" content="${url}"><meta property="og:image" content="${origin}/assets/preview.png"><meta property="og:image:alt" content="StockStart practice portfolio">
    ${publicPaths.includes(path)?'':'<meta name="robots" content="noindex">'}
    <link rel="icon" href="/assets/logo.svg"><link rel="stylesheet" href="/assets/style.css?v=${assetVersion}"><script type="module" src="/assets/client.js?v=${assetVersion}"></script><script type="module" src="/assets/help-ui.js?v=${assetVersion}"></script>${stock?`<script type="module" src="/assets/charts-ui.js?v=${assetVersion}"></script>`:''}${path==='/strategies'?`<script type="module" src="/assets/strategy-lab-ui.js?v=${assetVersion}"></script>`:''}</head>
    <body data-account-view="${user&&['/','/portfolio','/alerts'].includes(path)?'true':'false'}" data-lesson="${path==='/learn'?step+1:''}"><a class="skip" href="#main">Skip to content</a>
    <header class="top"><div class="bar"><a class="logo" href="/"><img src="/assets/logo.svg" height="36" width="36" alt="">Stock<span>Start</span></a>
    <nav aria-label="Main">${Object.entries(nav).map(([p,name])=>`<a href="${p}" ${active===p?'aria-current="page"':''}>${icon(name)}${name}</a>`).join('')}</nav>
    <div class="account">${user?`<a class="profile-link" href="/profile" ${path==='/profile'?'aria-current="page"':''}>Profile</a><form data-api="/api/logout" action="/" data-message="Signed out"><button class="secondary" title="${escape(user.email)}">Sign out</button></form>`:link('/login','Sign in',true)}</div></div></header>
    ${['lessons','essential'].includes(cookies.ss_choice)?'':`<aside id="consent" aria-label="Cookie choices"><span>Essential cookies keep you signed in. Remembering lessons is optional.</span><button class="secondary" data-open="cookies">Manage</button><button id="only">Essential only</button></aside>`}
    <main id="main" tabindex="-1">
    ${path!=='/'?`<nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> / ${stock?'<a href="/discover">Discover</a> / ':''}<span aria-current="page">${escape(label)}</span></nav>`:''}
    <div id="status" role="status"></div>${render()}</main>
    <footer><span>Practice only · Simulated USD · No real trades</span><small>© 2026 Edgars Mihailovskis. All rights reserved. <a href="/license">License</a></small><a href="/learn">Lessons</a><a href="/tools">Calculators</a><a href="/guide">Trading guide</a><a href="/strategies">Trading strategies</a>${user?'<a href="/profile">Broker profile</a>':''}<button class="plain" data-open="cookies">Cookie preferences</button></footer>
    ${prefs}${helpDialog}</body></html>`);
  });
  app.use((req,res)=>res.status(404).type('html').send('<title>Page missing · StockStart</title><h1>Page not found</h1><a href="/">Return home</a>'));
}
