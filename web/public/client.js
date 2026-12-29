import { refreshPortfolio } from './portfolio-ui.js';
import { filterScan,marketRefreshMs } from '/shared/scan.js';
import { compareStocks, estimateTrade, priceScenario, splitScenario } from '/shared/trading.js';
import { findStock } from '/shared/marketData.js';
const $ = selector => document.querySelector(selector);
const statusBox = $('#status');
function flash(text) {
  try {
    if (text) sessionStorage.setItem('notice',text);
    else {
      const notice = sessionStorage.getItem('notice');
      sessionStorage.removeItem('notice');
      return notice;
    }
  } catch { /* Storage restrictions should not block forms or navigation. */ }
}
const message = flash();
if (message) {
  statusBox.textContent = message;
}
window.addEventListener('pageshow', event => { if (event.persisted) location.reload(); });
const remember = $('#remember');
const allowed = () => document.cookie.split('; ').includes('ss_choice=lessons');
function cookie(key,value,days) {
  document.cookie = key+'='+value+'; Path=/; Max-Age='+days*86400+'; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
}
function trackLesson() {
  const page = document.body.dataset.lesson;
  if (allowed() && page) cookie('ss_lesson',page,30);
}
trackLesson();
function choose(yes) {
  const fromBanner=$('#consent') && !$('#cookies').open || $('#consent')?.contains(lastOpener);
  cookie('ss_choice',yes?'lessons':'essential',180);
  if (!yes) cookie('ss_lesson','',0);
  else trackLesson();
  $('#cookies').close();
  $('#consent')?.remove();
  statusBox.textContent = 'Cookie preferences saved.';
  if (fromBanner) $('#main').focus({preventScroll:true});
}
let lastOpener;
$('#only')?.addEventListener('click',()=>choose(false));
$('#reject').onclick=()=>choose(false);
$('#save').onclick=()=>choose(remember.checked);
document.querySelectorAll('[data-open]').forEach(button=>button.onclick=()=>{
  lastOpener=button;
  const dialog=document.getElementById(button.dataset.open);
  if (dialog.id==='cookies') remember.checked=allowed();
  dialog.showModal();
});
document.querySelectorAll('[data-close]').forEach(button=>button.onclick=()=>button.closest('dialog').close());

