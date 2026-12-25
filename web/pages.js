import { randomUUID } from 'node:crypto';
import { parse } from 'cookie';
import { stocks,findStock } from '../src/data/marketData.js';
import { summary } from '../server/portfolio.js';

const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const money = n=> n.toLocaleString('en-US',{style:'currency',currency:'USD'});
const symbols = {
  Home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  Discover:'M20 20L16 16M18 10.5A7.5 7.5 0 1 1 3 10.5A7.5 7.5 0 1 1 18 10.5',
  Portfolio:'M4 20V12H7V20ZM11 20V4H14V20ZM18 20V8H21V20Z',
  Alerts:'M4 17H20L18 14V9A6 6 0 0 0 6 9V14ZM10 20Q12 23 14 20'
};
const nav = {'/':'Home','/discover':'Discover','/portfolio':'Portfolio','/alerts':'Alerts'};
const routes = Object.fromEntries(stocks.map(s=>['/stocks/'+s.symbol.toLowerCase(),s]));
const publicPaths = ['/', '/discover','/learn', ...Object.keys(routes)];
const icon = label=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[label]}"/></svg>`;
const href = s=>'/stocks/'+s.symbol.toLowerCase();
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
  return `<svg class="${big?'chart':'spark'} ${s.change<0?'negative':'positive'}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${s.symbol} illustrative trend, ${values.at(-1)>values[0]?'up':'down'} over ${values.length} sample points">
    <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".29"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
    ${big?[.2,.5,.8].map(y=>`<path d="M0 ${y*h}H${w}" stroke="currentColor" opacity=".17" stroke-dasharray="4 5"/>`).join(''):''}
    <path d="${path} L${w-6} ${h} H6 Z" fill="url(#${id})"/>
    <path d="${path}" stroke="currentColor" stroke-width="${big?3.5:2.5}" fill="none"/>
    <circle cx="${w-6}" cy="${points.at(-1)[1]}" r="${big?5:3}" fill="currentColor"/></svg>`;
}
const row=s=>`<li data-company="${s.name} ${s.symbol}" data-sector="${s.sector}"><a class="stock" href="${href(s)}">
  <span class="mark ${s.symbol}" aria-hidden="true">${s.name[0]}</span><span><b>${s.symbol}</b><small>${s.name}</small></span>
  ${chart(s)}<span class="right"><b>${money(s.price)}</b>${move(s)}</span><span aria-hidden="true">›</span></a></li>`;
