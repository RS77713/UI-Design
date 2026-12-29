import { rateLimit } from 'express-rate-limit';
import { one } from './db.js';
import { problem,requireAccount } from './auth.js';
import { findStock } from '../src/data/marketData.js';
import { normalizeLab,validLab } from '../src/data/strategy-lab.js';
import { findStrategy } from '../src/data/strategies.js';
import { ranges,normalizeChartSettings,validChartSettings } from '../src/data/charts.js';

function allowedSymbol(symbol){
  return typeof symbol==='string'&&(Boolean(findStock(symbol))||/^MKT:[A-Z0-9][A-Z0-9.-]{0,15}$/.test(symbol));
}
export function normalizeLevels(value){
  if(!Array.isArray(value)||value.length>20)return null;
  const levels=[];
  for(const entry of value){
    if(!entry||!Number.isFinite(entry.price)||entry.price<.0001||entry.price>1000000||typeof entry.label!=='string'||entry.label.length>40)return null;
    levels.push({price:Math.round(entry.price*10000)/10000,label:entry.label.trim()});
  }
  return levels;
}
function demoHistory(stock,range,interval){
  const step={ '1m':60,'5m':300,'15m':900,'30m':1800,'1h':3600,'1d':86400,'1wk':604800,'1mo':2592000 }[interval];
  const end=Math.floor(Date.now()/1000/step)*step;
  const closes=stock.points.map(value=>Number((value/stock.points.at(-1)*stock.price).toFixed(4)));
  return {symbol:stock.symbol,range,interval,source:'Offline practice series',demo:true,hasVolume:false,checkedAt:new Date().toISOString(),
    bars:closes.map((close,i)=>{const open=closes[i-1]??close;return {time:end-(closes.length-1-i)*step,open,high:Math.max(open,close),low:Math.min(open,close),close,volume:null};})};
}
export function chartRoutes(app,db,market,provider,key){
  app.get('/api/strategy-lab/preferences',requireAccount,async(req,res)=>{
    const row=await one(db,'SELECT strategy_lab_preferences FROM accounts WHERE id=$1',[req.account.id]);
    res.json(normalizeLab(row.strategy_lab_preferences));
  });
  app.post('/api/strategy-lab/preferences',requireAccount,async(req,res)=>{
    const preferences=validLab(req.body);
    if(!preferences)throw problem(400,'Enter a supported ticker, chart range, strategies and valid simulation settings.');
    await db.query('UPDATE accounts SET strategy_lab_preferences=$1 WHERE id=$2',[JSON.stringify(preferences),req.account.id]);
    res.json(preferences);
  });
  app.get('/api/chart/preferences',requireAccount,async(req,res)=>{
    const row=await one(db,'SELECT chart_preferences FROM accounts WHERE id=$1',[req.account.id]);
    res.json(normalizeChartSettings(row.chart_preferences));
  });
  app.post('/api/chart/preferences',requireAccount,async(req,res)=>{
    const settings=validChartSettings(req.body);
    if(!settings||(settings.strategyId&&!findStrategy(settings.strategyId)))throw problem(400,'Choose valid chart settings and study lengths.');
    await db.query('UPDATE accounts SET chart_preferences=$1 WHERE id=$2',[JSON.stringify(settings),req.account.id]);
    res.json(settings);
  });
  app.get('/api/chart/levels/:symbol',requireAccount,async(req,res)=>{
    const symbol=req.params.symbol;
    if(!allowedSymbol(symbol))throw problem(400,'Choose a supported instrument.');
    const row=await one(db,'SELECT levels FROM chart_levels WHERE account_id=$1 AND symbol=$2',[req.account.id,symbol]);
    res.json(normalizeLevels(row?.levels)||[]);
  });
  app.post('/api/chart/levels/:symbol',requireAccount,async(req,res)=>{
    const symbol=req.params.symbol,levels=normalizeLevels(req.body.levels);
    if(!allowedSymbol(symbol)||!levels)throw problem(400,'Choose valid chart price levels.');
    if(!levels.length)await db.query('DELETE FROM chart_levels WHERE account_id=$1 AND symbol=$2',[req.account.id,symbol]);
    else await db.query(`INSERT INTO chart_levels(account_id,symbol,levels) VALUES($1,$2,$3)
      ON CONFLICT(account_id,symbol) DO UPDATE SET levels=excluded.levels`,[req.account.id,symbol,JSON.stringify(levels)]);
    res.json(levels);
  });
  app.get('/api/chart/history/:symbol',rateLimit({windowMs:60000,limit:40,standardHeaders:'draft-8',legacyHeaders:false}),async(req,res)=>{
    const symbol=req.params.symbol,range=req.query.range||'5D',interval=req.query.interval||'15m';
    if(!allowedSymbol(symbol)||typeof range!=='string'||typeof interval!=='string'||!Object.hasOwn(ranges,range)||!ranges[range].intervals.includes(interval))
      throw problem(400,'Choose a supported ticker, time range and interval.');
    const demo=findStock(symbol);
    if(demo)return res.json(demoHistory(demo,range,interval));
    const instrument=await market.instrument(symbol,{allowStale:true});
    if(!instrument)throw problem(404,'Unknown instrument.');
    try{
      if(!provider.history)throw Error('Historical data unavailable');
      const history=await provider.history(instrument.ticker,range,interval,key);
      res.json({symbol,range,interval,...history});
    }catch{throw problem(503,'Historical market candles are temporarily unavailable. Try again later.');}
  });
}