if ($('#search')) {
  const search=$('#search'), sector=$('#sector'), movement=$('#movement'), sort=$('#sort');
  const filter=()=>{
    let n=0;
    const rows=[...document.querySelectorAll('[data-company]')].sort((a,b)=>compareStocks(findStock(a.dataset.symbol),findStock(b.dataset.symbol),sort.value));
    for (const row of rows) {
      const stock=findStock(row.dataset.symbol);
      row.parentElement.append(row);
      row.hidden = !row.dataset.company.toLowerCase().includes(search.value.trim().toLowerCase()) ||
        Boolean(sector.value && row.dataset.sector!==sector.value) ||
        (movement.value==='up' && stock.change<=0) || (movement.value==='down' && stock.change>=0);
      if (!row.hidden) n++;
    }
    $('#count').textContent=n?(n===1?'1 company':n+' companies'):'No matches. Try another name or sector.';
    $('#clear').hidden=!sector.value&&!search.value&&!movement.value&&!sort.value;
  };
  search.oninput=sector.onchange=movement.onchange=sort.onchange=filter;
  $('#clear').onclick=()=>{ search.value=sector.value=movement.value=sort.value='';filter();search.focus(); };
  filter();
}
const fmt=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
for (const input of document.querySelectorAll('[name=shares]')) {
  const {cash,owned,side,leverage,flat,percent,perUnit,margin,entryCost}=input.dataset;
  const settings={leverage:Number(leverage),flat:Number(flat),percent:Number(percent),perUnit:Number(perUnit)};
  const position={shares:Number(owned),margin:Number(margin),entryCost:Number(entryCost)};
  const buy=side==='buy';
  const form=input.form;
  const less=form.querySelector('[data-step="-1"]'),more=form.querySelector('[data-step="1"]');
  const submit=form.querySelector('[type=submit]');
  const estimate=form.querySelector('output');
  const update=()=>{
    const n=input.valueAsNumber;
    const result=estimateTrade(side,n,Number(input.dataset.price),Number(cash),Number(owned),settings,position);
    const valid=input.validity.valid && result.valid && !input.dataset.quoteBlocked;
    input.setAttribute('aria-invalid',String(!valid));
    estimate.textContent=input.dataset.quoteBlocked|| (valid ? (buy?'Share cost ':'Gross proceeds ')+fmt.format(result.gross)+' · Commission '+fmt.format(result.fee)+(buy&&settings.leverage>1?' · Margin '+fmt.format(result.margin):(!buy&&(result.margin!==result.gross||result.profit!==0)?' · Margin released '+fmt.format(result.margin)+' · P/L '+fmt.format(result.profit):''))+' · '+(buy?'Total cost ':'Net proceeds ')+fmt.format(result.net)+' · Cash '+(buy?'left ':'after sale ')+fmt.format(result.cashAfter):
      !result.limit ? (buy?'Insufficient practice cash including commission.':'You have no units to sell.'):'Enter a whole number from 1 to '+result.limit+'.');
    less.disabled=!result.limit||n<=1;
    more.disabled=!result.limit||n>=result.limit;
    submit.disabled=!valid||form.getAttribute('aria-busy')==='true';
    return result.limit;
  };
  for (const button of [less,more]) button.onclick=()=>{
    const current=Number.isSafeInteger(input.valueAsNumber)?input.valueAsNumber:0;
    input.value=String(Math.min(update(),Math.max(1,current+Number(button.dataset.step))));
    update();
    if(button.disabled)input.focus();
  };
  input.oninput=update;
  update();
}
const profit=$('#profit-calc');
if(profit) profit.onsubmit=event=>{
  event.preventDefault();
  const data=Object.fromEntries(new FormData(profit));
  const option=profit.elements.symbol.selectedOptions[0];
  const settings={leverage:Number(option.dataset.leverage),flat:Number(option.dataset.flat),percent:Number(option.dataset.percent),perUnit:Number(option.dataset.perUnit)};
  const result=priceScenario(data.symbol,Number(data.quantity),Number(data.future),settings,Number(option.dataset.price));
  profit.querySelector('output').textContent=result?
    'Purchase '+fmt.format(result.cost)+' · Margin '+fmt.format(result.margin)+' · Sale proceeds '+fmt.format(result.proceeds)+' · Net return '+fmt.format(result.gain)+' ('+result.percent.toFixed(2)+'%) · Break-even price '+fmt.format(result.breakEven):
    'Check the company, quantity and hypothetical selling price.';
};
const split=$('#split-calc');
if(split) split.onsubmit=event=>{
  event.preventDefault();
  const data=Object.fromEntries(new FormData(split));
  const result=splitScenario(Number(data.price),Number(data.held),Number(data.old),Number(data.new));
  split.querySelector('output').textContent=result?
    'Shares after split '+Number(result.shares.toFixed(4))+' · New price '+fmt.format(result.price)+' · Holding value '+fmt.format(result.value):
    'Enter positive values for price, holdings and split ratio.';
};
const target=$('[name=target]');
if(target) target.oninput=()=>{
  const valid=target.validity.valid;
  target.setAttribute('aria-invalid',String(!valid));
  $('#target-help').textContent=valid?'Price target in US dollars.':'Enter $0.01 to $1,000,000 with up to two decimals.';
  target.form.querySelector('button[type=submit],button:not([type])').disabled=!valid;
};
async function request(path,data) {
  const response=await fetch(path,{signal:AbortSignal.timeout(path.startsWith('/api/market/')?25000:12000),...(data?{
    method:'POST', headers:{'Content-Type':'application/json','X-StockStart':'web'},body:JSON.stringify(data)
  }:{})});
  const result=await response.json();
  if (response.status===401 && path!=='/api/login') {
    location.assign('/login?expired=1&next='+encodeURIComponent(location.pathname));
    throw new Error('Your session expired.');
  }
  if (!response.ok) throw new Error(result.error||'Try again later.');
  return result;
}
const marketButton=$('#search-market');
const compactNumber=new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2});
const signed=n=>Number.isFinite(n)?(n>0?'+':'')+n.toFixed(2)+'%':'Unavailable';
const shownDate=stamp=>stamp?new Date(stamp).toLocaleString():'Unavailable';
function displayRows(area,rows,searchOnly=false){
  area.replaceChildren();
  if(!rows.length){const empty=document.createElement('p');empty.textContent='No matching stocks in this result set.';area.append(empty);return;}
  const list=document.createElement('ul');list.className='stocks market-scan-list';
  for(const item of rows){
    const li=document.createElement('li'),a=document.createElement('a');
    a.className='stock market-result';a.href='/market/'+encodeURIComponent(item.ticker.toLowerCase());
    const identity=document.createElement('span'),symbol=document.createElement('b'),name=document.createElement('small');
    symbol.textContent=item.ticker;name.textContent=item.name;
    identity.append(symbol,name);
    const metrics=document.createElement('span');metrics.className='market-metrics';
    if(!searchOnly){
      const metric=(label,value)=>{const small=document.createElement('small');small.textContent=label+' '+(Number.isFinite(value)?compactNumber.format(value):'—');metrics.append(small);};
      metric('Volume',item.volume);metric('Market cap',item.marketCap);metric('P/E',item.pe);if(item.sector||item.country){const meta=document.createElement('small');meta.textContent=[item.sector,item.country].filter(Boolean).join(' · ');metrics.append(meta);}
    }
    const value=document.createElement('span');value.className='right';
    const price=document.createElement('b'),change=document.createElement('span'),time=document.createElement('small');
    price.textContent=Number.isFinite(item.price)?fmt.format(item.price):'View quote';
    change.textContent=Number.isFinite(item.change)?signed(item.change):'';
    change.className=item.change<0?'negative':'positive';
    time.textContent=item.stale?'Last saved quote':item.date?shownDate(item.date):'';
    value.append(price,change,time);a.append(identity,metrics,value);li.append(a);list.append(li);
  }
  area.append(list);
}
let searchResults=[],searchGeneration=0;
async function refreshSearch(generation=searchGeneration){
  if(!searchResults.length)return;
  const quotes=await request('/api/market/quotes?symbols='+encodeURIComponent(searchResults.map(r=>r.id).join(',')));
  if(generation!==searchGeneration)return;
  const prices=new Map(quotes.map(q=>[q.symbol,q]));
  const rows=searchResults.map(item=>{
    const quote=prices.get(item.id);
    return quote&&!quote.unavailable?{...item,...quote,ticker:item.ticker}:item;
  });
  const result=$('#market-results');
  displayRows(result,rows,true);
  const p=document.createElement('p');p.textContent='Market search results · quotes checked '+new Date().toLocaleTimeString();result.prepend(p);
}
if(marketButton){
  const area=$('#market-results');
  marketButton.onclick=async()=>{
    const query=$('#search').value.trim();
    if(!query){area.textContent='Enter a company name or ticker.';$('#search').focus();return;}
    const generation=++searchGeneration;
    searchResults=[];
    marketButton.disabled=true;area.textContent='Searching US stocks…';
    try{
      const data=await request('/api/market/search?q='+encodeURIComponent(query));
      searchResults=data;
      displayRows(area,data,true);
      if(data.length)await refreshSearch(generation);
    }catch(error){if(!searchResults.length)area.textContent=error.message||'Market search could not be completed.';}
    finally{marketButton.disabled=false;}
  };
}
const scanButton=$('#run-scan'),homeScan=$('#home-scan-results');
let scanRows=[],scanBusy=false;
const filterKeys=['minPrice','maxPrice','minChange','minVolume','minMarketCap','maxMarketCap','maxPE','sector','country','sort'];
function renderScan(){
  const target=$('#scan-results');
  if(!target)return;
  const filters=Object.fromEntries(filterKeys.map(key=>[key,$('#scan-'+key).value]));
  displayRows(target,filterScan(scanRows,filters));
}
async function refreshScan(){
  if(scanBusy||(!scanButton&&!homeScan))return;
  scanBusy=true;
  const status=scanButton?$('#scan-status'):$('#home-scan-status');
  const preset=scanButton?$('#scan-preset').value:'gainers';
  if(scanButton)scanButton.disabled=true;
  if(!scanRows.length)status.textContent='Scanning the market…';
  try{
    const response=await request('/api/market/scan?preset='+preset);
    scanRows=response.results;
    if(scanButton){
      for(const field of ['sector','country']){
        const select=$('#scan-'+field),previous=select.value;
        const options=[...new Set(scanRows.map(row=>row[field]).filter(Boolean))].sort();
        select.replaceChildren(new Option('All available '+(field==='sector'?'sectors':'countries'),''));
        options.forEach(value=>select.append(new Option(value,value)));
        if(options.includes(previous))select.value=previous;
      }
      renderScan();
    }
    else displayRows(homeScan,scanRows.slice(0,5),true);
    status.textContent=scanRows.length+' listed stocks · checked '+shownDate(response.checkedAt);
    if(!scanButton)status.textContent='Latest market movers · checked '+new Date(response.checkedAt).toLocaleTimeString();
  }catch(error){status.textContent='Market scan unavailable. '+(scanRows.length?'Showing the previous results.':'Run the scan again to retry.');}
  finally{scanBusy=false;if(scanButton)scanButton.disabled=false;}
}
if(scanButton){
  scanButton.onclick=refreshScan;
  $('#scan-preset').onchange=refreshScan;
  $('#clear-scan').onclick=()=>{for(const key of filterKeys)$('#scan-'+key).value='';renderScan();};
  for(const key of filterKeys)$('#scan-'+key).oninput=renderScan;
}
if(scanButton||homeScan)refreshScan();
const livePanel=$('[data-live-instrument]');
let latestQuote=null;
function changeClass(element,value){element.classList.toggle('negative',value<0);element.classList.toggle('positive',value>=0);}
function quoteForms(){
  if(!latestQuote)return;
  for(const input of document.querySelectorAll('[name=shares]')){
    const form=input.form,dialog=form.closest('dialog');
    const changed=Number(input.dataset.price)!==latestQuote.price;
    if(latestQuote.stale)input.dataset.quoteBlocked='Quote unavailable. Wait for a new market reference.';
    else if(dialog?.open&&changed)input.dataset.quoteBlocked='The price changed. Cancel and reopen to review the new quote.';
    else {
      delete input.dataset.quoteBlocked;
      input.dataset.price=String(latestQuote.price);
      form.elements.expectedPrice.value=String(latestQuote.price);
      form.querySelector('[data-order-price]').textContent=fmt.format(latestQuote.price);
    }
    input.dispatchEvent(new Event('input'));
  }
  for(const button of document.querySelectorAll('[data-open=buy],[data-open=sell]'))button.disabled=Boolean(latestQuote.stale);
}
function drawChart(container,points,change){
  if(!container||!Array.isArray(points)||points.length<2)return;
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),line=document.createElementNS(ns,'polyline');
  svg.setAttribute('viewBox','0 0 540 172');svg.setAttribute('role','img');svg.setAttribute('aria-label','Recent market price observations');svg.classList.add('chart',change<0?'negative':'positive');
  const min=Math.min(...points),spread=Math.max(...points)-min||1;
  line.setAttribute('points',points.map((p,i)=>(6+528*i/(points.length-1))+','+(165-158*(p-min)/spread)).join(' '));
  line.setAttribute('fill','none');line.setAttribute('stroke','currentColor');line.setAttribute('stroke-width','3');
  line.setAttribute('stroke-linejoin','round');svg.append(line);container.replaceChildren(svg);
}
async function refreshInstrument(){
  if(!livePanel)return;
  try{
    latestQuote=await request('/api/instruments/'+encodeURIComponent(livePanel.dataset.liveInstrument));
    livePanel.querySelector('[data-live-price]').textContent=fmt.format(latestQuote.price);
    const move=livePanel.querySelector('[data-live-movement]');move.textContent=signed(latestQuote.change);changeClass(move,latestQuote.change);
    livePanel.querySelector('[data-live-date]').textContent=(latestQuote.stale?'Last saved quote':latestQuote.provider)+' · '+shownDate(latestQuote.date)+' · checked '+new Date().toLocaleTimeString();
    drawChart(livePanel.querySelector('[data-live-chart]'),latestQuote.points,latestQuote.change);
    const exchange=livePanel.querySelector('[data-usd]');if(exchange)exchange.dataset.usd=String(latestQuote.price);
    quoteForms();
  }catch(error){
    if(latestQuote){latestQuote.stale=true;quoteForms();}
    else for(const button of document.querySelectorAll('[data-open=buy],[data-open=sell]'))button.disabled=true;
    livePanel.querySelector('[data-live-date]').textContent='Quote could not be refreshed. Trading requires a current reference.';
  }
}
if(livePanel){
  document.querySelectorAll('#buy,#sell').forEach(dialog=>dialog.addEventListener('close',quoteForms));
  refreshInstrument();
}
const write=(selector,text,root=document)=>{const node=root.querySelector(selector);if(node)node.textContent=text;};
async function refreshAccount(){
  if(document.body.dataset.accountView!=='true')return;
  try{
    const user=await request('/api/me');
    refreshPortfolio();
    const equity=user.holdings.reduce((n,h)=>n+h.equity,0),margin=user.holdings.reduce((n,h)=>n+h.margin,0);
    for(const [field,value] of Object.entries({total:user.cash+equity,cash:user.cash,equity,margin,return:user.cash+equity-1000,fees:user.feesPaid}))write('[data-account-'+field+']',fmt.format(value));
    const totalReturn=$('[data-account-return]');if(totalReturn){const value=user.cash+equity-1000;totalReturn.textContent=fmt.format(value)+' ('+signed(value/1000*100)+')';changeClass(totalReturn,value);}
    for(const row of document.querySelectorAll('[data-market-row]')){
      const q=user.instruments[row.dataset.marketRow];if(!q)continue;
      write('[data-market-price]',fmt.format(q.price),row);write('[data-market-change]',signed(q.change),row);changeClass(row.querySelector('[data-market-change]'),q.change);write('[data-market-date]',q.stale?'Last saved quote':shownDate(q.date),row);
    }
    for(const row of document.querySelectorAll('[data-position]')){
      const h=user.holdings.find(h=>h.symbol===row.dataset.position);if(!h)continue;
      write('[data-position-exposure]','Exposure '+fmt.format(h.notional),row);write('[data-position-margin]','Margin '+fmt.format(h.margin),row);write('[data-position-equity]',fmt.format(h.equity),row);write('[data-position-profit]','P/L '+fmt.format(h.profit)+' ('+signed(h.profitPercent)+')',row);write('[data-position-margin-return]',Math.abs(h.margin-h.entryCost)>.01?'Return on margin '+signed(h.marginReturnPercent):'',row);changeClass(row.querySelector('[data-position-profit]'),h.profit);write('[data-position-stale]',user.instruments[h.symbol]?.stale?'Last saved quote':'',row);
    }
    for(const row of document.querySelectorAll('[data-alert-id]')){
      const alert=user.alerts.find(a=>String(a.id)===row.dataset.alertId);const q=alert&&user.instruments[alert.symbol];if(!q)continue;
      write('[data-alert-status]',(!alert.enabled?'Paused':q.price>alert.target?'Target exceeded':'Below or at target')+' · Reference price '+fmt.format(q.price)+(q.stale?' · Last saved quote':''),row);
    }
  }catch(error){if(!document.hidden)statusBox.textContent='Account quotes could not be refreshed. Previous values remain visible.';}
}
let refreshing=false;
async function refreshVisibleMarket(){
  if(document.hidden||refreshing)return;
  refreshing=true;
  try{await Promise.allSettled([refreshScan(),refreshSearch(),refreshInstrument(),refreshAccount()]);}
  finally{refreshing=false;}
}
if(scanButton||homeScan||livePanel||document.body.dataset.accountView==='true'){
  setInterval(refreshVisibleMarket,marketRefreshMs);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshVisibleMarket();});
}
for (const form of document.querySelectorAll('form[data-api]')) {
  const error=document.createElement('p');
  error.role='alert';
  form.append(error);
  form.onsubmit=async event=>{
    event.preventDefault();
    if (form.getAttribute('aria-busy')==='true') return;
    const fields=Object.fromEntries(new FormData(form,event.submitter));
    if (fields.action==='remove' && !confirm('Remove this price alert?')) return;
    for (const key of ['target','shares','expectedPrice','expectedRevision']) if (key in fields) fields[key]=Number(fields[key]);
    if(form.dataset.api==='/api/profile'){
      for(const category of ['stocks','futures','indices']){
        fields[category]={};
        for(const key of ['leverage','flat','percent','perUnit']){
          fields[category][key]=Number(fields[category+'.'+key]);
          delete fields[category+'.'+key];
        }
      }
    }
    if ('watching' in fields) fields.watching=fields.watching==='true';
    form.setAttribute('aria-busy','true');
    error.textContent='';
    const button=event.submitter, label=button?.textContent;
    if(button) {button.disabled=true;button.textContent='Saving…';}
    try {
      const result=await request(form.dataset.api,fields);
      flash(form.dataset.api==='/api/buy'?
        'Bought '+fields.shares+' × '+fields.symbol.replace(/^MKT:/,'')+' with practice cash. Commission '+fmt.format(result.fee)+'.':form.dataset.api==='/api/sell'?
        'Sold '+fields.shares+' × '+fields.symbol.replace(/^MKT:/,'')+'. Commission '+fmt.format(result.fee)+'.':form.dataset.message);
      location.replace(form.getAttribute('action')||location.pathname);
    } catch (e) {
      error.textContent=e.name==='Error'?e.message:'Connection interrupted. Check your saved activity before retrying.';
      form.removeAttribute('aria-busy');
      if(button) {button.disabled=false;button.textContent=label;}
      form.querySelector('input[type=number]')?.dispatchEvent(new Event('input'));
    }
  };
}
async function market(element) {
  const quote=element.dataset.quote;
  element.textContent=quote?'Loading market reference…':'Loading exchange rate…';
  try {
    const data=await request(quote?'/api/quote/'+quote:'/api/exchange');
    element.textContent=quote?'$'+data.price.toFixed(2)+' · '+new Date(data.date).toLocaleString():
      '$'+Number(element.dataset.usd).toFixed(2)+' ≈ €'+(Number(element.dataset.usd)*data.rate).toFixed(2)+' · Frankfurter · '+data.date;
  } catch(e) {
    element.textContent=e.name==='Error'?e.message:'Reference unavailable. ';
    const retry=document.createElement('button');
    retry.textContent='Retry';
    retry.className='plain';
    retry.onclick=()=>market(element);
    element.append(' ',retry);
  }
}
document.querySelectorAll('[data-usd],[data-quote]').forEach(market);

