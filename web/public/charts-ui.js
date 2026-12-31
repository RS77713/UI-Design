import { findStrategy,strategyChartSettings,evaluateStrategy,describeRule,describeSetup } from '/shared/strategies.js';
import { createChart,createSeriesMarkers,CandlestickSeries,BarSeries,LineSeries,AreaSeries,HistogramSeries,ColorType,PriceScaleMode,LineStyle,CrosshairMode } from '/assets/vendor/lightweight-charts.mjs';
import { ranges,chartStyles,studyDefs,newStudy,defaultChart,normalizeChartSettings,validChartSettings,calculateStudies,heikinAshi,gainColor,lossColor } from '/shared/charts.js';

const root=document.querySelector('[data-chart-workspace]');
if(root){
  const $=selector=>root.querySelector(selector);
  const signedIn=root.dataset.signedIn==='true',symbol=root.dataset.symbol;
  const canvas=$('#chart-canvas'),readout=$('#chart-readout'),legend=$('#chart-study-legend'),status=$('#chart-status'),saveStatus=$('#chart-save-status');
  const money=n=>Number.isFinite(n)?n.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:4}):'—';
  const date=time=>new Date(time*1000).toLocaleString();
  let activeStrategy=null;
  let settings=defaultChart(),levels=[],history=null,chart=null,primary=null,studies=[],chartRange='',pending=0,controller=null,picking=false,saveChain=Promise.resolve(),saveSerial=0;
  async function api(path,body,signal){
    const response=await fetch('/api/chart/'+path,{method:body===undefined?'GET':'POST',
      headers:body===undefined?{}:{'Content-Type':'application/json','X-StockStart':'web'},
      ...(body===undefined?{}:{body:JSON.stringify(body),keepalive:true}),...(signal?{signal}:{})});
    const result=await response.json();
    if(!response.ok)throw Error(result.error||'Chart service unavailable.');
    return result;
  }
  function save(path,data){
    if(!signedIn){saveStatus.textContent='Sign in to save chart customizations.';return;}
    const snapshot=structuredClone(data),serial=++saveSerial;
    saveStatus.textContent='Saving chart settings…';
    saveChain=saveChain.catch(()=>{}).then(async()=>{
      try{await api(path,snapshot);if(serial===saveSerial)saveStatus.textContent='Chart settings saved to your account.';}
      catch(error){if(serial===saveSerial)saveStatus.textContent='Could not save chart settings. '+error.message;}
    });
  }
  function syncControls(){
    $('#chart-type').value=settings.style;$('#chart-scale').value=settings.scale;$('#chart-grid').checked=settings.grid;
    for(const button of root.querySelectorAll('[data-range]'))button.setAttribute('aria-pressed',String(button.dataset.range===settings.range));
    const interval=$('#chart-interval');interval.replaceChildren(...ranges[settings.range].intervals.map(i=>new Option(i,i)));interval.value=settings.interval;
    for(const card of root.querySelectorAll('[data-study]')){
      const s=settings.studies.find(item=>item.id===card.dataset.study);
      card.querySelector('[data-study-enabled]').checked=Boolean(s);
      card.querySelector('.chart-study-params').hidden=!s||!studyDefs[card.dataset.study].params.length;
      for(const field of card.querySelectorAll('[data-study-param]'))field.value=s?.[field.dataset.studyParam]??newStudy(card.dataset.study)[field.dataset.studyParam];
    }
    renderLevels();
  }
  function setSettings(next,{reload=false}={}){
    const validated=validChartSettings(next);
    if(!validated){saveStatus.textContent='Choose valid indicator lengths. Fast length must be smaller than slow length.';syncControls();return;}
    const changedData=validated.range!==settings.range||validated.interval!==settings.interval;
    settings=validated;syncControls();save('preferences',settings);
    if(changedData||reload)loadHistory(true);
    else if(history)render(false);
  }
  function displayLegend(){
    legend.replaceChildren();
    for(const study of studies){
      const chip=document.createElement('span');chip.className='chart-study-chip';
      const text=document.createElement('span');text.textContent=study.label+(study.available?'':' · '+study.reason);
      const remove=document.createElement('button');remove.type='button';remove.className='plain';remove.setAttribute('aria-label','Remove '+study.label);remove.textContent='×';
      remove.onclick=()=>setSettings({...settings,studies:settings.studies.filter(s=>s.id!==study.id)});
      const info=document.createElement('button');info.type='button';info.className='info-button';info.dataset.help='study:'+study.id;info.setAttribute('aria-label','About '+studyDefs[study.id].label);info.textContent='i';chip.append(text,info,remove);legend.append(chip);
    }
    if(!studies.length){const empty=document.createElement('span');empty.className='chart-empty';empty.textContent='Price only · add an indicator from the Indicators menu.';legend.append(empty);}
  }
  function renderLevels(){
    const list=$('#chart-level-list');list.replaceChildren();
    for(const [index,l] of levels.entries()){
      const chip=document.createElement('span');chip.className='chart-study-chip';
      const value=document.createElement('span');value.textContent=(l.label?l.label+' · ':'')+'$'+money(l.price);
      const remove=document.createElement('button');remove.type='button';remove.className='plain';remove.textContent='×';remove.setAttribute('aria-label','Remove price level '+money(l.price));
      remove.onclick=()=>{levels=levels.filter((_,i)=>i!==index);save('levels/'+encodeURIComponent(symbol),{levels});renderLevels();if(history)render(false);};
      chip.append(value,remove);list.append(chip);
    }
  }
  function addLevel(price,label=''){
    if(!Number.isFinite(price)||price<.0001||price>1000000||levels.length>=20){saveStatus.textContent='Enter a price between $0.0001 and $1,000,000; up to 20 levels.';return;}
    levels=[...levels,{price:Math.round(price*10000)/10000,label:label.trim().slice(0,40)}];
    save('levels/'+encodeURIComponent(symbol),{levels});renderLevels();if(history)render(false);
  }
  function readCandle(bar){
    if(!bar)return;
    const movement=bar.open?(bar.close-bar.open)/bar.open*100:0;
    readout.textContent=date(bar.time)+'  O '+money(bar.open)+' · H '+money(bar.high)+' · L '+money(bar.low)+' · C '+money(bar.close)+' · '+(movement>=0?'+':'')+movement.toFixed(2)+'%'+(bar.volume===null?'':' · Vol '+bar.volume.toLocaleString('en-US'));
  }
  function table(){
    const area=$('#chart-candle-table');area.replaceChildren();
    if(!history?.bars.length)return;
    const table=document.createElement('table'),head=document.createElement('thead'),row=document.createElement('tr');
    for(const label of ['Time','Open','High','Low','Close','Volume']){const th=document.createElement('th');th.scope='col';th.textContent=label;row.append(th);}
    head.append(row);table.append(head);
    const body=document.createElement('tbody');
    for(const b of history.bars.slice(-20).reverse()){
      const r=document.createElement('tr');
      for(const value of [date(b.time),money(b.open),money(b.high),money(b.low),money(b.close),b.volume===null?'—':b.volume.toLocaleString('en-US')]){
        const td=document.createElement('td');td.textContent=value;r.append(td);
      }
      body.append(r);
    }
    table.append(body);area.append(table);
  }
  function render(fit){
    if(!history?.bars.length)return;
    const bars=history.bars,intraday=['1m','5m','15m','30m','1h'].includes(settings.interval);
    const previous=chart?.timeScale().getVisibleLogicalRange();
    if(chart){chart.remove();chart=null;}
    canvas.replaceChildren();
    studies=calculateStudies(bars,settings,{intraday,hasVolume:history.hasVolume});
    const lower=studies.filter(s=>s.available&&s.pane==='lower');
    const mainHeight=Math.max(root.clientWidth<600?300:410,root.classList.contains('chart-expanded')?480:0);
    canvas.style.height=(mainHeight+lower.length*118)+'px';
    chart=createChart(canvas,{
      autoSize:true,layout:{background:{type:ColorType.Solid,color:'#13161b'},textColor:'#b9c3cf',fontFamily:'Segoe UI, sans-serif',attributionLogo:true,panes:{separatorColor:'#343c48',separatorHoverColor:'#51637a',enableResize:true}},
      grid:{vertLines:{color:'#252c38',visible:settings.grid},horzLines:{color:'#252c38',visible:settings.grid}},
      crosshair:{mode:CrosshairMode.Normal,vertLine:{color:'#8092a7',labelBackgroundColor:'#40516a'},horzLine:{color:'#8092a7',labelBackgroundColor:'#40516a'}},
      timeScale:{borderColor:'#343c48',timeVisible:intraday,secondsVisible:false,rightOffset:3},
      rightPriceScale:{borderColor:'#343c48',minimumWidth:68},
      localization:{priceFormatter:value=>money(value),timeFormatter:time=>date(time)}
    });
    canvas.querySelector('.tv-lightweight-charts > table')?.setAttribute('role','presentation');
    const mainOptions={priceLineVisible:true,lastValueVisible:true};
    if(settings.style==='candles'||settings.style==='heikin'){
      primary=chart.addSeries(CandlestickSeries,{...mainOptions,upColor:gainColor,downColor:lossColor,borderVisible:false,wickUpColor:gainColor,wickDownColor:lossColor});
      primary.setData(settings.style==='heikin'?heikinAshi(bars):bars);
    }else if(settings.style==='bars'){
      primary=chart.addSeries(BarSeries,{...mainOptions,upColor:gainColor,downColor:lossColor,thinBars:false});primary.setData(bars);
    }else{
      const data=bars.map(b=>({time:b.time,value:b.close}));
      if(settings.style==='area')primary=chart.addSeries(AreaSeries,{...mainOptions,lineColor:'#8dbaff',topColor:'#5286bf66',bottomColor:'#5286bf08',lineWidth:2});
      else primary=chart.addSeries(LineSeries,{...mainOptions,color:'#8dbaff',lineWidth:2});
      primary.setData(data);
    }
    if(activeStrategy){
      const result=evaluateStrategy(activeStrategy,bars,{interval:settings.interval,hasVolume:history.hasVolume});
      const markers=result.triggers.slice(-50).flatMap(trigger=>[
        ...(trigger.entry?[{time:trigger.time,position:'belowBar',color:'#83baff',shape:'arrowUp',text:'Entry'}]:[]),
        ...(trigger.exit?[{time:trigger.time,position:'aboveBar',color:'#f4bd69',shape:'arrowDown',text:'Exit'}]:[])
      ]);
      if(markers.length)createSeriesMarkers(primary,markers);
    }
    chart.priceScale('right',0).applyOptions({mode:settings.scale==='log'?PriceScaleMode.Logarithmic:settings.scale==='percent'?PriceScaleMode.Percentage:PriceScaleMode.Normal});
    for(const l of levels)primary.createPriceLine({price:l.price,color:'#e6c16c',lineWidth:1,lineStyle:LineStyle.Dashed,axisLabelVisible:true,title:l.label||'Level'});
    let pane=0;
    for(const study of studies.filter(s=>s.available)){
      if(study.pane==='lower')pane++;
      const paneIndex=study.pane==='price'?0:pane;
      let first;
      for(const specification of study.series.filter(s=>s.data.length)){
        const options={color:specification.color,title:specification.name,priceLineVisible:false,lastValueVisible:true};
        const series=specification.type==='histogram'?chart.addSeries(HistogramSeries,{...options,priceFormat:study.id==='volume'?{type:'volume'}:{type:'price',precision:2,minMove:.01}},paneIndex):
          chart.addSeries(LineSeries,{...options,lineWidth:1,...(specification.type==='dots'?{lineVisible:false,pointMarkersVisible:true,pointMarkersRadius:2}:{})},paneIndex);
        series.setData(specification.data);first??=series;
      }
      if(first)for(const level of study.levels)first.createPriceLine({price:level,color:'#697685',lineWidth:1,lineStyle:LineStyle.Dotted,axisLabelVisible:true,title:''});
    }
    const panes=chart.panes();
    panes[0].setStretchFactor(mainHeight);
    for(const lowerPane of panes.slice(1))lowerPane.setStretchFactor(118);
    chart.subscribeCrosshairMove(param=>{
      const b=typeof param.time==='number'?bars.find(b=>b.time===param.time):null;
      readCandle(b||bars.at(-1));
    });
    chart.subscribeClick(param=>{
      if(!picking||!param.point||((param.paneIndex??0)!==0))return;
      const price=primary.coordinateToPrice(param.point.y);
      if(Number.isFinite(price)&&price>0){picking=false;$('#chart-pick-level').setAttribute('aria-pressed','false');$('#chart-pick-level').textContent='Pick on chart';addLevel(price,$('#chart-level-label').value);}
    });
    readCandle(bars.at(-1));displayLegend();table();renderStrategy();
    if(!fit&&previous)chart.timeScale().setVisibleLogicalRange(previous);
    else chart.timeScale().fitContent();
  }
  async function loadHistory(fit){
    const generation=++pending;
    controller?.abort();controller=new AbortController();
    const requested=settings.range+'/'+settings.interval;
    if(fit)status.textContent='Loading historical candles…';
    try{
      const data=await api('history/'+encodeURIComponent(symbol)+'?range='+settings.range+'&interval='+settings.interval,undefined,controller.signal);
      if(generation!==pending)return;
      history=data;chartRange=requested;
      render(fit);
      status.textContent=(data.demo?'Offline illustrative candles':data.source+' · '+data.bars.length+' candles')+' · checked '+new Date(data.checkedAt).toLocaleTimeString()+(data.quoteDate?' · market '+new Date(data.quoteDate).toLocaleString():'');
    }catch(error){
      if(generation!==pending||error.name==='AbortError')return;
      if(fit&&chartRange!==requested){chart?.remove();chart=null;canvas.replaceChildren();}
      status.textContent=error.message+(history&&chartRange===requested?' Previous chart remains visible.':'');
    }
  }
  function renderStrategy(){
    const area=$('#chart-strategy-result');
    area.hidden=!activeStrategy;
    if(!activeStrategy)return;
    const result=history&&chartRange===settings.range+'/'+settings.interval?evaluateStrategy(activeStrategy,history.bars,{interval:settings.interval,hasVolume:history.hasVolume}):null;
    const lines=[
      ['Rule setup',describeSetup(activeStrategy)],
      ['Entry',describeRule(activeStrategy.entry)],
      ['Exit',describeRule(activeStrategy.exit)],
      ['Historical result',result?.latest?new Date(result.latest.time*1000).toLocaleString()+' · '+(result.latest.entry?'Entry condition met':result.latest.exit?'Exit condition met':'Neither trigger met')+' · '+result.entries+' entry and '+result.exits+' exit triggers in '+result.observations+' evaluated candles. Blue and amber arrows mark historical entry and exit conditions.':'Waiting for sufficient valid candle history.'],
      ['Example',activeStrategy.example],
      ['Limitations',activeStrategy.limitations]
    ];
    area.replaceChildren(...lines.map(([label,copy])=>{const p=document.createElement('p'),strong=document.createElement('strong');strong.textContent=label+' · ';p.append(strong,document.createTextNode(copy));return p;}));
  }
  function applyStrategy(id){
    const strategy=findStrategy(id);if(!strategy)return;
    activeStrategy=strategy;$('#chart-strategy').value=id;
    setSettings(strategyChartSettings(strategy,settings),{reload:true});renderStrategy();
  }
  $('#chart-apply-strategy').onclick=()=>applyStrategy($('#chart-strategy').value);
  $('#chart-strategy').onchange=()=>{if(!$('#chart-strategy').value){activeStrategy=null;setSettings({...settings,strategyId:null});renderStrategy();}};
  function togglePanel(name,open){
    const panel=$('#chart-'+name),button=$('#chart-'+(name==='indicators'?'indicator':'level')+'-toggle');
    panel.hidden=!open;button.setAttribute('aria-expanded',String(open));
  }
  $('#chart-indicator-toggle').onclick=()=>togglePanel('indicators',$('#chart-indicators').hidden);
  $('#chart-close-indicators').onclick=()=>togglePanel('indicators',false);
  $('#chart-level-toggle').onclick=()=>togglePanel('levels',$('#chart-levels').hidden);
  $('#chart-close-levels').onclick=()=>togglePanel('levels',false);
  for(const button of root.querySelectorAll('[data-range]'))button.onclick=()=>{
    const range=button.dataset.range,interval=ranges[range].intervals.includes(settings.interval)?settings.interval:ranges[range].preferred;
    setSettings({...settings,range,interval});
  };
  $('#chart-type').onchange=e=>setSettings({...settings,style:e.target.value});
  $('#chart-interval').onchange=e=>setSettings({...settings,interval:e.target.value});
  $('#chart-scale').onchange=e=>setSettings({...settings,scale:e.target.value});
  $('#chart-grid').onchange=e=>setSettings({...settings,grid:e.target.checked});
  for(const checkbox of root.querySelectorAll('[data-study-enabled]'))checkbox.onchange=()=>{
    const id=checkbox.dataset.studyEnabled;
    setSettings({...settings,studies:checkbox.checked?[...settings.studies.filter(s=>s.id!==id),newStudy(id)]:settings.studies.filter(s=>s.id!==id)});
  };
  for(const field of root.querySelectorAll('[data-study-param]'))field.onchange=()=>{
    const id=field.closest('[data-study]').dataset.study;
    setSettings({...settings,studies:settings.studies.map(s=>s.id===id?{...s,[field.dataset.studyParam]:Number(field.value)}:s)});
  };
  $('#chart-add-level').onclick=()=>addLevel(Number($('#chart-level-price').value),$('#chart-level-label').value);
  $('#chart-pick-level').onclick=()=>{
    picking=!picking;$('#chart-pick-level').setAttribute('aria-pressed',String(picking));$('#chart-pick-level').textContent=picking?'Select a price':'Pick on chart';
  };
  $('#chart-clear').onclick=()=>{
    activeStrategy=null;$('#chart-strategy').value='';renderStrategy();
    levels=[];save('levels/'+encodeURIComponent(symbol),{levels});
    setSettings({...settings,strategyId:null,studies:[]});
  };
  $('#chart-reset').onclick=()=>{activeStrategy=null;$('#chart-strategy').value='';renderStrategy();levels=[];save('levels/'+encodeURIComponent(symbol),{levels});setSettings(defaultChart(),{reload:true});};
  function zoom(factor){
    const range=chart?.timeScale().getVisibleLogicalRange();if(!range)return;
    const center=(range.from+range.to)/2,size=Math.max(5,(range.to-range.from)*factor);chart.timeScale().setVisibleLogicalRange({from:center-size/2,to:center+size/2});
  }
  $('#chart-zoom-in').onclick=()=>zoom(.75);$('#chart-zoom-out').onclick=()=>zoom(1.33);
  $('#chart-fit').onclick=()=>chart?.timeScale().fitContent();$('#chart-latest').onclick=()=>chart?.timeScale().scrollToRealTime();
  function expand(value){
    root.classList.toggle('chart-expanded',value);$('#chart-expand').setAttribute('aria-expanded',String(value));$('#chart-expand').textContent=value?'Exit expanded chart':'Expand chart';
    if(history)render(false);
  }
  $('#chart-expand').onclick=()=>expand(!root.classList.contains('chart-expanded'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&root.classList.contains('chart-expanded'))expand(false);});
  async function initialize(){
    const controls=[...root.querySelectorAll('button:not([data-help]),select,input')];
    controls.forEach(control=>control.disabled=true);
    if(signedIn){
      try{const [layout,savedLevels]=await Promise.all([api('preferences'),api('levels/'+encodeURIComponent(symbol))]);settings=normalizeChartSettings(layout);activeStrategy=findStrategy(settings.strategyId)||null;$('#chart-strategy').value=activeStrategy?.id||'';levels=savedLevels;saveStatus.textContent='Chart settings loaded from your account.';}
      catch(error){saveStatus.textContent='Could not load saved chart settings. '+error.message;}
    }
    syncControls();controls.forEach(control=>control.disabled=false);
    const requested=new URLSearchParams(location.search).get('strategy');
    if(findStrategy(requested))applyStrategy(requested);else loadHistory(true);
  }
  initialize();
  setInterval(()=>{if(!document.hidden)loadHistory(false);},60000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)loadHistory(false);});
}
