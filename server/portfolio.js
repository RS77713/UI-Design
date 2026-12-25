import { randomUUID } from 'node:crypto';
import { one } from './db.js';
import { problem, requireAccount } from './auth.js';
import { findStock } from '../src/data/marketData.js';

export async function summary(db, account) {
  const id = account.id;
  const [watch, alerts, history, aggregate] = await Promise.all([
    db.query('SELECT symbol FROM watchlist WHERE account_id=$1 ORDER BY symbol',[id]),
    db.query('SELECT id,symbol,target,enabled FROM alerts WHERE account_id=$1 ORDER BY id DESC',[id]),
    db.query('SELECT id,symbol,shares,price,created_at FROM trades WHERE account_id=$1 ORDER BY id DESC LIMIT 50',[id]),
    db.query('SELECT symbol,sum(shares)::int AS shares,sum(shares*price)::int AS cost FROM trades WHERE account_id=$1 GROUP BY symbol ORDER BY symbol',[id])
  ]);
  return {
    email: account.email, cash: account.cash/100,
    watchlist: watch.rows.map(item=>item.symbol),
    alerts: alerts.rows.map(item=>({...item,target:item.target/100,direction:'above'})),
    trades: history.rows.map(item=>({...item,price:item.price/100})),
    holdings: aggregate.rows.map(item=>({symbol:item.symbol, shares:item.shares, averagePrice:item.cost/100/item.shares}))
  };
}

export function portfolioRoutes(app,db) {
  app.get('/api/me', requireAccount, async (req,res)=>res.json(await summary(db, req.account)));
  app.post('/api/watchlist',requireAccount,async (req,res)=>{
    const { symbol, watching } = req.body;
    if (!findStock(symbol) || typeof watching !== 'boolean') throw problem(400,'Choose an available stock.');
    await db.query(watching ? 'INSERT INTO watchlist VALUES($1,$2) ON CONFLICT DO NOTHING' :
      'DELETE FROM watchlist WHERE account_id=$1 AND symbol=$2',[req.account.id,symbol]);
    res.json({ok:true});
  });
  app.post('/api/buy',requireAccount,async (req,res)=>{
    const { symbol, shares, requestId } = req.body;
    const stock = findStock(symbol);
    if (!stock || !Number.isSafeInteger(shares) || shares < 1 || shares > 10000)
      throw problem(400,'Choose a company and enter a positive whole number of shares.');
    if (typeof requestId !== 'string' || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(requestId))
      throw problem(400,'Missing order reference. Reopen this company.');
    const price = Math.round(stock.price*100);
    const id = req.account.id;
    await db.transaction(async tx=>{
      const inserted = await one(tx,`INSERT INTO trades(account_id,symbol,shares,price,request_id)
        VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING RETURNING id`,[id,symbol,shares,price,requestId]);
      if (!inserted) {
        const previous = await one(tx,'SELECT symbol,shares FROM trades WHERE account_id=$1 AND request_id=$2',[id,requestId]);
        if (previous?.symbol !== symbol || previous.shares !== shares) throw problem(409,'Order reference already used. Reopen the company.');
        return;
      }
      const updated = await one(tx,'UPDATE accounts SET cash=cash-$1 WHERE id=$2 AND cash >= $1 RETURNING cash',[price*shares,id]);
      if (!updated) throw problem(409,'Insufficient practice cash. Reduce the number of shares.');
    });
    res.json({ ok:true });
  });
  app.get('/api/order-reference',requireAccount,(req,res)=>res.json({requestId:randomUUID()}));
  app.post('/api/alerts',requireAccount,async (req,res)=>{
    const { symbol,target } = req.body;
    if (!findStock(symbol) || !Number.isFinite(target) || target <= 0 || target > 1000000 ||
      !/^\d+(\.\d{1,2})?$/.test(String(target))) throw problem(400,'Enter a positive price up to $1,000,000 with at most two decimals.');
    const row = await one(db,`INSERT INTO alerts(account_id,symbol,target) VALUES($1,$2,$3)
      ON CONFLICT DO NOTHING RETURNING id`,[req.account.id,symbol,Math.round(target*100)]);
    if (!row) throw problem(409,'This target is already in Alerts.');
    res.json(row);
  });
  app.post('/api/alerts/:id',requireAccount,async (req,res)=>{
    const { action } = req.body;
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id<1 || id>2147483647 || !['enable','disable','remove'].includes(action))
      throw problem(400,'Choose an alert and an action.');
    const params = [req.account.id,id];
    const row = action==='remove' ?
      await one(db,'DELETE FROM alerts WHERE account_id=$1 AND id=$2 RETURNING id',params) :
      await one(db,'UPDATE alerts SET enabled=$3 WHERE account_id=$1 AND id=$2 RETURNING id',[...params,action==='enable']);
    if (!row) throw problem(404,'Alert not found.');
    res.json({ok:true});
  });
}
