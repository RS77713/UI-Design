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
  const search=$('#search'), sector=$('#sector');
  const filter=()=>{
    let n=0;
    for (const row of document.querySelectorAll('[data-company]')) {
      row.hidden = !row.dataset.company.toLowerCase().includes(search.value.trim().toLowerCase()) ||
        Boolean(sector.value && row.dataset.sector!==sector.value);
      if (!row.hidden) n++;
    }
    $('#count').textContent=n?(n===1?'1 company':n+' companies'):'No matches. Try another name or sector.';
    $('#clear').hidden=!sector.value&&!search.value;
  };
  search.oninput=sector.onchange=filter;
  $('#clear').onclick=()=>{ search.value=sector.value='';filter();search.focus(); };
  filter();
}
const input=$('[name=shares]');
if (input) {
  const cash=Number(input.dataset.cash);
  const price=Number(input.dataset.price);
  const limit=Math.floor(cash/price);
  const fmt=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
  const less=$('[data-step="-1"]'),more=$('[data-step="1"]');
  const submit=input.form.querySelector('[type=submit]');
  const update=()=>{
    const n=input.valueAsNumber, cost=n*price;
    const valid=input.validity.valid && n<=limit;
    const estimate=$('#estimate');
    input.setAttribute('aria-invalid',String(!valid));
    if(valid){
      estimate.textContent='Estimated cost '+fmt.format(cost)+' · Cash left '+fmt.format(cash-cost);
    }else{
      estimate.textContent=!limit?'You do not have enough practice cash for one share.':
        'Enter a whole number from 1 to '+limit+' for your available cash.';
    }
    less.disabled=!limit || n<=1;
    more.disabled=!limit || n>=limit;
    submit.disabled=!valid || input.form.getAttribute('aria-busy')==='true';
  };
  for(const button of [less,more]) button.onclick=()=>{
    const current=Number.isSafeInteger(input.valueAsNumber)?input.valueAsNumber:0;
    input.value=String(Math.min(limit,Math.max(1,current+Number(button.dataset.step))));
    update();
    if(button.disabled)input.focus();
  };
  input.oninput=update;
  update();
}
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
for (const form of document.querySelectorAll('form[data-api]')) {
  const error=document.createElement('p');
  error.role='alert';
  form.append(error);
  form.onsubmit=async event=>{
    event.preventDefault();
    if (form.getAttribute('aria-busy')==='true') return;
    const fields=Object.fromEntries(new FormData(form,event.submitter));
    if (fields.action==='remove' && !confirm('Remove this price alert?')) return;
    for (const key of ['target','shares']) if (key in fields) fields[key]=Number(fields[key]);
    if ('watching' in fields) fields.watching=fields.watching==='true';
    form.setAttribute('aria-busy','true');
    error.textContent='';
    const button=event.submitter, label=button?.textContent;
    if(button) {button.disabled=true;button.textContent='Saving…';}
    try {
      await request(form.dataset.api,fields);
      flash(form.dataset.api==='/api/buy'?
        'Bought '+fields.shares+' × '+fields.symbol+' with practice cash.':form.dataset.message);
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
