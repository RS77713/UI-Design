import { findStock } from '../src/data/marketData.js';
import { one } from './db.js';
import { problem } from './auth.js';

const tickerPattern=/^[A-Z0-9][A-Z0-9.-]{0,15}$/;
const acceptedTypes=new Set(['common stock','preferred stock','etp','etf','adr','depositary receipt','reit']);
const marketId=ticker=>'MKT:'+ticker;
const safeName=value=>String(value||'').trim().slice(0,120);

export function createMarket(db,provider,key) {
  async function search(query) {
    if(typeof query!=='string' || query.trim().length<1 || query.trim().length>80) throw problem(400,'Enter a company name or ticker.');
    if(!key||!provider.search) throw problem(503,'Market search is not configured. You can still trade the practice instruments.');
    try {
      const results=await provider.search(query.trim(),key);
      if(!Array.isArray(results))throw Error('Invalid search');
      return results.filter(r=>tickerPattern.test(r.symbol)&&acceptedTypes.has(String(r.type).toLowerCase()))
        .map(r=>({id:marketId(r.symbol),ticker:r.symbol,name:safeName(r.description||r.symbol)}))
        .filter((r,i,rows)=>rows.findIndex(x=>x.id===r.id)===i).slice(0,20);
    } catch {throw problem(503,'Market search is temporarily unavailable. Try again later.');}
  }

  function record(row,stale=false) {
    return {symbol:row.symbol,ticker:row.symbol.slice(4),name:row.name,sector:'US stock',category:'stocks',
      price:Number(row.price)/100,change:Number(row.change),source:'market',date:new Date(row.quoted_at).toISOString(),
      fetchedAt:new Date(row.fetched_at).toISOString(),stale,
      description:'Simulated trading with a dated USD market reference from Finnhub.'};
  }

  async function instrument(id,{refresh=true,allowStale=false}={}) {
    if(typeof id!=='string') return null;
    const builtin=findStock(id);
    if(builtin) return {...builtin,source:'demo'};
    if(!id.startsWith('MKT:')||!tickerPattern.test(id.slice(4))) return null;
    const ticker=id.slice(4);
    const saved=await one(db,'SELECT * FROM market_instruments WHERE symbol=$1',[id]);
    if(saved && (!refresh||Date.now()-new Date(saved.fetched_at).getTime()<60000)) return record(saved,!refresh);
    try {
      if(!key)throw Error('Missing market provider');
      let name=saved?.name;
      if(!name) {
        const match=(await search(ticker)).find(r=>r.id===id);
        if(!match) return null;
        name=match.name;
      }
      const quote=await provider.quote(ticker,key);
      const price=Math.round(quote.price*100);
      if(!Number.isSafeInteger(price)||price<1||price>100000000||!Number.isFinite(Date.parse(quote.date)))throw Error('Missing quote');
      const row=await one(db,`INSERT INTO market_instruments(symbol,name,price,change,quoted_at) VALUES($1,$2,$3,$4,$5)
        ON CONFLICT(symbol) DO UPDATE SET price=excluded.price,change=excluded.change,quoted_at=excluded.quoted_at,fetched_at=now()
        RETURNING *`,[id,name,price,Number.isFinite(quote.change)?quote.change:0,new Date(quote.date)]);
      return record(row);
    } catch {
      if(saved&&allowStale) return record(saved,true);
      throw problem(503,'No current USD market reference is available for this ticker. Retry before trading.');
    }
  }

  return {search,instrument};
}
