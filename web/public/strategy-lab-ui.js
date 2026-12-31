import {createChart,createSeriesMarkers,CandlestickSeries,LineSeries,HistogramSeries,ColorType,LineStyle,CrosshairMode} from '/assets/vendor/lightweight-charts.mjs';
import {ranges,gainColor,lossColor} from '/shared/charts.js';
import {findStrategy,describeSetup,describeRule,searchStrategies} from '/shared/strategies.js';
import {defaultLab,normalizeLab,validLab,strategyLab} from '/shared/strategy-lab.js';

const root=document.querySelector('[data-strategy-lab]');
if(root){
  const $=selector=>root.querySelector(selector);
  const signedIn=root.dataset.signedIn==='true',status=$('#lab-status'),saveStatus=$('#lab-save'),runButton=$('#lab-run');
  const chartContainer=$('#lab-chart'),equityContainer=$('#lab-equity-chart');
  const money=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD'});
  const percent=n=>n===null?'—':(n>0?'+':'')+n.toFixed(2)+'%';
  const date=time=>new Date(time*1000).toLocaleString();
  let settings=defaultLab(),chart=null,equityChart=null,history=null,lastKey='',lastFetched=0,generation=0,controller=null,saveQueue=Promise.resolve(),saveSerial=0,searchTimer=null,ready=false,loadingKey=null;
  const controlNames={ticker:'ticker',range:'range',interval:'interval',entry:'entryMode',exit:'exitMode',capital:'capital',allocation:'allocation',commission:'commission',percent:'commissionPercent'};
  function api(url,body,signal){
    return fetch(url,{...(body?{method:'POST',headers:{'X-StockStart':'web','Content-Type':'application/json'},body:JSON.stringify(body),keepalive:true}:{}),...(signal?{signal}:{})}).then(async res=>{const data=await res.json();if(!res.ok)throw Error(data.error||'Service unavailable.');return data;});
  }
  function save(){
    if(!signedIn){saveStatus.textContent='Sign in to save calculator settings.';return;}
    const snapshot=structuredClone(settings),serial=++saveSerial;saveStatus.textContent='Saving calculator settings…';
    saveQueue=saveQueue.catch(()=>{}).then(async()=>{try{await api('/api/strategy-lab/preferences',snapshot);if(serial===saveSerial)saveStatus.textContent='Calculator settings saved to your account.';}catch(error){if(serial===saveSerial)saveStatus.textContent=error.message;}});
  }
  function setIntervals(range,preferred){
    const select=$('#lab-interval');select.replaceChildren(...ranges[range].intervals.map(i=>new Option(i,i)));
    select.value=ranges[range].intervals.includes(preferred)?preferred:ranges[range].preferred;
  }
  function sync(){
    for(const [id,key] of Object.entries(controlNames))if(id!=='interval')$('#lab-'+id).value=settings[key];
    setIntervals(settings.range,settings.interval);renderSelected();renderSearch();
  }
  function getForm(){
    const next={...settings,strategies:[...settings.strategies]};
    for(const [id,key] of Object.entries(controlNames)){
      const field=$('#lab-'+id);
      next[key]=['capital','allocation','commission','percent'].includes(id)?(field.value.trim()?Number(field.value):NaN):id==='ticker'?field.value.trim().toUpperCase():field.value;
    }
    return validLab(next);
  }
  function text(tag,copy,className){
    const element=document.createElement(tag);element.textContent=copy;if(className)element.className=className;return element;
  }
  function renderSelected(){
    const area=$('#lab-selected');area.replaceChildren();
    for(const id of settings.strategies){
      const strategy=findStrategy(id);if(!strategy)continue;
      const chip=document.createElement('span');chip.className='lab-chip';
      chip.append(text('span',strategy.name));
      const button=text('button','×','plain');button.type='button';button.setAttribute('aria-label','Remove '+strategy.name);button.disabled=settings.strategies.length===1;
      button.onclick=()=>choose(settings.strategies.filter(s=>s!==id));chip.append(button);area.append(chip);
    }
    area.append(text('small',settings.strategies.length+' / 5 selected'));
  }
  const matches=()=>searchStrategies($('#lab-search').value);
  function renderSearch(){
    const area=$('#lab-search-results'),found=matches();area.replaceChildren();
    if(!found.length){area.append(text('p','No matching strategies. Try RSI, VWAP or MACD.'));return;}
    for(const strategy of found){
      const row=document.createElement('div');row.className='lab-search-row';
      const desc=document.createElement('div');desc.append(text('strong',strategy.name),text('small',strategy.category+' · '+strategy.level));
      const preview=text('button','Preview','secondary');preview.type='button';preview.setAttribute('aria-label','Preview '+strategy.name);preview.onclick=()=>choose([strategy.id],strategy);
      const selected=settings.strategies.includes(strategy.id);
      const add=text('button',selected?'Selected':'+ Add','secondary');add.type='button';add.setAttribute('aria-label',(selected?'Selected ':'Add ')+strategy.name);add.disabled=selected||settings.strategies.length>=5;
      add.onclick=()=>choose([...settings.strategies,strategy.id],strategy);row.append(desc,preview,add);area.append(row);
    }
  }
  function choose(ids,preset){
    clearTimeout(searchTimer);
    if(!ids.length||ids.length>5||!ready||new Set(ids).size!==ids.length)return;
    const valid=getForm();if(valid)settings=valid;
    settings={...settings,strategies:ids};
    if(preset&&ids.length===1){settings.range=preset.range;settings.interval=preset.interval;}
    if(ids.includes('vwap-reclaim')&&!['1m','5m','15m','30m','1h'].includes(settings.interval)){
      settings.range='5D';settings.interval='15m';
    }
    sync();run(true);
  }
  function drawTable(target,head,rows){
    const table=document.createElement('table'),thead=document.createElement('thead'),header=document.createElement('tr');
    for(const name of head){const th=text('th',name);th.scope='col';header.append(th);}
    thead.append(header);table.append(thead);
    const tbody=document.createElement('tbody');
    for(const values of rows){const row=document.createElement('tr');for(const value of values)row.append(text('td',String(value)));tbody.append(row);}
    table.append(tbody);target.replaceChildren(table);
  }
  function options(height){
    return {autoSize:true,height,layout:{background:{type:ColorType.Solid,color:'#13161b'},textColor:'#c1ccda',fontFamily:'Segoe UI, sans-serif',attributionLogo:true,panes:{separatorColor:'#343c48',separatorHoverColor:'#51637a',enableResize:true}},grid:{vertLines:{color:'#252c38'},horzLines:{color:'#252c38'}},crosshair:{mode:CrosshairMode.Normal},timeScale:{borderColor:'#343c48',timeVisible:['1m','5m','15m','30m','1h'].includes(settings.interval),secondsVisible:false,rightOffset:3},rightPriceScale:{borderColor:'#343c48',minimumWidth:62},localization:{priceFormatter:n=>Number.isFinite(n)?n.toFixed(2):'—'}};
  }
  function ruleSummary(result){
    const area=$('#lab-rule-summary');area.replaceChildren();
    for(const id of settings.strategies){
      const s=findStrategy(id),record=result.comparisons.find(r=>r.id===id);
      const card=document.createElement('article');card.className='lab-rule-card';
      const heading=text('strong',s.name);card.append(heading,text('small',describeSetup(s)),text('p','Entry · '+describeRule(s.entry)),text('p','Exit · '+describeRule(s.exit)),text('small',record.observations?record.entries+' entry and '+record.exits+' exit triggers':'Insufficient valid historical candles for these rules'));
      area.append(card);
    }
  }
  function readCandle(bar){
    if(bar)$('#lab-readout').textContent=date(bar.time)+' · O '+money(bar.open)+' · H '+money(bar.high)+' · L '+money(bar.low)+' · C '+money(bar.close)+(bar.volume===null?'':' · Vol '+bar.volume.toLocaleString());
  }
  function render(result){
    ruleSummary(result);
    const bars=history.bars,lower=result.overlays.filter(s=>s.available&&s.pane==='lower');
    const oldRange=chart?.timeScale().getVisibleLogicalRange();
    chart?.remove();chartContainer.replaceChildren();
    const mainHeight=root.classList.contains('lab-expanded')?480:(chartContainer.clientWidth<600?300:380);
    chartContainer.style.height=(mainHeight+lower.length*115)+'px';
    chart=createChart(chartContainer,options(mainHeight));
    chartContainer.querySelector('.tv-lightweight-charts > table')?.setAttribute('role','presentation');
    const candles=chart.addSeries(CandlestickSeries,{upColor:gainColor,downColor:lossColor,borderVisible:false,wickUpColor:gainColor,wickDownColor:lossColor});candles.setData(bars);
    const markers=result.signals.filter(s=>s.entry||s.exit).slice(-35).flatMap(s=>[
      ...(s.entry?[{time:s.time,position:'belowBar',color:'#83baff',shape:'arrowUp',text:'Entry'}]:[]),
      ...(s.exit?[{time:s.time,position:'aboveBar',color:'#f4bd69',shape:'arrowDown',text:'Exit'}]:[])
    ]);
    for(const order of result.combined.orders.slice(-35))markers.push({time:order.time,position:order.side==='buy'?'belowBar':'aboveBar',color:order.side==='buy'?'#86e0a9':'#ff9295',shape:'circle',text:order.side==='buy'?'Buy':'Sell'});
    markers.sort((a,b)=>a.time-b.time);if(markers.length)createSeriesMarkers(candles,markers);
    const legend=$('#lab-legend');legend.replaceChildren();
    let pane=0;
    for(const study of result.overlays){
      const label=text('span',study.label+(study.available?'':' · '+study.reason),'chart-study-chip');
      const info=text('button','i','info-button');info.type='button';info.dataset.help='study:'+study.id;info.setAttribute('aria-label','About '+study.label);label.append(info);legend.append(label);
      if(!study.available)continue;
      if(study.pane==='lower')pane++;
      const index=study.pane==='price'?0:pane;
      let first;
      for(const spec of study.series.filter(s=>s.data.length)){
        const series=spec.type==='histogram'?chart.addSeries(HistogramSeries,{color:spec.color,title:spec.name,priceLineVisible:false,priceFormat:{type:study.id==='volume'?'volume':'price'}},index):chart.addSeries(LineSeries,{color:spec.color,title:spec.name,priceLineVisible:false,lineWidth:1,...(spec.type==='dots'?{lineVisible:false,pointMarkersVisible:true,pointMarkersRadius:2}:{})},index);
        series.setData(spec.data);first??=series;
      }
      if(first)for(const level of study.levels)first.createPriceLine({price:level,color:'#697685',lineWidth:1,lineStyle:LineStyle.Dotted,axisLabelVisible:true,title:''});
    }
    chart.panes()[0].setStretchFactor(mainHeight);for(const panel of chart.panes().slice(1))panel.setStretchFactor(115);
    chart.subscribeCrosshairMove(param=>readCandle(bars.find(b=>b.time===param.time)||bars.at(-1)));
    readCandle(bars.at(-1));
    chart.timeScale().fitContent();
    if(oldRange&&oldRange.to-oldRange.from<bars.length/2)chart.timeScale().setVisibleLogicalRange(oldRange);
    $('#lab-chart-title').textContent=settings.ticker+' · '+settings.range+' / '+settings.interval+' · Strategy chart';
    drawTable($('#lab-candles'),['Time','Open','High','Low','Close','Volume'],bars.slice(-15).reverse().map(b=>[date(b.time),money(b.open),money(b.high),money(b.low),money(b.close),b.volume??'Unavailable']));
    const combined=result.combined,metrics=$('#lab-metrics');metrics.replaceChildren();
    const items=[['Ending value',money(combined.ending)],['Net result',money(combined.profit)+' ('+percent(combined.returnPercent)+')'],['Closed trades',String(combined.closed)],['Win rate',percent(combined.winRate)],['Fees',money(combined.fees)],['Maximum drawdown',combined.maxDrawdown.toFixed(2)+'%'],['Open position',combined.open?combined.open.shares+' shares · '+money(combined.open.value):'None'],['Combined entry / exit',combined.entries+' / '+combined.exits]];
    for(const [label,value] of items){const card=document.createElement('div');card.append(text('small',label),text('strong',value));metrics.append(card);}
    $('#lab-result-range').textContent=combined.observations+' comparable completed candles';
    const rows=[['Combined ('+settings.entryMode.toUpperCase()+' / '+settings.exitMode.toUpperCase()+')',combined.observations,combined.entries,combined.closed,money(combined.profit),percent(combined.returnPercent)],...result.comparisons.map(r=>[r.name,r.observations,r.entries,r.closed,money(r.profit),percent(r.returnPercent)])];
    drawTable($('#lab-comparison'),['Strategy','Evaluated','Entries','Closed trades','Net P/L','Return'],rows);
    drawTable($('#lab-orders'),['Time','Order','Units','Price','Fee','Closed P/L'],combined.orders.slice().reverse().map(o=>[date(o.time),o.side==='buy'?'Buy':'Sell',o.shares,money(o.price),money(o.fee),o.profit===undefined?'—':money(o.profit)]));
    if(!combined.orders.length)$('#lab-orders').append(text('p','No simulated orders met the selected rules and available capital.'));
    $('#lab-results').hidden=!result.available;
    equityChart?.remove();equityContainer.replaceChildren();
    if(result.available){
      equityChart=createChart(equityContainer,options(180));equityContainer.querySelector('.tv-lightweight-charts > table')?.setAttribute('role','presentation');const series=equityChart.addSeries(LineSeries,{color:combined.profit<0?lossColor:'#83baff',lineWidth:2});series.setData(combined.equity);equityChart.timeScale().fitContent();
    }
    status.textContent=history.source+' · '+bars.length+' candles · Checked '+new Date(history.checkedAt).toLocaleTimeString()+
      (result.available?' · Historical simulation ready.':result.missing.length?' · Insufficient data for '+result.missing.join(', ')+'. Select a compatible time frame.':' · No shared candle history for these strategies.');
  }
  async function run(store=false,force=false){
    if(!ready)return;
    const next=getForm();if(!next){status.textContent='Enter a supported ticker, select one to five strategies and review numeric inputs.';return;}
    settings=next;if(store)save();
    const key=settings.ticker+'/'+settings.range+'/'+settings.interval;
    const id=++generation;
    if(loadingKey){controller?.abort();loadingKey=null;}
    runButton.disabled=false;
    try{
      if(force||!history||key!==lastKey||Date.now()-lastFetched>60000){
        controller=new AbortController();loadingKey=key;status.textContent='Loading historical market candles…';
        const data=await api('/api/chart/history/'+encodeURIComponent('MKT:'+settings.ticker)+'?range='+settings.range+'&interval='+settings.interval,undefined,controller.signal);
        if(id!==generation)return;
        history=data;lastKey=key;lastFetched=Date.now();
      }
      if(id!==generation)return;
      loadingKey=null;
      const result=strategyLab(history.bars,settings,{hasVolume:history.hasVolume});
      render(result);
    }catch(error){
      if(id!==generation||error.name==='AbortError')return;
      loadingKey=null;status.textContent=error.message+' Try a supported ticker or another time frame.';
      if(lastKey!==key){chart?.remove();chart=null;chartContainer.replaceChildren();$('#lab-results').hidden=true;}
    }
  }
  $('#lab-search').oninput=()=>{
    renderSearch();clearTimeout(searchTimer);
    const q=$('#lab-search').value.trim();const found=matches();
    if(q.length>=3&&found.length===1&&!settings.strategies.includes(found[0].id)&&settings.strategies.length<5)searchTimer=setTimeout(()=>{if(!settings.strategies.includes(found[0].id)&&settings.strategies.length<5)choose([...settings.strategies,found[0].id],found[0]);},350);
  };
  $('#lab-range').onchange=()=>{setIntervals($('#lab-range').value,$('#lab-interval').value);run(true);};
  $('#lab-interval').onchange=()=>run(true);
  for(const id of ['entry','exit','capital','allocation','commission','percent'])$('#lab-'+id).onchange=()=>run(true);
  $('#lab-ticker').onchange=()=>run(true);
  runButton.onclick=()=>run(true,true);
  $('#lab-reset').onclick=()=>{settings=defaultLab();$('#lab-search').value='';sync();run(true);};
  $('#lab-fit').onclick=()=>chart?.timeScale().fitContent();
  $('#lab-expand').onclick=()=>{const preview=root.querySelector('.lab-preview'),expanded=preview.classList.toggle('lab-expanded');root.classList.toggle('lab-expanded',expanded);$('#lab-expand').setAttribute('aria-expanded',String(expanded));$('#lab-expand').textContent=expanded?'Exit expanded chart':'Expand chart';if(history)render(strategyLab(history.bars,settings,{hasVolume:history.hasVolume}));};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&root.classList.contains('lab-expanded')&&!document.querySelector('dialog[open]'))$('#lab-expand').click();});
  for(const button of document.querySelectorAll('[data-lab-preview]'))button.onclick=()=>{
    const preset=findStrategy(button.dataset.labPreview);if(!preset)return;
    const ticker=document.querySelector('#strategy-ticker')?.value.trim().toUpperCase();if(ticker&&/^[A-Z0-9][A-Z0-9.-]{0,15}$/.test(ticker))$('#lab-ticker').value=ticker;
    choose([preset.id],preset);root.scrollIntoView({block:'start'});
  };
  async function initialize(){
    if(signedIn){try{settings=normalizeLab(await api('/api/strategy-lab/preferences'));}catch(error){saveStatus.textContent=error.message;}}
    ready=true;sync();run();
  }
  initialize();
  setInterval(()=>{if(!document.hidden&&ready&&!loadingKey)run(false,true);},60000);
}
