import { ranges,calculateStudies } from './charts.js';
import { findStrategy,evaluateStrategy } from './strategies.js';
export const defaultLab=()=>({ticker:'AMD',range:'5D',interval:'15m',strategies:['vwap-reclaim'],entryMode:'all',exitMode:'any',capital:1000,allocation:100,commission:1,commissionPercent:0});
export function validLab(value){
  if(!value||typeof value!=='object'||typeof value.ticker!=='string'||!(/^[A-Z0-9][A-Z0-9.-]{0,15}$/).test(value.ticker)||
    !Object.hasOwn(ranges,value.range)||!ranges[value.range].intervals.includes(value.interval)||
    !Array.isArray(value.strategies)||value.strategies.length<1||value.strategies.length>5||new Set(value.strategies).size!==value.strategies.length||
    value.strategies.some(id=>!findStrategy(id))||!['all','any'].includes(value.entryMode)||!['all','any'].includes(value.exitMode))return null;
  const limits={capital:[1,10000000],allocation:[1,100],commission:[0,10000],commissionPercent:[0,10]};
  for(const [key,[min,max]] of Object.entries(limits))if(!Number.isFinite(value[key])||value[key]<min||value[key]>max)return null;
  return {ticker:value.ticker,range:value.range,interval:value.interval,strategies:[...value.strategies],entryMode:value.entryMode,exitMode:value.exitMode,
    capital:value.capital,allocation:value.allocation,commission:value.commission,commissionPercent:value.commissionPercent};
}
export function normalizeLab(value){return validLab(value)||defaultLab();}
const money=n=>Math.round((n+Number.EPSILON)*100)/100;
export function combineSignals(results,{entryMode='all',exitMode='any'}={}){
  if(!results.length)return [];
  const maps=results.map(result=>new Map(result.signals.map(s=>[s.time,s])));
  const match=(values,mode)=>mode==='all'?values.every(Boolean):values.some(Boolean);
  return results[0].signals.flatMap(signal=>{
    const candidates=maps.map(map=>map.get(signal.time));
    if(candidates.some(s=>!s))return [];
    return [{time:signal.time,entry:match(candidates.map(s=>s.entry),entryMode),exit:match(candidates.map(s=>s.exit),exitMode)}];
  });
}
export function simulateSignals(bars,signals,settings){
  let cash=money(settings.capital),position=null,fees=0,peak=cash,maxDrawdown=0;
  const orders=[],trades=[],equity=[];
  const byTime=new Map(signals.map(s=>[s.time,s]));
  const fee=gross=>money(settings.commission+gross*settings.commissionPercent/100);
  // Signals use the completed previous candle. Fills use the next candle's open.
  // Leave the newest potentially incomplete candle out of both fills and valuation.
  for(let i=0;i<bars.length-1;i++){
    const bar=bars[i],prior=byTime.get(bars[i-1]?.time),price=bar.open;
    if(prior&&position&&prior.exit){
      const gross=money(position.shares*price),cost=fee(gross),proceeds=money(gross-cost);
      cash=money(cash+proceeds);fees=money(fees+cost);
      const profit=money(proceeds-position.cost);
      const order={side:'sell',time:bar.time,price,shares:position.shares,fee:cost,profit};
      orders.push(order);trades.push({...order,boughtAt:position.time,entryPrice:position.price});position=null;
    }else if(prior&&!position&&prior.entry){
      const budget=Math.min(cash,money(cash*settings.allocation/100));
      let shares=Math.max(0,Math.floor((budget-settings.commission)/(price*(1+settings.commissionPercent/100))));
      while(shares>0&&money(shares*price)+fee(money(shares*price))>budget)shares--;
      if(shares>0){
        const gross=money(shares*price),cost=fee(gross),total=money(gross+cost);
        cash=money(cash-total);fees=money(fees+cost);
        position={time:bar.time,price,shares,cost:total};
        orders.push({side:'buy',time:bar.time,price,shares,fee:cost});
      }
    }
    const value=money(cash+(position?position.shares*bar.close:0));
    peak=Math.max(peak,value);maxDrawdown=Math.max(maxDrawdown,peak?(peak-value)/peak*100:0);
    equity.push({time:bar.time,value});
  }
  const ending=equity.at(-1)?.value??settings.capital,profit=money(ending-settings.capital);
  return {ending,profit,returnPercent:profit/settings.capital*100,fees,maxDrawdown,closed:trades.length,wins:trades.filter(t=>t.profit>0).length,
    winRate:trades.length?trades.filter(t=>t.profit>0).length/trades.length*100:null,open:position?{...position,value:money(position.shares*(bars.at(-2)?.close||position.price))}:null,
    orders,trades,equity,entries:signals.filter(s=>s.entry).length,exits:signals.filter(s=>s.exit).length,observations:signals.length};
}
export function strategyLab(bars,settings,{hasVolume=true}={}){
  const chosen=settings.strategies.map(findStrategy);
  const individual=chosen.map(strategy=>({strategy,result:evaluateStrategy(strategy,bars,{interval:settings.interval,hasVolume})}));
  const combined=combineSignals(individual.map(r=>r.result),settings);
  const comparable=new Set(combined.map(s=>s.time));
  const comparisons=individual.map(({strategy,result})=>{
    const signals=combined.length?result.signals.filter(s=>comparable.has(s.time)):result.signals;
    return {id:strategy.id,name:strategy.name,latest:signals.at(-1)||null,...simulateSignals(bars,signals,settings)};
  });
  const studies=[...new Map(chosen.flatMap(s=>s.studies).map(s=>[JSON.stringify(s),s])).values()];
  const overlays=calculateStudies(bars,{studies},{intraday:['1m','5m','15m','30m','1h'].includes(settings.interval),hasVolume});
  return {combined:simulateSignals(bars,combined,settings),comparisons,overlays,signals:combined,available:combined.length>0,missing:individual.filter(r=>!r.result.observations).map(r=>r.strategy.name)};
}
