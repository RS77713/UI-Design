import { randomUUID } from 'node:crypto';
import { one } from './db.js';
import { problem, requireAccount } from './auth.js';
import { tradeAmounts } from '../src/data/trading.js';
import { categoryOf } from '../src/data/marketData.js';
import { recordPortfolio,portfolioHistory } from './portfolio-history.js';
import { profileFrom, validProfile } from '../src/data/broker.js';

const positionSelect=`SELECT symbol,
  sum(CASE WHEN side='buy' THEN shares ELSE -shares END) AS shares,
  sum(CASE WHEN side='buy' THEN price::bigint*shares ELSE -coalesce(entry_cost,price::bigint*shares) END) AS cost,
  sum(CASE WHEN side='buy' THEN coalesce(margin,price::bigint*shares) ELSE -coalesce(margin,price::bigint*shares) END) AS margin
  FROM trades WHERE account_id=$1`;
const positionGroup=" GROUP BY symbol HAVING sum(CASE WHEN side='buy' THEN shares ELSE -shares END)>0";
const fromPosition=row=>row?{shares:Number(row.shares),entryCost:Number(row.cost)/100,margin:Number(row.margin)/100}:null;
const safeCash=amount=>Number.isSafeInteger(amount)&&Math.abs(amount)<=100000000000000;

export async function summary(db,account,market) {
  const id=account.id;
  const [watch,alerts,history,aggregate,fees,balance]=await db.transaction(async tx=>{
    const balance=await one(tx,'SELECT cash,broker_profile,profile_revision FROM accounts WHERE id=$1 FOR SHARE',[id]);
    const records=await Promise.all([
      tx.query('SELECT symbol FROM watchlist WHERE account_id=$1 ORDER BY symbol',[id]),
      tx.query('SELECT id,symbol,target,enabled FROM alerts WHERE account_id=$1 ORDER BY id DESC',[id]),
      tx.query('SELECT id,symbol,shares,price,side,fee,margin,entry_cost,leverage,created_at FROM trades WHERE account_id=$1 ORDER BY id DESC LIMIT 50',[id]),
      tx.query(positionSelect+positionGroup+' ORDER BY symbol',[id]),
      tx.query('SELECT coalesce(sum(fee),0) AS total FROM trades WHERE account_id=$1',[id])
    ]);
    return [...records,balance];
  });
  const ids=[...new Set([...watch.rows,...alerts.rows,...aggregate.rows].map(row=>row.symbol))];
  const instruments=Object.fromEntries(await Promise.all(ids.map(async id=>[id,await market.instrument(id,{allowStale:true})])));
  const holdings=aggregate.rows.map(row=>{
    const position=fromPosition(row);
    const stock=instruments[row.symbol];
    const notional=position.shares*(stock?.price??position.entryCost/position.shares);
    const profit=notional-position.entryCost;
    return {symbol:row.symbol,...position,averagePrice:position.entryCost/position.shares,notional,profit,profitPercent:position.entryCost?profit/position.entryCost*100:0,marginReturnPercent:position.margin?profit/position.margin*100:0,equity:position.margin+profit};
  });
  await recordPortfolio(db,id,Number(balance.cash),holdings,instruments);
  const profile=profileFrom(balance);
  return {email:account.email,cash:Number(balance.cash)/100,profile,commission:profile.stocks.flat,
    feesPaid:Number(fees.rows[0].total)/100,instruments,
    watchlist:watch.rows.map(row=>row.symbol),
    alerts:alerts.rows.map(row=>({...row,target:row.target/100,direction:'above'})),
    trades:history.rows.map(t=>{
      const gross=t.price*t.shares;
      const margin=Number(t.margin??gross);
      const entryCost=Number(t.entry_cost??gross);
      const fee=Number(t.fee);
      const net=t.side==='sell'?margin+gross-entryCost-fee:margin+fee;
      return {...t,price:t.price/100,fee:fee/100,margin:margin/100,entry_cost:entryCost/100,net:net/100};
    }),
    holdings
  };
}

function checkReference(previous,side,symbol,shares) {
  if(previous&&(previous.symbol!==symbol||previous.shares!==shares||previous.side!==side))
    throw problem(409,'Order reference already used. Reopen the company.');
  return Boolean(previous);
}

