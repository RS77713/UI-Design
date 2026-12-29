import React,{useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,TextInput,Pressable,StyleSheet} from 'react-native';
import {defaultLab,normalizeLab,validLab,strategyLab} from '../data/strategy-lab';
import {findStrategy,describeSetup,describeRule,searchStrategies} from '../data/strategies';
import {ranges} from '../data/charts';
import {Plot} from './AnalysisChart';
import {InfoLabel} from './InfoButton';
import {PrimaryButton,commonStyles} from './Common';
import {colors} from '../theme';

const fmt=n=>'$'+n.toFixed(2);
const pct=n=>n===null?'—':(n>0?'+':'')+n.toFixed(2)+'%';
const fieldNames={ticker:'Ticker',capital:'Starting capital (USD)',allocation:'Capital per position (%)',commission:'Fixed fee (USD)',commissionPercent:'Commission (%)'};
function Chip({label,active,onPress,disabled}){
  return <Pressable accessibilityRole="button" accessibilityState={{selected:!!active,disabled:!!disabled}} disabled={disabled} onPress={onPress} style={[styles.chip,active&&styles.active,disabled&&{opacity:.55}]}><Text style={styles.text}>{label}</Text></Pressable>;
}
const formFrom=s=>Object.fromEntries(Object.keys(fieldNames).map(key=>[key,String(s[key])]));
export default function StrategyCalculator({request,preview}){
  const [settings,setSettings]=useState(defaultLab),[fields,setFields]=useState(()=>formFrom(defaultLab())),[query,setQuery]=useState(''),[data,setData]=useState(null),[status,setStatus]=useState('Loading calculator…'),[saveStatus,setSaveStatus]=useState(''),[ready,setReady]=useState(false),[selected,setSelected]=useState(null);
  const api=useRef(request),saveChain=useRef(Promise.resolve()),cache=useRef(null);api.current=request;
  const matches=searchStrategies(query);
  useEffect(()=>{let alive=true;api.current('strategy-lab/preferences').then(value=>{if(alive){const saved=normalizeLab(value);setSettings(saved);setFields(formFrom(saved));}}).catch(e=>{if(alive)setSaveStatus(e.message);}).finally(()=>{if(alive)setReady(true);});return()=>{alive=false;};},[]);
  const key=settings.ticker+'/'+settings.range+'/'+settings.interval;
  useEffect(()=>{
    if(!ready)return;let alive=true,busy=false;
    const load=async(force=false)=>{if(busy)return;busy=true;try{
      if(!force&&cache.current?.key===key&&Date.now()-cache.current.time<60000){if(alive)setData(cache.current.data);return;}
      if(alive)setStatus('Loading historical candles…');
      const history=await api.current('chart/history/'+encodeURIComponent('MKT:'+settings.ticker)+'?range='+settings.range+'&interval='+settings.interval);
      cache.current={key,time:Date.now(),data:history};
      if(alive){setData(history);setSelected(null);setStatus(history.source+' · '+history.bars.length+' candles · '+new Date(history.checkedAt).toLocaleTimeString());}
    }catch(error){if(alive)setStatus(error.message);}finally{busy=false;}};
    setData(null);load();const timer=setInterval(()=>load(true),60000);return()=>{alive=false;clearInterval(timer);};
  },[key,ready]);
  function save(next){
    const checked=validLab(next);
    if(!checked){setStatus('Review the ticker, selected strategies and simulation values.');return;}
    setSettings(checked);setFields(formFrom(checked));setSaveStatus('Saving…');
    saveChain.current=saveChain.current.catch(()=>{}).then(()=>api.current('strategy-lab/preferences',checked)).then(()=>setSaveStatus('Saved to your account.')).catch(e=>setSaveStatus(e.message));
  }
  function values(){return {...settings,...Object.fromEntries(Object.keys(fieldNames).map(key=>[key,key==='ticker'?fields[key].trim().toUpperCase():fields[key].trim()?Number(fields[key]):NaN]))};}
  function choose(ids,preset,ticker){
    if(!ready||!ids.length||ids.length>5||new Set(ids).size!==ids.length)return;
    let next={...values(),strategies:ids};
    if(ticker)next.ticker=ticker;
    if(preset&&ids.length===1){next.range=preset.range;next.interval=preset.interval;}
    if(ids.includes('vwap-reclaim')&&!['1m','5m','15m','30m','1h'].includes(next.interval)){next.range='5D';next.interval='15m';}
    save(next);
  }
  useEffect(()=>{if(preview&&ready){const preset=findStrategy(preview.id);if(preset)choose([preset.id],preset,preview.ticker);}},[preview,ready]);
  useEffect(()=>{if(query.trim().length<3||matches.length!==1||!ready||settings.strategies.includes(matches[0].id)||settings.strategies.length>=5)return;const timer=setTimeout(()=>choose([...settings.strategies,matches[0].id],matches[0]),350);return()=>clearTimeout(timer);},[query,ready,settings.strategies.join(',')]);
  const result=useMemo(()=>data?strategyLab(data.bars,settings,{hasVolume:data.hasVolume}):null,[data,settings]);
  const bars=data?.bars||[],visible=bars.slice(-160),candle=visible.find(b=>b.time===selected)||visible.at(-1),combined=result?.combined;
  function select(step){const i=visible.findIndex(b=>b.time===candle?.time);setSelected(visible[Math.max(0,Math.min(visible.length-1,i+step))]?.time);}
  return <View style={[commonStyles.card,styles.container]}>
    <InfoLabel id="strategyLab" style={styles.title}>Strategy calculator</InfoLabel><Text style={styles.copy}>Preview indicators on the same stock, combine up to five strategies and simulate historical results.</Text>
    <TextInput style={styles.input} accessibilityLabel="Find a strategy" placeholder="Search VWAP, RSI or MACD" placeholderTextColor={colors.textMuted} value={query} onChangeText={setQuery}/>
    <View style={styles.row}>{settings.strategies.map(id=><Chip key={id} active label={findStrategy(id).name+' ×'} disabled={settings.strategies.length===1} onPress={()=>choose(settings.strategies.filter(s=>s!==id))}/>)}</View>
    {matches.slice(0,6).map(item=><View key={item.id} style={styles.searchRow}><Text style={[styles.copy,{flex:1}]}>{item.name}</Text><Chip label="Preview" onPress={()=>choose([item.id],item)}/><Chip label={settings.strategies.includes(item.id)?'Selected':'+ Add'} disabled={settings.strategies.includes(item.id)||settings.strategies.length>=5} onPress={()=>choose([...settings.strategies,item.id],item)}/></View>)}
    {Object.entries(fieldNames).map(([field,label])=><View key={field}><Text style={styles.copy}>{label}</Text><TextInput style={styles.input} accessibilityLabel={label} autoCapitalize={field==='ticker'?'characters':'none'} keyboardType={field==='ticker'?'default':'decimal-pad'} value={fields[field]} onChangeText={value=>setFields(old=>({...old,[field]:value}))}/></View>)}
    <Text style={styles.heading}>Range and interval</Text><View style={styles.row}>{Object.keys(ranges).map(range=><Chip key={range} label={range} active={settings.range===range} onPress={()=>save({...values(),range,interval:ranges[range].intervals.includes(settings.interval)?settings.interval:ranges[range].preferred})}/>)}</View><View style={styles.row}>{ranges[settings.range].intervals.map(interval=><Chip key={interval} label={interval} active={settings.interval===interval} onPress={()=>save({...values(),interval})}/>)}</View>
    <Text style={styles.heading}>Entry conditions</Text><View style={styles.row}>{['all','any'].map(mode=><Chip key={mode} label={mode==='all'?'All (AND)':'Any (OR)'} active={settings.entryMode===mode} onPress={()=>save({...values(),entryMode:mode})}/>)}</View>
    <Text style={styles.heading}>Exit conditions</Text><View style={styles.row}>{['all','any'].map(mode=><Chip key={mode} label={mode==='all'?'All (AND)':'Any (OR)'} active={settings.exitMode===mode} onPress={()=>save({...values(),exitMode:mode})}/>)}</View>
    <PrimaryButton label="Run simulation" disabled={!ready} onPress={()=>save(values())}/><PrimaryButton secondary label="Reset calculator" onPress={()=>save(defaultLab())}/><Text accessibilityLiveRegion="polite" style={styles.copy}>{saveStatus}</Text>
    <Text style={styles.title}>{settings.ticker} · Strategy chart preview</Text><Text accessibilityLiveRegion="polite" style={styles.copy}>{status}</Text>
    {result&&<>{settings.strategies.map(id=>{const s=findStrategy(id);return <View key={id} style={styles.rule}><Text style={styles.heading}>{s.name}</Text><Text style={styles.copy}>{describeSetup(s)}</Text><Text style={styles.copy}>Entry · {describeRule(s.entry)}</Text><Text style={styles.copy}>Exit · {describeRule(s.exit)}</Text></View>;})}
      {candle&&<Text style={styles.copy}>{new Date(candle.time*1000).toLocaleString()} · O {fmt(candle.open)} H {fmt(candle.high)} L {fmt(candle.low)} C {fmt(candle.close)}</Text>}
      <Plot bars={visible} series={result.overlays.filter(s=>s.available&&s.pane==='price').flatMap(s=>s.series)} markers={result.signals.filter(s=>s.entry||s.exit)} style="candles" grid height={280} onSelect={select} selected={candle?.time}/>
      {result.overlays.map((study,index)=>study.available&&study.pane==='lower'?<View key={index}><Text style={styles.heading}>{study.label}</Text><Plot bars={visible} series={study.series} levels={study.levels.map(price=>({price,label:''}))} grid height={140}/></View>:!study.available?<Text key={index} style={styles.copy}>{study.label} · {study.reason}</Text>:<Text key={index} style={styles.copy}>{study.label}</Text>)}
      {!result.available?<Text style={styles.copy}>Insufficient comparable candles. Select a compatible time frame.</Text>:<><Text style={styles.title}>Simulation results</Text><View style={styles.metricGrid}>{[['Ending value',fmt(combined.ending)],['Net result',fmt(combined.profit)+' ('+pct(combined.returnPercent)+')'],['Closed trades',combined.closed],['Win rate',pct(combined.winRate)],['Fees',fmt(combined.fees)],['Drawdown',combined.maxDrawdown.toFixed(2)+'%']].map(([label,value])=><View key={label} style={styles.metric}><Text style={styles.copy}>{label}</Text><Text style={styles.heading}>{value}</Text></View>)}</View>
        <Text style={styles.heading}>Compare strategies</Text>{[{name:'Combined',...combined},...result.comparisons].map((r,i)=><View key={i} style={styles.rule}><Text style={styles.heading}>{r.name}</Text><Text style={styles.copy}>{r.observations} evaluated candles · {r.entries} entry triggers · {r.closed} closed trades · {fmt(r.profit)} ({pct(r.returnPercent)})</Text></View>)}
        <Text style={styles.copy}>Historical practice orders use the following candle open, whole shares and entered commissions. Blue and amber triangles mark entry and exit conditions. Open positions are valued at the last completed candle.</Text></>}
    </>}
  </View>;
}
const styles=StyleSheet.create({container:{gap:10},title:{color:colors.text,fontWeight:'800',fontSize:18},heading:{color:colors.text,fontSize:13,fontWeight:'800'},copy:{color:colors.textMuted,fontSize:12,lineHeight:19},text:{color:colors.text,fontSize:12,fontWeight:'700'},input:{padding:11,color:colors.text,borderColor:colors.borderStrong,borderWidth:1,borderRadius:10},row:{flexDirection:'row',flexWrap:'wrap',gap:6},chip:{minHeight:40,justifyContent:'center',paddingHorizontal:9,borderColor:colors.borderStrong,borderWidth:1,borderRadius:9},active:{backgroundColor:'#38557b'},searchRow:{flexDirection:'row',alignItems:'center',gap:5},rule:{borderColor:colors.border,borderWidth:1,padding:8,borderRadius:8},metricGrid:{flexDirection:'row',flexWrap:'wrap',gap:8},metric:{flexGrow:1,minWidth:'45%',borderColor:colors.border,borderWidth:1,padding:8,borderRadius:8}});
