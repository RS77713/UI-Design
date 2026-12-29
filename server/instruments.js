import { findStock } from '../src/data/marketData.js';
import { one } from './db.js';
import { problem } from './auth.js';

const tickerPattern=/^[A-Z0-9][A-Z0-9.-]{0,15}$/;
const acceptedTypes=new Set(['common stock','preferred stock','etp','etf','adr','depositary receipt','reit']);
const marketId=ticker=>'MKT:'+ticker;
const safeName=value=>String(value||'').trim().slice(0,120);

export function createMarket(db,provider,key) {
  const identities=new Map();
  function note(item) {
    if(identities.size>=1000&&!identities.has(item.id))identities.delete(identities.keys().next().value);
    identities.set(item.id,item.name);
  }
  async function scan(preset) {
    if(!provider.scan)throw problem(503,'Market scanning is temporarily unavailable.');
    try{
      const data=await provider.scan(preset,50,key);
      data.forEach(note);
      return {results:data,checkedAt:new Date().toISOString()};
    }catch(error){if(error.publicStatus)throw error;throw problem(503,'Market scanning is temporarily unavailable. Try again later.');}
  }
  async function quotes(symbols) {
    const result=[];
    let next=0;
    async function worker(){
      while(next<symbols.length){
        const index=next++,id=symbols[index];
        try{const item=await instrument(id,{allowStale:true});result[index]=item||{symbol:id,unavailable:true};}
        catch{result[index]={symbol:id,unavailable:true};}
      }
    }
    await Promise.all(Array.from({length:Math.min(4,symbols.length)},worker));
    return result;
  }
  async function search(query) {
    if(typeof query!=='string' || query.trim().length<1 || query.trim().length>80) throw problem(400,'Enter a company name or ticker.');
    if(!provider.search) throw problem(503,'Market search is not configured. You can still trade the practice instruments.');
    try {
      const results=await provider.search(query.trim(),key);
      if(!Array.isArray(results))throw Error('Invalid search');
      const matches=results.filter(r=>tickerPattern.test(r.symbol)&&acceptedTypes.has(String(r.type).toLowerCase()))
        .map(r=>({id:marketId(r.symbol),ticker:r.symbol,name:safeName(r.description||r.symbol)}))
        .filter((r,i,rows)=>rows.findIndex(x=>x.id===r.id)===i).slice(0,20);
      matches.forEach(note);return matches;
    } catch {throw problem(503,'Market search is temporarily unavailable. Try again later.');}
  }

  function record(row,stale=false) {
    return {symbol:row.symbol,ticker:row.symbol.slice(4),name:row.name,sector:'US stock',category:'stocks',
      price:Number(row.price)/100,change:Number(row.change),source:'market',date:new Date(row.quoted_at).toISOString(),
      fetchedAt:new Date(row.fetched_at).toISOString(),stale,provider:row.provider||'Market data',points:row.points||[],
      description:'Simulated trading using dated USD market quotes. No real money is exchanged.'};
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
      let name=saved?.name||identities.get(id);
      if(!name) {
        const match=(await search(ticker)).find(r=>r.id===id);
        if(!match) return null;
        name=match.name;
      }
      const quote=await provider.quote(ticker,key);
      const price=Math.round(quote.price*100);
      if(!Number.isSafeInteger(price)||price<1||price>100000000||!Number.isFinite(Date.parse(quote.date)))throw Error('Missing quote');
      const row=await one(db,`INSERT INTO market_instruments(symbol,name,price,change,quoted_at,provider,points) VALUES($1,$2,$3,$4,$5,$6,$7)
        ON CONFLICT(symbol) DO UPDATE SET price=excluded.price,change=excluded.change,quoted_at=excluded.quoted_at,provider=excluded.provider,points=excluded.points,fetched_at=now()
        RETURNING *`,[id,name,price,Number.isFinite(quote.change)?quote.change:0,new Date(quote.date),quote.source||'Finnhub',JSON.stringify((quote.points||[]).filter(p=>Number.isFinite(p)&&p>0).slice(-60))]);
      return record(row);
    } catch {
      if(saved&&allowStale) return record(saved,true);
      throw problem(503,'No current USD market reference is available for this ticker. Retry before trading.');
    }
  }

  return {search,instrument,scan,quotes};
}
