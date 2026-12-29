export const ranges={
  '1D':{label:'1 day',intervals:['1m','5m','15m','30m','1h'],preferred:'5m'},
  '5D':{label:'5 days',intervals:['1m','5m','15m','30m','1h','1d'],preferred:'15m'},
  '1M':{label:'1 month',intervals:['5m','15m','30m','1h','1d'],preferred:'1h'},
  '3M':{label:'3 months',intervals:['1h','1d','1wk'],preferred:'1d'},
  '6M':{label:'6 months',intervals:['1h','1d','1wk'],preferred:'1d'},
  '1Y':{label:'1 year',intervals:['1d','1wk','1mo'],preferred:'1d'},
  '5Y':{label:'5 years',intervals:['1d','1wk','1mo'],preferred:'1wk'},
  'MAX':{label:'Maximum',intervals:['1wk','1mo'],preferred:'1mo'}
};
export const chartStyles=[['candles','Candlesticks'],['heikin','Heikin-Ashi'],['bars','OHLC bars'],['line','Line'],['area','Area']];
const param=(key,label,value,min=2,max=250,step=1)=>({key,label,value,min,max,step});
export const studyDefs={
  volume:{label:'Volume',pane:'lower',params:[]},
  sma:{label:'Simple moving average (SMA)',pane:'price',params:[param('period','Length',20)]},
  ema:{label:'Exponential moving average (EMA)',pane:'price',params:[param('period','Length',20)]},
  wma:{label:'Weighted moving average (WMA)',pane:'price',params:[param('period','Length',20)]},
  bollinger:{label:'Bollinger Bands',pane:'price',params:[param('period','Length',20),param('multiplier','Deviation',2,.5,5,.1)]},
  donchian:{label:'Donchian Channel',pane:'price',params:[param('period','Length',20)]},
  vwap:{label:'VWAP (session)',pane:'price',params:[]},
  rsi:{label:'Relative Strength Index (RSI)',pane:'lower',params:[param('period','Length',14)]},
  macd:{label:'MACD',pane:'lower',params:[param('fast','Fast length',12),param('slow','Slow length',26),param('signal','Signal length',9)]},
  atr:{label:'Average True Range (ATR)',pane:'lower',params:[param('period','Length',14)]},
  stochastic:{label:'Stochastic oscillator',pane:'lower',params:[param('period','Length',14),param('smooth','K smoothing',3,1,50),param('signal','D smoothing',3,1,50)]},
  adx:{label:'Average Directional Index (ADX)',pane:'lower',params:[param('period','Length',14)]},
  obv:{label:'On-Balance Volume (OBV)',pane:'lower',params:[]},
  cci:{label:'Commodity Channel Index (CCI)',pane:'lower',params:[param('period','Length',20)]},
  roc:{label:'Rate of Change (ROC)',pane:'lower',params:[param('period','Length',12)]},
  dema:{label:'Double exponential moving average (DEMA)',pane:'price',params:[param('period','Length',20)]},
  tema:{label:'Triple exponential moving average (TEMA)',pane:'price',params:[param('period','Length',20)]},
  hma:{label:'Hull moving average (HMA)',pane:'price',params:[param('period','Length',20)]},
  keltner:{label:'Keltner Channel',pane:'price',params:[param('period','Length',20),param('multiplier','ATR multiplier',2,.5,5,.1)]},
  supertrend:{label:'Supertrend',pane:'price',params:[param('period','ATR length',10),param('multiplier','ATR multiplier',3,.5,10,.1)]},
  sar:{label:'Parabolic SAR',pane:'price',params:[param('step','Acceleration',.02,.01,.1,.01),param('maximum','Maximum acceleration',.2,.1,.5,.01)]},
  williams:{label:'Williams %R',pane:'lower',params:[param('period','Length',14)]},
  mfi:{label:'Money Flow Index (MFI)',pane:'lower',params:[param('period','Length',14)]},
  cmf:{label:'Chaikin Money Flow (CMF)',pane:'lower',params:[param('period','Length',20)]},
  adl:{label:'Accumulation / Distribution',pane:'lower',params:[]},
  momentum:{label:'Momentum',pane:'lower',params:[param('period','Length',10)]},
  ppo:{label:'Percentage Price Oscillator (PPO)',pane:'lower',params:[param('fast','Fast length',12),param('slow','Slow length',26),param('signal','Signal length',9)]},
  aroon:{label:'Aroon',pane:'lower',params:[param('period','Length',25)]},
  cmo:{label:'Chande Momentum Oscillator (CMO)',pane:'lower',params:[param('period','Length',14)]},
  stddev:{label:'Standard deviation',pane:'lower',params:[param('period','Length',20)]}
};
export const newStudy=id=>({id,...Object.fromEntries(studyDefs[id].params.map(p=>[p.key,p.value]))});
export const defaultChart=()=>({range:'5D',interval:'15m',style:'candles',scale:'normal',grid:true,strategyId:null,studies:[newStudy('volume'),newStudy('ema')]});
export function validChartSettings(value){
  if(!value||typeof value!=='object'||!Object.hasOwn(ranges,value.range)||!ranges[value.range].intervals.includes(value.interval)||
     !chartStyles.some(([id])=>id===value.style)||!['normal','log','percent'].includes(value.scale)||typeof value.grid!=='boolean'||!Array.isArray(value.studies))return null;
  if(value.strategyId!==undefined&&value.strategyId!==null&&(typeof value.strategyId!=='string'||!/^[-a-z0-9]{1,48}$/.test(value.strategyId)))return null;
  if(value.studies.length>Object.keys(studyDefs).length||new Set(value.studies.map(s=>s?.id)).size!==value.studies.length)return null;
  const studies=[];
  for(const study of value.studies){
    if(!study||!Object.hasOwn(studyDefs,study.id))return null;
    const def=studyDefs[study.id],normalized={id:study.id};
    for(const p of def.params){
      const v=study[p.key];
      if(!Number.isFinite(v)||v<p.min||v>p.max||Math.abs((v-p.min)/p.step-Math.round((v-p.min)/p.step))>1e-6)return null;
      normalized[p.key]=v;
    }
    if(['macd','ppo'].includes(study.id)&&normalized.fast>=normalized.slow)return null;
    studies.push(normalized);
  }
  return {range:value.range,interval:value.interval,style:value.style,scale:value.scale,grid:value.grid,strategyId:value.strategyId??null,studies};
}
export function normalizeChartSettings(value){return validChartSettings(value)||defaultChart();}

