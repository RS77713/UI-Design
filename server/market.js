import {scanMarket,yahooSearch,yahooQuote,yahooHistory} from './scanner.js';
const cache = new Map();
async function read(key, url, headers, transform, ttl) {
  const prior = cache.get(key);
  if (prior?.until > Date.now()) return prior.value;
  const value = (async () => {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(5500), redirect: 'error' });
    if (!response.ok) throw new Error('Market provider unavailable');
    return transform(await response.json());
  })();
  if(cache.size>=512&&!cache.has(key))cache.delete(cache.keys().next().value);
  cache.set(key, { value, until: Date.now() + ttl });
  try { return await value; }
  catch (error) { cache.delete(key); throw error; }
}

export function exchange() {
  return read('USD-EUR', 'https://api.frankfurter.dev/v2/rates?base=USD&quotes=EUR', {}, data => {
    const row = data?.[0];
    if (row?.base !== 'USD' || row.quote !== 'EUR' || !Number.isFinite(row.rate) || row.rate <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(row.date)) throw new Error('Missing reference rate');
    return { rate: row.rate, date: row.date };
  }, 3600000);
}

function finnhubQuote(symbol, key) {
  return read('quote:'+symbol, 'https://finnhub.io/api/v1/quote?symbol=' + encodeURIComponent(symbol),
    { 'X-Finnhub-Token': key }, row => {
      if (!Number.isFinite(row.c) || row.c <= 0 || !Number.isSafeInteger(row.t) || row.t <= 0) throw new Error('Missing quote');
      return { price: row.c, change: Number.isFinite(row.dp)?row.dp:0, source:'Finnhub', date: new Date(row.t * 1000).toISOString() };
    }, 60000);
}

function finnhubSearch(query,key) {
  return read('search:'+query.toLowerCase(), 'https://finnhub.io/api/v1/search?exchange=US&q='+encodeURIComponent(query),
    {'X-Finnhub-Token':key}, data=>{
      if(!Array.isArray(data?.result))throw new Error('Invalid search response');
      return data.result;
    },300000);
}

export async function quote(symbol,key) {
  try{return await yahooQuote(symbol);}catch(error){if(!key)throw error;return finnhubQuote(symbol,key);}
}
export async function search(query,key) {
  try{return await yahooSearch(query);}catch(error){if(!key)throw error;return finnhubSearch(query,key);}
}
export const scan=scanMarket;

export const history=yahooHistory;