const list = set=>`<ul class="stocks">${set.map(row).join('')}</ul>`;
const header=(label,title,sub)=>`<header class="intro"><small class="eyebrow">${label}</small><h1>${title}</h1><p>${sub}</p></header>`;
const link=(url,label,secondary=false)=>`<a class="button${secondary?' secondary':''}" href="${url}">${label}</a>`;
const lessons=[
  ['Price and value','Price tells you what one share costs. Multiply it by the number of shares to estimate the company’s market value.','A company with 100 shares at $20 has a market value of $2,000.'],
  ['The role of cash','Your portfolio includes unspent cash. Buying a share moves money from cash into holdings. The total stays the same at the time of a practice purchase.','Spend $150 of $1,000 and you hold $850 in cash plus a $150 share.'],
  ['Reading a percentage','A percentage describes a change relative to a starting amount. Always check the comparison period.','A $5 increase on $100 is 5%. The same $5 on $200 is 2.5%.']
];
const totals=user=>{
  const held=user.holdings.reduce((n,h)=>n+h.shares*findStock(h.symbol).price,0);
  return `<div class="amount">${money(held+user.cash)}</div><p>${money(user.cash)} cash &nbsp; · &nbsp; ${money(held)} invested</p>`;
};
function home(user,step){
  const featured=stocks[1];
  return `${header('Practice dashboard', user?'Your practice portfolio':'Learn investing by doing.',user?'Your simulated balance includes cash and holdings.':'Explore six companies and practise buying shares with $1,000 in virtual cash.')}
  <div class="grid">
  <section class="panel hero"><div><h2 class="eyebrow">${user?'Total simulated value':'Starting practice cash'}</h2>
  ${user?totals(user):'<div class="amount">$1,000.00</div><p>No deposit or brokerage account needed.</p>'}
  <div class="actions">${link(user?'/discover':'/register',user?'Explore stocks':'Start practising')}${link(user?'/portfolio':'/discover',user?'View portfolio':'Explore stocks',true)}</div></div></section>
  <section class="panel featured"><div class="between"><h2>${featured.name}</h2><span class="pill">Demo trend</span></div>
  <b>${money(featured.price)} &nbsp; ${move(featured)}</b>${chart(featured,true)}<a href="${href(featured)}">Explore NVDA →</a></section>
  <section class="panel"><div class="between"><h2>${user?'Your watchlist':'Companies to explore'}</h2><a href="/discover">View all →</a></div>
  ${user && !user.watchlist.length?'<p>Open a company and choose “Add to watchlist” to see it here.</p>':list(user?user.watchlist.map(findStock):stocks.slice(0,3))}</section>
  <section class="panel lesson"><small class="eyebrow">Quick lesson · ${step+1} of 3</small><h2>${lessons[step][0]}</h2><p>${lessons[step][1]}</p>
  <a href="/learn?lesson=${step+1}">See an example →</a><hr><h3>USD to EUR</h3>${exchange(1)}</section></div>`;
}
const exchange=amount=>`<div class="rate" data-usd="${amount}" role="status">Loading reference rate…</div>`;
function discover(){
  return `${header('Practice market','Discover companies','Search by name or ticker. Prices and changes are illustrative.')}
  <section class="panel"><div class="filters"><label>Company or ticker<input type="search" id="search" placeholder="Try Apple or AAPL"></label>
  <label>Sector<select id="sector"><option value="">All sectors</option>${[...new Set(stocks.map(s=>s.sector))].map(s=>`<option>${s}</option>`).join('')}</select></label></div>
  <div class="between"><h2 id="count" aria-live="polite">6 companies</h2><button id="clear" class="secondary" hidden>Clear filters</button></div>${list(stocks)}</section>`;
}
function company(s,user,key){
  const watched=user?.watchlist.includes(s.symbol);
  const target=Number((s.price*1.05).toFixed(2));
  return `${header(s.sector, s.name+' · '+s.symbol,s.description)}
  <div class="grid"><section class="panel"><h2 class="eyebrow">Practice price</h2>
  <div class="amount">${money(s.price)}</div>${move(s)} demo move
  ${chart(s,true)}<small>Illustrative series · ${s.points.length} sample points</small>
  <hr>${exchange(s.price)}
  ${key?`<h3>Market reference · Finnhub</h3><div data-quote="${s.symbol}" role="status">Loading quote…</div>`:''}
  <p>Practice orders always use the fixed USD price shown above.</p></section>
  <section class="panel"><h2>Practice desk</h2>
  ${user?`<p>Available cash <strong>${money(user.cash)}</strong></p><div class="stack">
  <button data-open="buy">Practice buy</button><button class="secondary" data-open="target">Set price alert</button>
  <form data-api="/api/watchlist" data-message="${watched?'Removed from':'Added to'} watchlist"><input type="hidden" name="symbol" value="${s.symbol}"><input type="hidden" name="watching" value="${!watched}"><button class="secondary">${watched?'Remove from':'Add to'} watchlist</button></form></div>
  <dialog id="buy" aria-labelledby="buy-title"><form data-api="/api/buy" data-message="Practice purchase saved" action="/portfolio">
  <small class="eyebrow">Simulated order</small><h2 id="buy-title">Buy ${s.name} (${s.symbol})</h2><p>${money(s.price)} per share · ${money(user.cash)} available</p>
  <input type="hidden" name="requestId" value="${randomUUID()}"><input type="hidden" name="symbol" value="${s.symbol}">
  <label for="shares">Whole shares</label>
  <div class="stepper">
    <button type="button" data-step="-1" class="secondary" aria-label="One fewer share">−</button>
    <input autofocus id="shares" name="shares" type="number" inputmode="numeric" step="1" min="1" value="1" data-price="${s.price}" data-cash="${user.cash}" aria-describedby="estimate" required>
    <button type="button" data-step="1" class="secondary" aria-label="One more share">+</button>
  </div>
  <output id="estimate" for="shares" aria-live="polite" aria-atomic="true"></output>
  <div class="actions"><button type="submit">Confirm practice buy</button><button class="secondary" type="button" data-close>Cancel</button></div></form></dialog>
  <dialog id="target" aria-labelledby="target-title"><form data-api="/api/alerts" data-message="Alert saved" action="/alerts">
  <h2 id="target-title">Set a ${s.symbol} alert</h2><p>Checked on the Alerts page only. No emails or push notifications.</p>
  <input type="hidden" name="symbol" value="${s.symbol}"><label>Price above (USD)<input autofocus type="number" inputmode="decimal" name="target" min="0.01" max="1000000" step="0.01" value="${target}" required aria-describedby="target-help"></label>
  <small id="target-help" role="status">Enter $0.01 to $1,000,000 with up to two decimals.</small>
  <div class="actions"><button>Save alert</button><button class="secondary" type="button" data-close>Cancel</button></div></form></dialog>`:
  `<p>Sign in to save ${s.symbol} to your watchlist, practise an order or set a price target.</p><div class="actions">${link('/login?next='+href(s),'Sign in')}${link('/register?next='+href(s),'Create account',true)}</div>`}
  <hr><h3>Market value · ${s.marketCap}</h3><p>Share price multiplied by shares outstanding.</p><h3>P/E ratio · ${s.pe}</h3><p>Price divided by earnings per share. These figures are examples.</p></section></div>`;
}
function portfolio(user){
  return `${header('Portfolio','Your holdings','Your cash and shares are simulated. Prices are fixed for practice.')}
  <section class="panel hero"><h2 class="eyebrow">Total simulated value</h2>${totals(user)}${link('/discover','Explore stocks')}</section>
  <section class="panel"><h2>Holdings</h2>${user.holdings.length?user.holdings.map(h=>`<div class="entry"><a href="${href(findStock(h.symbol))}">${h.symbol}</a><span>${h.shares} × ${money(h.averagePrice)}</span><b>${money(h.shares*h.averagePrice)}</b></div>`).join(''):'<p>Choose Practice buy on a company page to add your first holding.</p>'}</section>
  <section class="panel"><h2>Practice order history</h2>${user.trades.map(t=>`<div class="entry"><time>${new Date(t.created_at).toISOString().slice(0,10)} UTC</time><b>${t.shares} × ${t.symbol}</b><span>${money(t.shares*t.price)}</span></div>`).join('')||'<p>No orders yet.</p>'}</section>`;
}
function alerts(user){
  return `${header('Alerts','Price targets','Checked against fixed practice prices whenever you open this page. No external notifications.')}
  <section class="panel"><div class="between"><h2>Saved alerts</h2><a href="/discover">Add from Discover →</a></div>
  ${user.alerts.map(a=>`<div class="entry"><span><a href="${href(findStock(a.symbol))}">${a.symbol}</a> above ${money(a.target)}<small>${!a.enabled?'Paused':findStock(a.symbol).price>a.target?'Target exceeded':'Below or at target'} · Demo price ${money(findStock(a.symbol).price)}</small></span>
  <form data-api="/api/alerts/${a.id}" data-message="Alert updated" class="actions"><button name="action" value="${a.enabled?'disable':'enable'}" class="secondary">${a.enabled?'Pause':'Resume'}</button><button name="action" value="remove" class="danger">Remove</button></form></div>`).join('')||'<p>No alerts yet. Open a company and select Set price alert.</p>'}</section>`;
}
function account(register,next,expired){
  const title=register?'Create account':'Sign in';
  return `<section class="panel auth"><h1>${title}</h1><p>${expired?'Your session has ended. Sign in again to continue.':register?'Start with $1,000 in practice cash.':'Continue with your saved portfolio.'}</p>
  <form method="post" data-api="/api/${register?'register':'login'}" action="${next}" data-message="${register?'Account created':'Signed in'}">
  <label>Email<input name="email" type="email" autocomplete="username" maxlength="254" required></label>
  <label>Password<input name="password" type="password" autocomplete="${register?'new':'current'}-password" minlength="12" maxlength="128" required aria-describedby="hint"></label>
  <small id="hint">Use 12 to 128 characters.</small><button>${title}</button></form>
  <a href="/${register?'login':'register'}?next=${next}">${register?'Already registered? Sign in':'New here? Create account'}</a></section>`;
}

