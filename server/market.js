const cache = new Map();
async function read(key, url, headers, transform, ttl) {
  const prior = cache.get(key);
  if (prior?.until > Date.now()) return prior.value;
  const value = (async () => {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(5500), redirect: 'error' });
    if (!response.ok) throw new Error('Market provider unavailable');
    return transform(await response.json());
  })();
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

export function quote(symbol, key) {
  return read(symbol, 'https://finnhub.io/api/v1/quote?symbol=' + encodeURIComponent(symbol),
    { 'X-Finnhub-Token': key }, row => {
      if (!Number.isFinite(row.c) || row.c <= 0 || !Number.isSafeInteger(row.t) || row.t <= 0) throw new Error('Missing quote');
      return { price: row.c, date: new Date(row.t * 1000).toISOString() };
    }, 60000);
}