const strategyQuery=$('#strategy-query'),strategyCategory=$('#strategy-category');
if(strategyQuery&&strategyCategory){
  const cards=[...document.querySelectorAll('[data-strategy-card]')];
  function filterStrategies(){
    const query=strategyQuery.value.trim().toLowerCase(),category=strategyCategory.value;
    for(const card of cards)card.hidden=Boolean(query&&!card.dataset.search.includes(query)||category&&card.dataset.category!==category);
    const total=cards.filter(card=>!card.hidden).length;
    $('#strategy-count').textContent=total+(total===1?' strategy':' strategies');
    $('#strategy-empty').hidden=total!==0;
  }
  strategyQuery.addEventListener('input',filterStrategies);
  strategyCategory.addEventListener('change',filterStrategies);
  const tickerInput=$('#strategy-ticker');
  tickerInput?.addEventListener('input',()=>{
    const ticker=tickerInput.value.trim().toUpperCase();
    const valid=/^[A-Z0-9][A-Z0-9.-]{0,15}$/.test(ticker);
    $('#strategy-ticker-hint').textContent=valid?'Use a supported US ticker.':'Enter a valid ticker such as AAPL, TSLA or AMD.';
    tickerInput.setAttribute('aria-invalid',String(!valid));
    for(const link of document.querySelectorAll('[data-strategy-link]')){
      if(valid){link.href='/market/'+encodeURIComponent(ticker.toLowerCase())+'?strategy='+link.dataset.strategyLink;link.textContent='Try on '+ticker+' chart';link.removeAttribute('aria-disabled');}
      else{link.removeAttribute('href');link.textContent='Choose a valid ticker';link.setAttribute('aria-disabled','true');}
    }
  });
}
