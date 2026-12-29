export const marketRefreshMs=60000;
export const scanPresets=[['active','Most active'],['gainers','Top gainers'],['losers','Top losers'],['small','Small-cap stocks'],['penny','Penny stocks']];
const number=value=>value!==null&&value!==undefined&&value!==''&&Number.isFinite(Number(value))?Number(value):null;
export function filterScan(rows,filters={}) {
  const tests=[['minPrice','price',1],['maxPrice','price',-1],['minVolume','volume',1],['minMarketCap','marketCap',1],['maxMarketCap','marketCap',-1],['minChange','change',1],['maxPE','pe',-1]];
  const q=String(filters.query||'').toLowerCase().trim();
  const result=rows.filter(row=>{
    if(q&&!(row.ticker+' '+row.name).toLowerCase().includes(q))return false;
    if(filters.sector&&row.sector!==filters.sector)return false;
    if(filters.country&&row.country!==filters.country)return false;
    for(const [key,field,direction] of tests){
      const threshold=number(filters[key]),value=number(row[field]);
      if(threshold!==null&&(value===null||(value-threshold)*direction<0))return false;
    }
    return true;
  });
  const sort={gain:['change',-1],loss:['change',1],price:['price',1],volume:['volume',-1],cap:['marketCap',-1],pe:['pe',1]}[filters.sort];
  if(sort)result.sort((a,b)=>{
    const x=number(a[sort[0]]),y=number(b[sort[0]]);
    if(x===null)return y===null?0:1;
    if(y===null)return -1;
    return (x-y)*sort[1];
  });
  return result;
}
