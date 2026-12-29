import {test} from 'node:test';
import assert from 'node:assert/strict';
import { studyDefs,newStudy,defaultChart,validChartSettings,calculateStudies,heikinAshi } from '../src/data/charts.js';
import { studyHelp,getHelp } from '../src/data/help.js';
const bars=Array.from({length:300},(_,i)=>{const close=100+i*.08+Math.sin(i/5)*3;return {time:1700000000+i*900,open:close-.2,high:close+.7,low:close-.7,close,volume:1000+i*3};});
test('all 30 studies produce finite values from a sufficient market history and have learner help',()=>{
  const ids=Object.keys(studyDefs);
  assert.equal(ids.length,30);
  assert.equal(Object.keys(studyHelp).length,30);
  const settings={...defaultChart(),studies:ids.map(newStudy)};
  assert.deepEqual(validChartSettings(settings),settings);
  const result=calculateStudies(bars,settings,{intraday:true,hasVolume:true});
  assert.equal(result.length,30);
  for(const study of result){
    assert.ok(study.available,study.id);
    assert.ok(getHelp('study:'+study.id).body.length>30);
    assert.ok(study.series.some(s=>s.data.length>0),study.id);
    for(const series of study.series)for(const point of series.data)assert.ok(Number.isFinite(point.value),study.id);
  }
  assert.ok(calculateStudies(bars,settings,{intraday:false,hasVolume:false}).find(s=>s.id==='vwap').available===false);
});
test('chart preferences and Heikin-Ashi validate input and preserve candle ranges',()=>{
  assert.equal(validChartSettings({...defaultChart(),range:'bad'}),null);
  assert.equal(validChartSettings({...defaultChart(),studies:[{id:'ema',period:0}]}),null);
  assert.equal(validChartSettings({...defaultChart(),studies:[{id:'macd',fast:26,slow:12,signal:9}]}),null);
  for(const candle of heikinAshi(bars))assert.ok(candle.low<=Math.min(candle.open,candle.close)&&candle.high>=Math.max(candle.open,candle.close));
});

import { strategies,describeRule,describeSetup,evaluateStrategy,strategyChartSettings } from '../src/data/strategies.js';
import { portfolioGeometry } from '../src/data/portfolio-chart.js';
test('each of the 30 strategy rules evaluates historical candles and applies a valid chart preset',()=>{
  assert.equal(strategies.length,30);
  for(const s of strategies){
    assert.ok(describeRule(s.entry).length>4&&describeRule(s.exit).length>4);
    assert.ok(describeSetup(s).length>3);
    assert.ok(validChartSettings(strategyChartSettings(s)),s.id);
    const result=evaluateStrategy(s,bars,{interval:s.interval,hasVolume:true});
    assert.ok(result.observations>0,s.id);
    assert.equal(result.latest.time,bars.at(-2).time,s.id);
    assert.ok(result.entries<=result.observations&&result.exits<=result.observations);
  }
  assert.equal(evaluateStrategy(strategies.find(s=>s.id==='vwap-reclaim'),bars,{interval:'1d',hasVolume:false}).observations,0);
});
test('portfolio geometry plots real timestamps and includes initial balance even for flat observations',()=>{
  const geometry=portfolioGeometry([{time:1,total:1000},{time:2,total:999},{time:10,total:998}]);
  assert.ok(geometry.coordinates[1].x<geometry.coordinates[2].x);
  assert.ok(geometry.coordinates.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
  assert.equal(geometry.negative,true);
});
