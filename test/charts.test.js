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