export function portfolioRoutes(app,db,market) {
  app.get('/api/portfolio/history',requireAccount,async(req,res)=>res.json(await portfolioHistory(db,req.account.id,req.query.range)));
  app.get('/api/me',requireAccount,async(req,res)=>res.json(await summary(db,req.account,market)));
  app.get('/api/profile',requireAccount,async(req,res)=>{
    const row=await one(db,'SELECT broker_profile,profile_revision FROM accounts WHERE id=$1',[req.account.id]);
    res.json(profileFrom(row));
  });
  app.post('/api/profile',requireAccount,async(req,res)=>{
    if(!validProfile(req.body))throw problem(400,'Enter a broker name, leverage from 1 to 100, and valid commissions.');
    const {broker,stocks,futures,indices}=req.body;
    const categories=Object.fromEntries(Object.entries({stocks,futures,indices}).map(([category,value])=>[
      category,{leverage:value.leverage,flat:value.flat,percent:value.percent,perUnit:value.perUnit}
    ]));
    const profile={broker:broker.trim(),...categories};
    const row=await one(db,'UPDATE accounts SET broker_profile=$1,profile_revision=profile_revision+1 WHERE id=$2 RETURNING broker_profile,profile_revision',[JSON.stringify(profile),req.account.id]);
    res.json(profileFrom(row));
  });
  app.post('/api/watchlist',requireAccount,async(req,res)=>{
    const {symbol,watching}=req.body;
    if(typeof watching!=='boolean'||typeof symbol!=='string')throw problem(400,'Choose an available instrument.');
    if(watching&&!await market.instrument(symbol,{allowStale:true}))throw problem(400,'Choose an available instrument.');
    await db.query(watching?'INSERT INTO watchlist VALUES($1,$2) ON CONFLICT DO NOTHING':
      'DELETE FROM watchlist WHERE account_id=$1 AND symbol=$2',[req.account.id,symbol]);
    res.json({ok:true});
  });
  app.post(['/api/buy','/api/sell'],requireAccount,async(req,res)=>{
    const side=req.path.endsWith('/sell')?'sell':'buy';
    const {symbol,shares,requestId,expectedPrice,expectedRevision}=req.body;
    if(typeof symbol!=='string'||!Number.isSafeInteger(shares)||shares<1||shares>10000)
      throw problem(400,'Choose an instrument and enter a positive whole number of units.');
    if(typeof requestId!=='string'||!/^([0-9a-f]{8}-)([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(requestId))
      throw problem(400,'Missing order reference. Reopen this instrument.');
    const id=req.account.id;
    const existing=await one(db,'SELECT symbol,shares,side,fee FROM trades WHERE account_id=$1 AND request_id=$2',[id,requestId]);
    if(checkReference(existing,side,symbol,shares))return res.json({ok:true,fee:Number(existing.fee)/100});
    const stock=await market.instrument(symbol);
    if(!stock)throw problem(400,'Choose an available instrument.');
    if(stock.source==='market'&&expectedPrice===undefined)throw problem(409,'Review the market price before submitting.');
    if(expectedPrice!==undefined&&expectedPrice!==stock.price)throw problem(409,'The market price changed. Reopen the instrument to review the new price.');
    const result=await db.transaction(async tx=>{
      const account=await one(tx,'SELECT cash,broker_profile,profile_revision FROM accounts WHERE id=$1 FOR UPDATE',[id]);
      const previous=await one(tx,'SELECT symbol,shares,side,fee FROM trades WHERE account_id=$1 AND request_id=$2',[id,requestId]);
      if(checkReference(previous,side,symbol,shares))return {ok:true,fee:Number(previous.fee)/100};
      const profile=profileFrom(account);
      if(expectedRevision!==undefined&&expectedRevision!==profile.revision)
        throw problem(409,'Broker settings changed. Reopen the instrument to review your order.');
      const settings=profile[categoryOf(stock)];
      const current=fromPosition(await one(tx,positionSelect+' AND symbol=$2'+positionGroup,[id,symbol]));
      if(side==='sell'&&(!current||current.shares<shares))throw problem(409,'You do not own enough practice units.');
      if(side==='buy'&&(current?.shares||0)+shares>1000000)throw problem(409,'The simulated position limit is one million units.');
      const order=tradeAmounts(side,shares,stock.price,settings,current);
      const delta=side==='sell'?order.net:-order.net;
      const cash=Number(account.cash)+delta;
      if(side==='buy'&&cash<0)throw problem(409,'Insufficient practice cash including margin and commission.');
      if(!safeCash(cash))throw problem(409,'This order exceeds the simulated account limit.');
      await tx.query(`INSERT INTO trades(account_id,symbol,shares,price,request_id,side,fee,margin,entry_cost,leverage)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,[id,symbol,shares,Math.round(stock.price*100),requestId,side,order.fee,order.margin,order.entryCost,settings.leverage]);
      await tx.query('UPDATE accounts SET cash=$1 WHERE id=$2',[cash,id]);
      return {ok:true,fee:order.fee/100,margin:order.margin/100,net:order.net/100};
    });
    res.json(result);
  });
  app.get('/api/order-reference',requireAccount,(req,res)=>res.json({requestId:randomUUID()}));
  app.post('/api/alerts',requireAccount,async(req,res)=>{
    const {symbol,target}=req.body;
    if(!Number.isFinite(target)||target<=0||target>1000000||!/^\d+(\.\d{1,2})?$/.test(String(target))||
        !await market.instrument(symbol,{allowStale:true}))throw problem(400,'Choose an instrument and enter a positive price up to $1,000,000 with at most two decimals.');
    const row=await one(db,'INSERT INTO alerts(account_id,symbol,target) VALUES($1,$2,$3) ON CONFLICT DO NOTHING RETURNING id',[req.account.id,symbol,Math.round(target*100)]);
    if(!row)throw problem(409,'This target is already in Alerts.');
    res.json(row);
  });
  app.post('/api/alerts/:id',requireAccount,async(req,res)=>{
    const {action}=req.body;
    const id=Number(req.params.id);
    if(!Number.isInteger(id)||id<1||id>2147483647||!['enable','disable','remove'].includes(action))
      throw problem(400,'Choose an alert and an action.');
    const params=[req.account.id,id];
    const row=action==='remove'?
      await one(db,'DELETE FROM alerts WHERE account_id=$1 AND id=$2 RETURNING id',params):
      await one(db,'UPDATE alerts SET enabled=$3 WHERE account_id=$1 AND id=$2 RETURNING id',[...params,action==='enable']);
    if(!row)throw problem(404,'Alert not found.');
    res.json({ok:true});
  });
}
