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
  const {cash,price,owned,side,leverage,flat,percent,perUnit,margin,entryCost}=input.dataset;
  const settings={leverage:Number(leverage),flat:Number(flat),percent:Number(percent),perUnit:Number(perUnit)};
  const position={shares:Number(owned),margin:Number(margin),entryCost:Number(entryCost)};
  const buy=side==='buy';
  const form=input.form;
  const less=form.querySelector('[data-step="-1"]'),more=form.querySelector('[data-step="1"]');
  const submit=form.querySelector('[type=submit]');
  const estimate=form.querySelector('output');
  const update=()=>{
    const n=input.valueAsNumber;
    const result=estimateTrade(side,n,Number(price),Number(cash),Number(owned),settings,position);
    const valid=input.validity.valid && result.valid;
    input.setAttribute('aria-invalid',String(!valid));
    estimate.textContent=valid ? (buy?'Share cost ':'Gross proceeds ')+fmt.format(result.gross)+' · Commission '+fmt.format(result.fee)+(buy&&settings.leverage>1?' · Margin '+fmt.format(result.margin):(!buy&&(result.margin!==result.gross||result.profit!==0)?' · Margin released '+fmt.format(result.margin)+' · P/L '+fmt.format(result.profit):''))+' · '+(buy?'Total cost ':'Net proceeds ')+fmt.format(result.net)+' · Cash '+(buy?'left ':'after sale ')+fmt.format(result.cashAfter):
      !result.limit ? (buy?'Insufficient practice cash including commission.':'You have no units to sell.'):'Enter a whole number from 1 to '+result.limit+'.';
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
  target.form.querySelector('button').disabled=!valid;
};
async function request(path,data) {
  const response=await fetch(path,{signal:AbortSignal.timeout(12000),...(data?{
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
if(marketButton){
  const area=$('#market-results');
  marketButton.onclick=async()=>{
    const query=$('#search').value.trim();
    if(!query){area.textContent='Enter a company name or ticker.';$('#search').focus();return;}
    marketButton.disabled=true;
    area.textContent='Searching US stocks…';
    try{
      const data=await request('/api/market/search?q='+encodeURIComponent(query));
      area.textContent='';
      const heading=document.createElement('h3');
      heading.textContent=data.length?'Market search results':'No listed stocks found';
      area.append(heading);
      const results=document.createElement('ul');
      results.className='stocks';
      for(const item of data){
        const li=document.createElement('li');
        const a=document.createElement('a');
        a.className='stock';
        a.href='/market/'+encodeURIComponent(item.ticker.toLowerCase());
        const label=document.createElement('span'),symbol=document.createElement('b'),name=document.createElement('small');
        symbol.textContent=item.ticker;name.textContent=item.name;
        label.append(symbol,name);a.append(label);li.append(a);results.append(li);
      }
      area.append(results);
    }catch(error){area.textContent=error.message||'Market search could not be completed.';}
    finally{marketButton.disabled=false;}
  };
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
