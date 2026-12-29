import { problem } from './auth.js';

const host='https://query1.finance.yahoo.com';
const screens={active:'most_actives',gainers:'day_gainers',losers:'day_losers',small:'aggressive_small_caps',penny:'penny_stocks'};
const ticker=/^[A-Z0-9][A-Z0-9.-]{0,15}$/;
const exchanges=new Set(['NMS','NYQ','NGM','NCM','ASE','PCX','BTS','PNK','OQX','OQB','OPR','CXI','NYS','NASDAQ','AMEX']);
const types=new Set(['EQUITY','ETF']);
const headers={'User-Agent':'Mozilla/5.0','Accept':'application/json'};
const cache=new Map();
const companyMetadata=new Map();
let enrichmentMinute=0,enrichmentCount=0;
async function request(path,ttl=60000) {
  const prior=cache.get(path);
  if(prior?.until>Date.now())return prior.value;
  const value=(async()=>{
    const r=await fetch(host+path,{headers,signal:AbortSignal.timeout(10000),redirect:'error'});
    if(!r.ok)throw Error('Market data unavailable');
    return await r.json();
  })();
  if(cache.size>=512&&!cache.has(path))cache.delete(cache.keys().next().value);
  cache.set(path,{value,until:Date.now()+ttl});
  try{return await value;}catch(error){cache.delete(path);throw error;}
}
const finite=v=>typeof v==='number'&&Number.isFinite(v)?v:null;
const clean=v=>String(v||'').trim().slice(0,120);
const date=v=>Number.isFinite(v)&&v>0?new Date(v*1000).toISOString():null;
const supported=r=>ticker.test(r?.symbol||'')&&types.has(r.quoteType)&&exchanges.has(r.exchange);
const identity=r=>({id:'MKT:'+r.symbol,ticker:r.symbol,name:clean(r.longName||r.longname||r.shortName||r.shortname||r.symbol)});
export async function scanMarket(preset='active',limit=50,key='') {
  if(!Object.hasOwn(screens,preset))throw problem(400,'Choose an available market scan.');
  const q=new URLSearchParams({formatted:'false',lang:'en-US',region:'US',scrIds:screens[preset],count:String(limit),start:'0'});
  const data=await request('/v1/finance/screener/predefined/saved?'+q);
  const rows=data?.finance?.result?.[0]?.quotes;
  if(!Array.isArray(rows))throw Error('Market scan unavailable');
  const results=rows.filter(r=>supported(r)&&r.currency==='USD'&&finite(r.regularMarketPrice)>0&&date(r.regularMarketTime))
    .map(r=>({...identity(r),price:finite(r.regularMarketPrice),change:finite(r.regularMarketChangePercent),
      volume:finite(r.regularMarketVolume),marketCap:finite(r.marketCap),pe:finite(r.trailingPE??r.forwardPE),
      sector:clean(r.sector),country:clean(r.country),date:date(r.regularMarketTime),source:'Yahoo Finance'}));
  const minute=Math.floor(Date.now()/60000);
  if(minute!==enrichmentMinute){enrichmentMinute=minute;enrichmentCount=0;}
  const missing=results.filter(item=>!companyMetadata.has(item.ticker)&&(!item.sector||!item.country)).slice(0,Math.max(0,10-enrichmentCount));
  enrichmentCount+=missing.length;
  await Promise.allSettled(missing.map(async item=>{
    let metadata={};
    try{
      const names=await yahooSearch(item.ticker);
      const match=names.find(row=>row.symbol===item.ticker);
      if(match) metadata={sector:match.sector,country:match.country};
    }catch{}
    if(key&&!metadata.country){
      try{
        const r=await fetch('https://finnhub.io/api/v1/stock/profile2?symbol='+encodeURIComponent(item.ticker),{headers:{'X-Finnhub-Token':key},signal:AbortSignal.timeout(3500)});
        if(r.ok){const profile=await r.json();metadata.country=clean(profile.country);metadata.sector=metadata.sector||clean(profile.finnhubIndustry);}
      }catch{}
    }
    if(companyMetadata.size>=1000)companyMetadata.delete(companyMetadata.keys().next().value);
    companyMetadata.set(item.ticker,metadata);
  }));
  return results.map(item=>({...item,sector:item.sector||companyMetadata.get(item.ticker)?.sector||'',country:item.country||companyMetadata.get(item.ticker)?.country||''}));
}
export async function yahooSearch(query) {
  const q=new URLSearchParams({q:query,quotesCount:'20',newsCount:'0'});
  const data=await request('/v1/finance/search?'+q,300000);
  if(!Array.isArray(data?.quotes))throw Error('Stock search unavailable');
  return data.quotes.filter(supported).map(r=>({...identity(r),symbol:r.symbol,description:identity(r).name,type:r.quoteType==='ETF'?'ETF':'Common Stock',sector:clean(r.sectorDisp||r.sector),country:clean(r.country)}));
}
export async function yahooQuote(symbol) {
  if(!ticker.test(symbol))throw Error('Invalid symbol');
  const data=await request('/v8/finance/chart/'+encodeURIComponent(symbol)+'?interval=1m&range=1d');
  const result=data?.chart?.result?.[0],m=result?.meta;
  if(!m||m.currency!=='USD'||!exchanges.has(m.exchangeName)||!(finite(m.regularMarketPrice)>0)||!date(m.regularMarketTime))throw Error('No supported USD quote');
  const previous=finite(m.chartPreviousClose??m.previousClose);
  const points=(result?.indicators?.quote?.[0]?.close||[]).filter(v=>finite(v)>0).slice(-60);
  return {price:m.regularMarketPrice,change:previous>0?(m.regularMarketPrice-previous)/previous*100:null,
    date:date(m.regularMarketTime),source:'Yahoo Finance',points};
}

export async function yahooHistory(symbol,range,interval) {
  if(!ticker.test(symbol))throw Error('Invalid symbol');
  const q=new URLSearchParams({range:range.toLowerCase(),interval,includePrePost:'false',events:'history'});
  const data=await request('/v8/finance/chart/'+encodeURIComponent(symbol)+'?'+q);
  const result=data?.chart?.result?.[0],m=result?.meta;
  const times=result?.timestamp,series=result?.indicators?.quote?.[0];
  if(!m||m.currency!=='USD'||!exchanges.has(m.exchangeName)||!Array.isArray(times)||!series)throw Error('Unsupported market history');
  const bars=times.flatMap((time,i)=>{
    const open=series.open?.[i],high=series.high?.[i],low=series.low?.[i],close=series.close?.[i],volume=series.volume?.[i];
    if(!Number.isSafeInteger(time)||time<=0||![open,high,low,close].every(v=>finite(v)>0)||high<Math.max(open,close)||low>Math.min(open,close))return [];
    return [{time,open,high,low,close,volume:finite(volume)>=0&&finite(volume)!==null?volume:null}];
  });
  const cleanBars=[...new Map(bars.map(b=>[b.time,b])).values()].sort((a,b)=>a.time-b.time).slice(-2000);
  if(!cleanBars.length)throw Error('No valid market candles');
  return {bars:cleanBars,source:'Yahoo Finance',demo:false,hasVolume:cleanBars.some(b=>b.volume!==null),checkedAt:new Date().toISOString(),quoteDate:date(m.regularMarketTime)};
}
