import {test} from 'node:test';
import assert from 'node:assert/strict';
import {defaultLab,validLab,combineSignals,simulateSignals,strategyLab} from '../src/data/strategy-lab.js';
const candles=Array.from({length:300},(_,i)=>{const close=100+Math.sin(i/5)*5+i*.03;return {time:1700000000+i*900,open:close-.1,high:close+.8,low:close-.8,close,volume:1500+i*4};});
test('strategy combinations require same-candle observations and implement AND and OR rules',()=>{
  const results=[{signals:[{time:1,entry:true,exit:false},{time:2,entry:false,exit:true},{time:3,entry:true,exit:true}]},{signals:[{time:1,entry:false,exit:true},{time:3,entry:true,exit:false}]}];
  assert.deepEqual(combineSignals(results,{entryMode:'all',exitMode:'any'}),[{time:1,entry:false,exit:true},{time:3,entry:true,exit:true}]);
  assert.deepEqual(combineSignals(results,{entryMode:'any',exitMode:'all'}),[{time:1,entry:true,exit:false},{time:3,entry:true,exit:false}]);
});
test('simulated fills use next candle open, charge both fees and exclude incomplete newest candle',()=>{
  const bars=[{time:1,open:90,close:90},{time:2,open:100,close:100},{time:3,open:110,close:110},{time:4,open:120,close:120},{time:5,open:999,close:999}];
  const signals=[{time:1,entry:true,exit:false},{time:3,entry:false,exit:true}];
  const result=simulateSignals(bars,signals,{...defaultLab(),capital:1000,commission:1});
  assert.equal(result.orders[0].time,2);assert.equal(result.orders[0].price,100);assert.equal(result.orders[0].shares,9);
  assert.equal(result.orders[1].time,4);assert.equal(result.orders[1].price,120);
  assert.equal(result.ending,1178);assert.equal(result.fees,2);assert.equal(result.profit,178);assert.equal(result.closed,1);assert.equal(result.winRate,100);
  assert.equal(result.equity.at(-1).time,4);
});
test('VWAP and RSI share indicators and produce comparable results with valid intraday data',()=>{
  const layout={...defaultLab(),strategies:['vwap-reclaim','rsi-recovery'],entryMode:'any'};
  assert.deepEqual(validLab(layout),layout);
  assert.equal(validLab({...layout,strategies:['rsi-recovery','rsi-recovery']}),null);
  assert.equal(validLab({...layout,capital:0}),null);
  const result=strategyLab(candles,layout,{hasVolume:true});
  assert.ok(result.available);
  assert.deepEqual(result.overlays.map(s=>s.id),['vwap','volume','rsi']);
  assert.ok(result.combined.observations>100);
  assert.equal(result.comparisons[0].observations,result.comparisons[1].observations);
  assert.equal(result.combined.observations,result.comparisons[0].observations);
  assert.equal(strategyLab(candles,layout,{hasVolume:false}).available,false);
});

import {searchStrategies} from '../src/data/strategies.js';
test('indicator acronyms search for the actual study rather than incidental substrings',()=>{
  assert.deepEqual(searchStrategies('RSI').map(s=>s.id),['rsi-recovery']);
  assert.deepEqual(searchStrategies('VWAP').map(s=>s.id),['vwap-reclaim']);
});