function learn(step) {
  const [title,copy,example]=lessons[step];
  return `<article class="panel reader">${header('Lesson '+(step+1)+' of 3',title,copy)}<h2>Example</h2><p>${example}</p>
  <div class="actions">${step?link('/learn?lesson='+step,'Previous',true):''}
  ${step===2?link('/discover','Explore companies'):link('/learn?lesson='+(step+2),'Next lesson')}</div></article>`;
}
const prefs=`<dialog id="cookies" aria-labelledby="cookie-title"><h2 id="cookie-title">Cookie preferences</h2>
  <p>Essential cookies keep you signed in and store this choice. You can change it at any time. No advertising or analytics cookies.</p>
  <label class="check"><input type="checkbox" id="remember"> Remember my last lesson on this device for 30 days</label>
  <div class="actions"><button id="save">Save preferences</button><button id="reject" class="secondary">Essential only</button><button data-close class="secondary">Cancel</button></div></dialog>`;

export function pages(app,db,origin,key){
  const paths=[...publicPaths,'/portfolio','/alerts','/login','/register'];
  app.get('/robots.txt',(req,res)=>res.type('text').send(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /portfolio\nDisallow: /alerts\nSitemap: ${origin}/sitemap.xml\n`));
  const indexable=[...publicPaths,'/learn?lesson=2','/learn?lesson=3'];
  app.get('/sitemap.xml',(req,res)=>res.type('xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${indexable.map(p=>`<url><loc>${origin}${p}</loc></url>`).join('')}</urlset>`));
  app.get(paths,async(req,res)=>{
    const path=req.path.toLowerCase().replace(/\/$/,'')||'/';
    if(path!==req.path) return res.redirect(301,path);
    if (!req.account && ['/portfolio','/alerts'].includes(path)) return res.redirect('/login?next='+path);
    const user=req.account?await summary(db,req.account):null;
    const stock=routes[path];
    const cookies=parse(req.headers.cookie || '');
    const optional=cookies.ss_choice==='lessons';
    const lesson=Number(req.query.lesson || (optional && cookies.ss_lesson) || 1);
    const step=[1,2,3].includes(lesson)?lesson-1:0;
    const next=publicPaths.concat(['/portfolio','/alerts']).includes(req.query.next)?req.query.next:'/portfolio';
    const login=['/register','/login'].includes(path);
    if(login && user) return res.redirect(next);
    const [label,description,render]=stock?[stock.name+' ('+stock.symbol+')',stock.description+' Learn using a simulated '+stock.symbol+' order.',()=>company(stock,user,key)]:({
      '/':['Home','Practise investing with virtual cash, short lessons, a personal watchlist and simulated trades.',()=>home(user,step)],
      '/discover':['Discover','Browse companies, filter by sector and compare six example prices for practice.',discover],
      '/learn':[lessons[step][0],lessons[step][1],()=>learn(step)],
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
    <link rel="icon" href="/assets/logo.svg"><link rel="stylesheet" href="/assets/style.css"><script defer src="/assets/client.js"></script></head>
    <body data-lesson="${path==='/learn'?step+1:''}"><a class="skip" href="#main">Skip to content</a>
    <header class="top"><div class="bar"><a class="logo" href="/"><img src="/assets/logo.svg" height="36" width="36" alt="">Stock<span>Start</span></a>
    <nav aria-label="Main">${Object.entries(nav).map(([p,name])=>`<a href="${p}" ${active===p?'aria-current="page"':''}>${icon(name)}${name}</a>`).join('')}</nav>
    <div class="account">${user?`<form data-api="/api/logout" action="/" data-message="Signed out"><button class="secondary" title="${escape(user.email)}">Sign out</button></form>`:link('/login','Sign in',true)}</div></div></header>
    ${['lessons','essential'].includes(cookies.ss_choice)?'':`<aside id="consent" aria-label="Cookie choices"><span>Essential cookies keep you signed in. Remembering lessons is optional.</span><button class="secondary" data-open="cookies">Manage</button><button id="only">Essential only</button></aside>`}
    <main id="main" tabindex="-1">
    ${path!=='/'?`<nav class="crumb" aria-label="Breadcrumb"><a href="/">Home</a> / ${stock?'<a href="/discover">Discover</a> / ':''}<span aria-current="page">${escape(label)}</span></nav>`:''}
    <div id="status" role="status"></div>${render()}</main>
    <footer><span>Practice only · Simulated USD · No real trades</span><a href="/learn">Lessons</a><button class="plain" data-open="cookies">Cookie preferences</button></footer>
    ${prefs}</body></html>`);
  });
  app.use((req,res)=>res.status(404).type('html').send('<title>Page missing · StockStart</title><h1>Page not found</h1><a href="/">Return home</a>'));
}
