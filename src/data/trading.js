import { stocks, findStock } from './marketData.js';
import { defaultSettings } from './broker.js';

export const commission = defaultSettings.flat;
export const initialCash = 1000;
const cents = value => Math.round(value*100);

export function compareStocks(a, b, order) {
  switch (order) {
    case 'gain': return b.change - a.change;
    case 'price': return a.price - b.price;
    case 'value': return Number(a.pe) - Number(b.pe);
    default: return stocks.indexOf(a) - stocks.indexOf(b);
  }
}

export function commissionCents(gross,quantity,settings) {
  return cents(settings.flat)+cents(settings.perUnit)*quantity+Math.round(gross*settings.percent/100);
}

// Integer-cent calculations shared by the server, web interface and native client.
// A long position uses average entry cost and proportional collateral release.
export function tradeAmounts(side, quantity, price, settings=defaultSettings, position=null) {
  const gross=cents(price)*quantity;
  const fee=commissionCents(gross,quantity,settings);
  const selling=side==='sell';
  if(selling && (!position || quantity>position.shares)) return null;
  const margin=selling?Math.round(cents(position.margin)*quantity/position.shares):Math.ceil(gross/settings.leverage);
  const entryCost=selling?Math.round(cents(position.entryCost)*quantity/position.shares):gross;
  const profit=selling?gross-entryCost:0;
  const net=selling?margin+profit-fee:margin+fee;
  return {gross,fee,margin,entryCost,profit,net};
}

export function estimateTrade(side, shares, price, cash, owned, settings=defaultSettings, position=null) {
  const selling=side==='sell';
  // Compatibility for an unleveraged holding when a caller supplies only its quantity.
  const holding=position || {shares:owned,margin:owned*price,entryCost:owned*price};
  const validQuantity=Number.isSafeInteger(shares) && shares>0 && shares<=10000;
  let limit=Math.min(owned,10000);
  if(!selling) {
    let low=0,high=10000;
    while(low<high) {
      const mid=Math.ceil((low+high)/2);
      if(tradeAmounts('buy',mid,price,settings).net<=cents(cash)) low=mid;
      else high=mid-1;
    }
    limit=low;
  }
  const calculation=validQuantity?tradeAmounts(side,shares,price,settings,holding):null;
  const result=calculation || {gross:0,fee:0,margin:0,entryCost:0,profit:0,net:0};
  return {...Object.fromEntries(Object.entries(result).map(([k,v])=>[k,v/100])),
    limit,cashAfter:(cents(cash)+(selling?result.net:-result.net))/100,
    valid:validQuantity&&shares<=limit&&Boolean(calculation)};
}

export function priceScenario(symbol, shares, futurePrice, settings=defaultSettings, suppliedPrice) {
  const price=suppliedPrice ?? findStock(symbol)?.price;
  if (!Number.isFinite(price)||price<=0||!Number.isSafeInteger(shares)||shares<1||shares>10000||
      !Number.isFinite(futurePrice)||futurePrice<0||futurePrice>1000000) return null;
  const buy=tradeAmounts('buy',shares,price,settings);
  const sell=tradeAmounts('sell',shares,futurePrice,settings,{shares,margin:buy.margin/100,entryCost:buy.entryCost/100});
  const gain=sell.net-buy.net;
  // Gross exit proceeds must cover entry value and both commissions.
  const fixed=cents(settings.flat)+cents(settings.perUnit)*shares;
  const approximate=(buy.entryCost+buy.fee+fixed)/(1-settings.percent/100)/shares;
  let breakEven=Math.max(0,Math.floor(approximate));
  while (breakEven*shares-commissionCents(breakEven*shares,shares,settings)<buy.entryCost+buy.fee) breakEven++;
  return {cost:buy.net/100,proceeds:sell.net/100,gain:gain/100,
    percent:gain/buy.net*100,breakEven:breakEven/100,margin:buy.margin/100};
}

export function splitScenario(price, shares, oldShares, newShares) {
  if (![price, shares, oldShares, newShares].every(n => Number.isFinite(n) && n > 0 && n <= 1000000)) return null;
  return {price: price * oldShares / newShares, shares: shares * newShares / oldShares, value: price * shares};
}