const finite=v=>typeof v==='number'&&Number.isFinite(v);
const average=values=>values.reduce((sum,v)=>sum+v,0)/values.length;
const windowed=(values,n,fn)=>values.map((_,i)=>i<n-1?null:((w)=>w.every(finite)?fn(w):null)(values.slice(i-n+1,i+1)));
const sma=(values,n)=>windowed(values,n,average);
const wma=(values,n)=>windowed(values,n,w=>w.reduce((sum,v,i)=>sum+v*(i+1),0)/(n*(n+1)/2));
const deviation=(values,n)=>windowed(values,n,w=>{const mean=average(w);return Math.sqrt(average(w.map(v=>(v-mean)**2)));});
function smooth(values,n,alpha){
  let seed=[],previous=null;
  return values.map(value=>{
    if(!finite(value)){seed=[];previous=null;return null;}
    if(previous===null){
      seed.push(value);
      if(seed.length<n)return null;
      previous=average(seed);return previous;
    }
    previous=previous+(value-previous)*alpha;
    return previous;
  });
}
const ema=(values,n)=>smooth(values,n,2/(n+1));
const wilder=(values,n)=>smooth(values,n,1/n);
const subtract=(a,b)=>a.map((v,i)=>finite(v)&&finite(b[i])?v-b[i]:null);
const ratio=(a,b,factor=1)=>a.map((v,i)=>finite(v)&&finite(b[i])&&b[i]!==0?v/b[i]*factor:null);
const typical=b=>(b.high+b.low+b.close)/3;
const palette=['#75b9ff','#f4bd69','#a993ff','#6be0c1','#e9a6d8','#a7d27b'];
export const gainColor='#50d99b',lossColor='#e77981';
function points(bars,values,color=false){
  return values.flatMap((v,i)=>finite(v)?[{time:bars[i].time,value:v,...(color?{color:v>=0?gainColor:lossColor}:{})}]:[]);
}
function trueRange(bars){
  return bars.map((b,i)=>i?Math.max(b.high-b.low,Math.abs(b.high-bars[i-1].close),Math.abs(b.low-bars[i-1].close)):b.high-b.low);
}
export function heikinAshi(bars){
  let previous;
  return bars.map(b=>{
    const close=(b.open+b.high+b.low+b.close)/4;
    const open=previous?(previous.open+previous.close)/2:(b.open+b.close)/2;
    const transformed={...b,open,close,high:Math.max(b.high,open,close),low:Math.min(b.low,open,close)};
    previous=transformed;return transformed;
  });
}
export function calculateStudies(bars,settings,{intraday=true,hasVolume=true}={}){
  const close=bars.map(b=>b.close),high=bars.map(b=>b.high),low=bars.map(b=>b.low);
  const tr=trueRange(bars),volume=bars.map(b=>b.volume);
  return settings.studies.map((s,index)=>{
    const def=studyDefs[s.id],series=[],levels=[],base=palette[index%palette.length];
    const label=def.label+(def.params.length?' ('+def.params.map(p=>s[p.key]).join(', ')+')':'');
    const line=(name,values,color=base)=>series.push({name,color,type:'line',data:points(bars,values)});
    const histogram=(name,values,colors)=>series.push({name,color:base,type:'histogram',data:values.flatMap((v,i)=>finite(v)?[{time:bars[i].time,value:v,color:colors?.[i]||(v>=0?gainColor:lossColor)}]:[])});
    const range=n=>({highest:windowed(high,n,w=>Math.max(...w)),lowest:windowed(low,n,w=>Math.min(...w))});
    const band=(name,values,color)=>line(name,values,color);
    if(s.id==='volume'&&hasVolume)histogram('Volume',volume,bars.map(b=>b.close>=b.open?'#329c7890':'#a74e5b90'));
    if(s.id==='sma')line('SMA',sma(close,s.period));
    if(s.id==='ema')line('EMA',ema(close,s.period));
    if(s.id==='wma')line('WMA',wma(close,s.period));
    if(s.id==='bollinger'){
      const middle=sma(close,s.period);
      const width=deviation(close,s.period).map(v=>finite(v)?v*s.multiplier:null);
      band('Upper band',middle.map((v,i)=>finite(v)&&finite(width[i])?v+width[i]:null),base);
      line('Basis',middle,'#9aa8bb');
      band('Lower band',middle.map((v,i)=>finite(v)&&finite(width[i])?v-width[i]:null),base);
    }
    if(s.id==='donchian'){
      const r=range(s.period);line('Upper',r.highest,base);line('Lower',r.lowest,base);
      line('Midpoint',r.highest.map((v,i)=>finite(v)?(v+r.lowest[i])/2:null),'#9aa8bb');
    }
    if(s.id==='vwap'&&intraday&&hasVolume){
      let sum=0,total=0,key='';
      line('VWAP',bars.map(b=>{const day=new Date(b.time*1000).toISOString().slice(0,10);if(day!==key){key=day;sum=0;total=0;}if(!finite(b.volume))return null;sum+=typical(b)*b.volume;total+=b.volume;return total?sum/total:null;}));
    }
    if(s.id==='rsi'){
      const differences=close.map((v,i)=>i?v-close[i-1]:null);
      const gains=wilder(differences.map(v=>finite(v)?Math.max(v,0):null),s.period);
      const losses=wilder(differences.map(v=>finite(v)?Math.max(-v,0):null),s.period);
      line('RSI',gains.map((v,i)=>!finite(v)||!finite(losses[i])?null:losses[i]===0?(v===0?50:100):100-100/(1+v/losses[i])));
      levels.push(30,70);
    }
    if(s.id==='macd'){
      const macd=subtract(ema(close,s.fast),ema(close,s.slow)),signal=ema(macd,s.signal);
      histogram('Histogram',subtract(macd,signal));line('MACD',macd,'#75b9ff');line('Signal',signal,'#f4bd69');levels.push(0);
    }
    if(s.id==='atr')line('ATR',wilder(tr,s.period));
    if(s.id==='stochastic'){
      const r=range(s.period);
      const k=close.map((v,i)=>!finite(r.highest[i])?null:r.highest[i]===r.lowest[i]?50:100*(v-r.lowest[i])/(r.highest[i]-r.lowest[i]));
      const slow=sma(k,s.smooth);line('%K',slow,'#75b9ff');line('%D',sma(slow,s.signal),'#f4bd69');levels.push(20,80);
    }
    if(s.id==='adx'){
      const up=high.map((v,i)=>i?v-high[i-1]:null),down=low.map((v,i)=>i?low[i-1]-v:null);
      const positive=up.map((v,i)=>i?v>down[i]&&v>0?v:0:null);
      const negative=down.map((v,i)=>i?v>up[i]&&v>0?v:0:null);
      const atr=wilder(tr.map((v,i)=>i?v:null),s.period);
      const plus=ratio(wilder(positive,s.period),atr,100),minus=ratio(wilder(negative,s.period),atr,100);
      const dx=plus.map((v,i)=>finite(v)&&finite(minus[i])?(v+minus[i]?100*Math.abs(v-minus[i])/(v+minus[i]):0):null);
      line('ADX',wilder(dx,s.period),base);line('+DI',plus,gainColor);line('-DI',minus,lossColor);levels.push(25);
    }
    if(s.id==='obv'&&hasVolume){
      let balance=0;line('OBV',bars.map((b,i)=>{if(!finite(b.volume))return null;if(i)balance+=Math.sign(b.close-bars[i-1].close)*b.volume;return balance;}));
    }
    if(s.id==='cci'){
      const v=bars.map(typical);
      line('CCI',windowed(v,s.period,w=>{const a=average(w),deviation=average(w.map(x=>Math.abs(x-a)));return deviation?(w.at(-1)-a)/(.015*deviation):0;}));levels.push(-100,100);
    }
    if(s.id==='roc'){line('ROC',close.map((v,i)=>i<s.period?null:100*(v-close[i-s.period])/close[i-s.period]));levels.push(0);}
    if(s.id==='dema'||s.id==='tema'){
      const e1=ema(close,s.period),e2=ema(e1,s.period),e3=s.id==='tema'?ema(e2,s.period):null;
      line(s.id.toUpperCase(),e1.map((v,i)=>!finite(v)||!finite(e2[i])||(e3&&!finite(e3[i]))?null:e3?3*v-3*e2[i]+e3[i]:2*v-e2[i]));
    }
    if(s.id==='hma'){
      const half=wma(close,Math.max(1,Math.floor(s.period/2))),full=wma(close,s.period);
      line('HMA',wma(half.map((v,i)=>finite(v)&&finite(full[i])?2*v-full[i]:null),Math.max(1,Math.round(Math.sqrt(s.period)))));
    }
    if(s.id==='keltner'){
      const middle=ema(close,s.period),width=wilder(tr,s.period);
      line('Upper',middle.map((v,i)=>finite(v)&&finite(width[i])?v+s.multiplier*width[i]:null),base);
      line('Center',middle,'#9aa8bb');line('Lower',middle.map((v,i)=>finite(v)&&finite(width[i])?v-s.multiplier*width[i]:null),base);
    }
    if(s.id==='supertrend'){
      const atr=wilder(tr,s.period);
      let upper=null,lower=null,direction=-1;
      const result=bars.map((b,i)=>{
        if(!finite(atr[i]))return null;
        const middle=(b.high+b.low)/2,u=middle+s.multiplier*atr[i],l=middle-s.multiplier*atr[i];
        if(upper===null){upper=u;lower=l;}
        else {
          const prev=bars[i-1].close;
          upper=u<upper||prev>upper?u:upper;lower=l>lower||prev<lower?l:lower;
        }
        direction=direction===-1?(b.close>upper?1:-1):(b.close<lower?-1:1);
        return direction===1?lower:upper;
      });
      line('Supertrend',result);
    }
    if(s.id==='sar'&&bars.length>1){
      let up=bars[1].close>=bars[0].close,af=s.step,sar=up?bars[0].low:bars[0].high,extreme=up?bars[0].high:bars[0].low;
      const result=bars.map((b,i)=>{
        if(!i)return null;
        sar+=af*(extreme-sar);
        if(up){
          sar=Math.min(sar,bars[i-1].low,bars[Math.max(0,i-2)].low);
          if(b.low<sar){up=false;sar=extreme;extreme=b.low;af=s.step;}
          else if(b.high>extreme){extreme=b.high;af=Math.min(s.maximum,af+s.step);}
        }else{
          sar=Math.max(sar,bars[i-1].high,bars[Math.max(0,i-2)].high);
          if(b.high>sar){up=true;sar=extreme;extreme=b.high;af=s.step;}
          else if(b.low<extreme){extreme=b.low;af=Math.min(s.maximum,af+s.step);}
        }
        return sar;
      });
      series.push({name:'SAR',color:base,type:'dots',data:points(bars,result)});
    }
    if(s.id==='williams'){
      const r=range(s.period);line('%R',close.map((v,i)=>!finite(r.highest[i])?null:r.highest[i]===r.lowest[i]?-50:-100*(r.highest[i]-v)/(r.highest[i]-r.lowest[i])));levels.push(-80,-20);
    }
    if(s.id==='mfi'&&hasVolume){
      const t=bars.map(typical);
      const positive=t.map((v,i)=>!i||!finite(volume[i])?null:v>t[i-1]?v*volume[i]:0);
      const negative=t.map((v,i)=>!i||!finite(volume[i])?null:v<t[i-1]?v*volume[i]:0);
      const p=windowed(positive,s.period,w=>w.reduce((a,b)=>a+b,0)),n=windowed(negative,s.period,w=>w.reduce((a,b)=>a+b,0));
      line('MFI',p.map((v,i)=>!finite(v)||!finite(n[i])?null:n[i]===0?(v===0?50:100):100-100/(1+v/n[i])));levels.push(20,80);
    }
    if((s.id==='cmf'||s.id==='adl')&&hasVolume){
      const flow=bars.map(b=>!finite(b.volume)?null:(b.high===b.low?0:(2*b.close-b.high-b.low)/(b.high-b.low))*b.volume);
      if(s.id==='cmf'){line('CMF',ratio(windowed(flow,s.period,w=>w.reduce((a,b)=>a+b,0)),windowed(volume,s.period,w=>w.reduce((a,b)=>a+b,0))));levels.push(0);}
      else{let total=0;line('A/D',flow.map(v=>finite(v)?(total+=v):null));}
    }
    if(s.id==='momentum'){line('Momentum',close.map((v,i)=>i<s.period?null:v-close[i-s.period]));levels.push(0);}
    if(s.id==='ppo'){
      const fast=ema(close,s.fast),slow=ema(close,s.slow),ppo=ratio(subtract(fast,slow),slow,100),signal=ema(ppo,s.signal);
      histogram('Histogram',subtract(ppo,signal));line('PPO',ppo,'#75b9ff');line('Signal',signal,'#f4bd69');levels.push(0);
    }
    if(s.id==='aroon'){
      line('Aroon Up',windowed(high,s.period+1,w=>100*w.lastIndexOf(Math.max(...w))/s.period),gainColor);
      line('Aroon Down',windowed(low,s.period+1,w=>100*w.lastIndexOf(Math.min(...w))/s.period),lossColor);levels.push(50);
    }
    if(s.id==='cmo'){
      const differences=close.map((v,i)=>i?v-close[i-1]:null);
      line('CMO',windowed(differences,s.period,w=>{const gains=w.reduce((a,v)=>a+Math.max(v,0),0),losses=w.reduce((a,v)=>a+Math.max(-v,0),0);return gains+losses?100*(gains-losses)/(gains+losses):0;}));levels.push(-50,50);
    }
    if(s.id==='stddev')line('StdDev',deviation(close,s.period));
    const available=series.some(x=>x.data.length);
    return {id:s.id,label,pane:def.pane,series,levels,available,reason:available?'':((s.id==='vwap'&&!intraday)?'Choose an intraday interval for session VWAP.':(['volume','obv','vwap','mfi','cmf','adl'].includes(s.id)&&!hasVolume)?'Volume is unavailable for this feed.':'More historical candles are needed for this length.')};
  });
}
