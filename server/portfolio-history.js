import { one } from './db.js';
import { problem } from './auth.js';

const ranges={'1D':86400000,'1W':7*86400000,'1M':30*86400000,'ALL':Infinity};
export async function recordPortfolio(db,id,cash,holdings,instruments) {
  const equity=Math.round(holdings.reduce((sum,h)=>sum+h.equity,0)*100);
  if(!Number.isSafeInteger(equity))return;
  const observed=new Date();
  const stale=holdings.some(h=>instruments[h.symbol]?.stale===true||!instruments[h.symbol]);
  await db.query(`INSERT INTO portfolio_snapshots(account_id,minute,observed_at,cash,equity,stale)
    SELECT id,$2,$3,$4,$5,$6 FROM accounts WHERE id=$1 AND cash=$4
    ON CONFLICT(account_id,minute) DO UPDATE SET observed_at=excluded.observed_at,cash=excluded.cash,equity=excluded.equity,stale=excluded.stale
    WHERE portfolio_snapshots.observed_at<=excluded.observed_at`,
    [id,Math.floor(observed.getTime()/60000),observed,cash,equity,stale]);
}
export async function portfolioHistory(db,id,range='1W'){
  if(typeof range!=='string'||!Object.hasOwn(ranges,range))throw problem(400,'Choose an available portfolio range.');
  const account=await one(db,'SELECT created_at FROM accounts WHERE id=$1',[id]);
  const start=new Date(account.created_at).getTime(),now=Date.now();
  const cutoff=Math.max(start,now-ranges[range]);
  const minutes=Math.max(1,Math.ceil((now-cutoff)/60000/1000));
  const rows=await db.query(`SELECT DISTINCT ON (floor(minute::numeric/$3)) observed_at,cash,equity,stale
    FROM portfolio_snapshots WHERE account_id=$1 AND observed_at >= $2
    ORDER BY floor(minute::numeric/$3), observed_at DESC`,[id,new Date(cutoff),minutes]);
  const points=rows.rows.map(r=>({time:new Date(r.observed_at).getTime(),cash:Number(r.cash)/100,equity:Number(r.equity)/100,total:(Number(r.cash)+Number(r.equity))/100,stale:r.stale}));
  if(start>=cutoff&&(!points.length||start<points[0].time))points.unshift({time:start,cash:1000,equity:0,total:1000,stale:false,initial:true});
  return {range,points,trackingSince:points.find(p=>!p.initial)?.time||null};
}
