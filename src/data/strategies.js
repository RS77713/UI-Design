import { newStudy,defaultChart,calculateStudies,studyDefs } from './charts.js';

const close='Close';
const value=(id,series,offset=0)=>({id,series,offset});
const op=(operator,a,b)=>({operator,a,b});
const above=(a,b)=>op('above',a,b),below=(a,b)=>op('below',a,b);
const crossUp=(a,b)=>op('crosses above',a,b),crossDown=(a,b)=>op('crosses below',a,b);
const both=(a,b)=>op('AND',a,b);
const previous=(id,series)=>value(id,series,1);
const study=(id,params={})=>({...newStudy(id),...params});
const make=(id,name,category,level,description,studies,entry,exit,example,limitations,range='3M',interval='1d')=>({id,name,category,level,description,studies,entry,exit,example,limitations,range,interval});
export const strategies=[
  make('sma-trend','Price and simple moving average','Trend','Beginner','Explore whether closing prices are recovering above a slower trend benchmark.',[study('sma',{period:50})],crossUp(close,value('sma','SMA')),crossDown(close,value('sma','SMA')),'Yesterday the close was $98 and SMA was $100. Today the close is $102 and SMA is $100.50, so the entry rule is met.','A sideways market can produce repeated crossings.','1Y','1d'),
  make('ema-pullback','EMA pullback and trend confirmation','Trend','Beginner','Study a short average reclaim inside a longer upward trend.',[study('ema',{period:20}),study('sma',{period:50})],both(crossUp(close,value('ema','EMA')),above(value('ema','EMA'),value('sma','SMA'))),crossDown(close,value('ema','EMA')),'A close recovering above EMA 20 while EMA 20 exceeds SMA 50 meets the entry rule.','Fast averages can react to a single noisy candle.','1Y','1d'),
  make('wma-cross','Weighted moving average crossover','Trend','Intermediate','Compare the latest price with an average that weights recent observations.',[study('wma')],crossUp(close,value('wma','WMA')),crossDown(close,value('wma','WMA')),'Price closes at $52 after being below WMA 20, now $51.80.','More weighting on recent data can amplify short-lived movements.'),
  make('dema-trend','Double EMA trend crossover','Trend','Intermediate','Test a lag-reduced moving average against closing prices.',[study('dema')],crossUp(close,value('dema','DEMA')),crossDown(close,value('dema','DEMA')),'A $103 close moves from below to above a $102 DEMA.','Reduced lag comes with greater sensitivity to sharp reversals.','1Y','1d'),
  make('tema-trend','Triple EMA trend crossover','Trend','Intermediate','Compare price with a faster-reacting triple-smoothed average.',[study('tema')],crossUp(close,value('tema','TEMA')),crossDown(close,value('tema','TEMA')),'Price closes above TEMA for the first time after a decline.','Multiple smoothing steps need sufficient historical candles.','1Y','1d'),
  make('hma-turn','Hull moving average momentum','Trend','Intermediate','Observe a change in direction of the Hull average.',[study('hma')],crossUp(close,value('hma','HMA')),crossDown(close,value('hma','HMA')),'Price recovers above the HMA line after trading below it.','Fast turning points can produce false signals in ranges.'),
  make('supertrend-flip','Supertrend reversal','Trend','Beginner','Use the ATR-based trend line as a dynamic reference.',[study('supertrend')],crossUp(close,value('supertrend','Supertrend')),crossDown(close,value('supertrend','Supertrend')),'The closing price moves above the plotted Supertrend after it was below.','Sudden gaps and sideways conditions can cause frequent flips.'),
  make('sar-flip','Parabolic SAR reversal','Trend','Intermediate','Observe when the trailing dots move from above to below the closing price.',[study('sar')],crossUp(close,value('sar','SAR')),crossDown(close,value('sar','SAR')),'The close is above the SAR dots after previously being below them.','SAR may switch sides repeatedly when a trend is weak.'),
  make('aroon-cross','Aroon trend transition','Trend','Intermediate','Compare how recently a high and a low occurred.',[study('aroon')],crossUp(value('aroon','Aroon Up'),value('aroon','Aroon Down')),crossDown(value('aroon','Aroon Up'),value('aroon','Aroon Down')),'Aroon Up crosses from 40 to 80 while Aroon Down remains at 60.','The lookback can quickly forget older extremes.'),
  make('adx-direction','ADX and directional movement','Trend','Intermediate','Combine trend strength with the positive and negative directional lines.',[study('adx')],both(crossUp(value('adx','+DI'),value('adx','-DI')),above(value('adx','ADX'),25)),crossDown(value('adx','+DI'),value('adx','-DI')),'+DI crosses above -DI when ADX is 29, above the example threshold 25.','ADX measures strength, so direction must be checked separately.'),
  make('rsi-recovery','RSI oversold recovery','Momentum','Beginner','Observe whether momentum rises back through a low reference level.',[study('rsi')],crossUp(value('rsi','RSI'),30),crossDown(value('rsi','RSI'),70),'RSI moves from 26 to 34. Later an RSI decline through 70 meets the exit rule.','RSI can remain oversold during a persistent decline.'),
  make('macd-signal','MACD signal crossover','Momentum','Beginner','Compare the MACD line with its signal average.',[study('macd')],crossUp(value('macd','MACD'),value('macd','Signal')),crossDown(value('macd','MACD'),value('macd','Signal')),'MACD moves from below its signal line to above it after a rebound.','Crossovers follow prior price changes and may arrive late.','1Y','1d'),
  make('ppo-signal','Percentage Price Oscillator crossover','Momentum','Intermediate','Examine momentum using a percentage-normalised moving-average difference.',[study('ppo')],crossUp(value('ppo','PPO'),value('ppo','Signal')),crossDown(value('ppo','PPO'),value('ppo','Signal')),'PPO rises from -0.5% to -0.1% and crosses its signal line.','A crossover can occur while the longer trend remains negative.','1Y','1d'),
  make('stochastic-turn','Stochastic oversold crossover','Momentum','Intermediate','Compare the short and smoothed stochastic lines at low readings.',[study('stochastic')],both(crossUp(value('stochastic','%K'),value('stochastic','%D')),below(value('stochastic','%D'),30)),crossDown(value('stochastic','%K'),value('stochastic','%D')),'%K moves from 12 to 24 and crosses above %D at 18.','During a strong trend the oscillator can stay near an extreme.'),
  make('williams-recovery','Williams %R recovery','Momentum','Beginner','Explore closing-price recovery within a recent high-low range.',[study('williams')],crossUp(value('williams','%R'),-80),crossDown(value('williams','%R'),-20),'Williams %R moves from -92 to -74, crossing the -80 threshold.','An extreme reading alone gives no evidence that a trend has ended.'),
  make('cci-break','CCI momentum expansion','Momentum','Intermediate','Test a shift above a positive deviation threshold.',[study('cci')],crossUp(value('cci','CCI'),100),crossDown(value('cci','CCI'),100),'CCI rises from 85 to 115, then later falls back through 100.','A large deviation might also signal an overstretched price.'),
  make('roc-zero','Rate of change zero crossing','Momentum','Beginner','Compare today’s close with the price twelve periods earlier.',[study('roc')],crossUp(value('roc','ROC'),0),crossDown(value('roc','ROC'),0),'ROC rises from -1.2% to +0.8%.','A zero crossing may be driven by an older observation leaving the lookback.'),
  make('momentum-zero','Momentum zero crossing','Momentum','Beginner','Measure a price-unit difference from an earlier close.',[study('momentum')],crossUp(value('momentum','Momentum'),0),crossDown(value('momentum','Momentum'),0),'Ten-period momentum rises from -$2 to +$1.','The dollar scale cannot be directly compared across differently priced stocks.'),
  make('cmo-turn','Chande momentum reversal','Momentum','Intermediate','Study a change in balance between summed gains and losses.',[study('cmo')],crossUp(value('cmo','CMO'),-50),crossDown(value('cmo','CMO'),50),'CMO rises from -62 to -43 following a series of falling candles.','Repeated extreme readings can occur during a strong trend.'),
  make('bollinger-break','Bollinger band expansion breakout','Breakout','Intermediate','Look for a close outside the upper standard-deviation band.',[study('bollinger')],crossUp(close,value('bollinger','Upper band')),crossDown(close,value('bollinger','Basis')),'Price moves from inside the bands to a close of $106 above the upper band at $105.','Volatility can expand in either direction and gaps may exceed the simulated exit.'),
  make('bollinger-reentry','Bollinger mean reversion','Mean reversion','Intermediate','Observe a close returning inside the lower band, then reaching the middle average.',[study('bollinger')],crossUp(close,value('bollinger','Lower band')),crossUp(close,value('bollinger','Basis')),'After closing below the lower band at $95, price recovers to $97 inside it.','A persistent downtrend can continue along the lower band.'),
  make('donchian-break','Donchian channel breakout','Breakout','Beginner','Compare the close with the previous channel so the current high cannot change the threshold.',[study('donchian')],crossUp(close,previous('donchian','Upper')),crossDown(close,previous('donchian','Lower')),'The previous channel high was $50 and the current close is $51.','Breakouts may reverse immediately and channels can widen considerably.'),
  make('keltner-break','Keltner channel breakout','Breakout','Intermediate','Compare closing price with an EMA and ATR envelope.',[study('keltner')],crossUp(close,value('keltner','Upper')),crossDown(close,value('keltner','Center')),'Price closes above a $78 upper channel at $79.','ATR bands adapt to changing volatility and can lag sharp gaps.'),
  make('atr-expansion','ATR volatility and price breakout','Volatility','Intermediate','Require a price breakout above the recent channel while average true range rises.',[study('atr'),study('donchian')],both(crossUp(close,previous('donchian','Upper')),above(value('atr','ATR'),previous('atr','ATR'))),crossDown(close,previous('donchian','Midpoint')),'ATR increases from $1.50 to $1.80 when price breaks the preceding channel high.','Increasing volatility does not establish likely direction.'),
  make('stddev-confirm','Standard deviation expansion','Volatility','Intermediate','Combine a moving-average reclaim with increasing price dispersion.',[study('stddev'),study('sma')],both(crossUp(close,value('sma','SMA')),above(value('stddev','StdDev'),previous('stddev','StdDev'))),crossDown(close,value('sma','SMA')),'Price crosses above SMA 20 while standard deviation increases from $1.2 to $1.6.','Volatility can rise on both upward and downward moves.'),
  make('vwap-reclaim','Intraday VWAP reclaim','Volume','Intermediate','Observe price reclaiming the session’s volume-weighted average.',[study('vwap'),study('volume')],crossUp(close,value('vwap','VWAP')),crossDown(close,value('vwap','VWAP')),'The prior close was below VWAP. A later close at $101 exceeds VWAP at $100.50.','VWAP depends on genuine intraday volume and resets each trading date.','5D','15m'),
  make('obv-confirm','Volume confirmation with OBV','Volume','Intermediate','Combine a price trend transition with rising cumulative volume.',[study('obv'),study('sma')],both(crossUp(close,value('sma','SMA')),above(value('obv','OBV'),previous('obv','OBV'))),crossDown(close,value('sma','SMA')),'The close crosses above SMA 20 and OBV increases from the previous candle.','An increase can be driven by one unusual volume spike.'),
  make('mfi-recovery','Money Flow Index recovery','Volume','Intermediate','Combine price and volume to observe recovery from a low money-flow reading.',[study('mfi')],crossUp(value('mfi','MFI'),20),crossDown(value('mfi','MFI'),80),'MFI rises from 15 to 25, crossing its low reference level.','An extreme MFI can persist, and unreliable volume affects the result.'),
  make('cmf-zero','Chaikin Money Flow transition','Volume','Intermediate','Look for a change in sign of volume-weighted closing location.',[study('cmf')],crossUp(value('cmf','CMF'),0),crossDown(value('cmf','CMF'),0),'CMF moves from -0.08 to +0.04.','High-volume gaps and candle closing locations can distort the interpretation.'),
  make('adl-confirm','Accumulation and distribution confirmation','Volume','Intermediate','Combine a price reclaim with a rise in the cumulative distribution line.',[study('adl'),study('ema')],both(crossUp(close,value('ema','EMA')),above(value('adl','A/D'),previous('adl','A/D'))),crossDown(close,value('ema','EMA')),'Price reclaims EMA 20 and the cumulative A/D line rises from its previous value.','A/D reflects where candles close within the range and may diverge from price.')
];
export const categories=[...new Set(strategies.map(s=>s.category))];
export const findStrategy=id=>strategies.find(s=>s.id===id);
export function searchStrategies(query){
  const words=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return strategies.filter(strategy=>{
    const description=[strategy.name,strategy.category,strategy.level,strategy.description,describeSetup(strategy)].join(' ').toLowerCase();
    const tokens=description.split(/[^a-z0-9]+/);
    return words.every(word=>Object.hasOwn(studyDefs,word)&&word.length<=5?tokens.includes(word):description.includes(word));
  });
}
export function strategyChartSettings(strategy,existing=defaultChart()){
  return {...existing,range:strategy.range,interval:strategy.interval,style:'candles',strategyId:strategy.id,studies:strategy.studies.map(s=>({...s}))};
}
function labelPart(part){
  if(typeof part==='number'||typeof part==='string')return String(part);
  if(part.operator)return describeRule(part);
  const studyName=studyDefs[part.id]?.label||part.id;
  return (part.offset?'Previous ':'')+part.series+(part.series.toLowerCase()===part.id?'':' ['+studyName+']');
}
export function describeRule(rule){
  return rule.operator==='AND'?'('+describeRule(rule.a)+') AND ('+describeRule(rule.b)+')':labelPart(rule.a)+' '+rule.operator+' '+labelPart(rule.b);
}
export function describeSetup(strategy){
  return strategy.studies.map(study=>{const def=studyDefs[study.id];return def.label+(def.params.length?' ('+def.params.map(p=>study[p.key]).join(', ')+')':'');}).join(' · ');
}
export function evaluateStrategy(strategy,bars,{interval=strategy.interval,hasVolume=true}={}){
  const settings={studies:strategy.studies};
  const results=calculateStudies(bars,settings,{intraday:['1m','5m','15m','30m','1h'].includes(interval),hasVolume});
  const data=new Map();
  for(const study of results)for(const series of study.series)data.set(study.id+'/'+series.name,new Map(series.data.map(p=>[p.time,p.value])));
  const get=(part,index)=>{
    if(typeof part==='number')return part;
    if(part===close)return bars[index]?.close;
    return data.get(part.id+'/'+part.series)?.get(bars[index-(part.offset||0)]?.time);
  };
  function evaluate(rule,i){
    if(rule.operator==='AND'){const a=evaluate(rule.a,i),b=evaluate(rule.b,i);return a===null||b===null?null:a&&b;}
    const a=get(rule.a,i),b=get(rule.b,i);
    if(!Number.isFinite(a)||!Number.isFinite(b))return null;
    if(rule.operator==='above')return a>b;
    if(rule.operator==='below')return a<b;
    const prevA=get(rule.a,i-1),prevB=get(rule.b,i-1);
    if(!Number.isFinite(prevA)||!Number.isFinite(prevB))return null;
    return rule.operator==='crosses above'?prevA<=prevB&&a>b:prevA>=prevB&&a<b;
  }
  // Exclude the newest candle because the provider may still be updating it.
  const signals=[];
  for(let i=1;i<bars.length-1;i++){
    const entry=evaluate(strategy.entry,i),exit=evaluate(strategy.exit,i);
    if(entry===null||exit===null)continue;
    signals.push({time:bars[i].time,entry,exit});
  }
  return {latest:signals.at(-1)||null,entries:signals.filter(s=>s.entry).length,exits:signals.filter(s=>s.exit).length,observations:signals.length,signals,triggers:signals.filter(s=>s.entry||s.exit)};
}
