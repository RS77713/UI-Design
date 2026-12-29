import React, { useEffect,useMemo,useRef,useState } from 'react';
import { View,Text,Pressable,TextInput,ScrollView,StyleSheet } from 'react-native';
import Svg,{G,Line,Polyline,Rect,Circle,Polygon,Text as SvgText} from 'react-native-svg';
import { ranges,chartStyles,studyDefs,newStudy,defaultChart,normalizeChartSettings,validChartSettings,calculateStudies,heikinAshi,gainColor,lossColor } from '../data/charts';
import { colors } from '../theme';
import { InfoButton, InfoLabel } from './InfoButton';

const format=n=>Number.isFinite(n)?n.toFixed(2):'—';
function Chip({label,active,onPress}){return <Pressable accessibilityRole="button" accessibilityState={{selected:!!active}} onPress={onPress} style={[styles.chip,active&&styles.selected]}><Text style={[styles.label,active&&styles.selectedText]}>{label}</Text></Pressable>;}
function Plot({bars,series=[],levels=[],style,grid,scale='normal',height=210,onSelect,selected}){
  const w=340,h=height,left=8,right=282,top=12,bottom=h-23;
  const times=bars.map(b=>b.time),timeIndex=new Map(times.map((time,i)=>[time,i]));
  const x=i=>left+(right-left)*(i+.5)/Math.max(1,bars.length);
  const primary=Boolean(style),basis=bars[0]?.close||1;
  const transform=v=>scale==='log'&&v>0?Math.log(v):scale==='percent'?(v/basis-1)*100:v;
  const values=[...(primary?bars.flatMap(b=>[b.high,b.low]):[]),...series.flatMap(s=>s.data.filter(p=>timeIndex.has(p.time)).map(p=>p.value)),...levels.map(l=>l.price)];
  if(!values.length)return null;
  const scaled=values.map(transform).filter(Number.isFinite),min=Math.min(...scaled),max=Math.max(...scaled),spread=max-min||1;
  const y=v=>bottom-(bottom-top)*(transform(v)-min+spread*.05)/(spread*1.1);
  const width=Math.max(1,Math.min(8,(right-left)/bars.length*.66));
  const path=points=>points.filter(p=>timeIndex.has(p.time)).map(p=>x(timeIndex.get(p.time))+','+y(p.value)).join(' ');
  return <View style={styles.plot}><Svg width="100%" height={h} viewBox={'0 0 '+w+' '+h} accessibilityLabel={primary?'Historical price chart':'Technical indicator plot'}>
    {[0,1,2,3].map(i=>{const val=min+(max-min)*i/3,yPos=bottom-(bottom-top)*(i/3+.05)/1.1;return <G key={i}>{grid&&<Line x1={left} y1={yPos} x2={right} y2={yPos} stroke="#303744"/>}<SvgText x={right+4} y={yPos+4} fontSize={9} fill={colors.textMuted}>{format(scale==='log'?Math.exp(val):val)}{scale==='percent'?'%':''}</SvgText></G>;})}
    {primary&&['candles','heikin','bars'].includes(style)&&bars.map((b,i)=>{const xx=x(i),color=b.close>=b.open?gainColor:lossColor;return <G key={b.time}><Line x1={xx} y1={y(b.high)} x2={xx} y2={y(b.low)} stroke={color}/>{style==='bars'?<G><Line x1={xx-width/2} x2={xx} y1={y(b.open)} y2={y(b.open)} stroke={color}/><Line x1={xx} x2={xx+width/2} y1={y(b.close)} y2={y(b.close)} stroke={color}/></G>:<Rect x={xx-width/2} y={Math.min(y(b.open),y(b.close))} width={width} height={Math.max(1,Math.abs(y(b.close)-y(b.open)))} fill={color}/>}</G>;})}
    {primary&&['line','area'].includes(style)&&<G>{style==='area'&&<Polygon points={path(bars.map(b=>({time:b.time,value:b.close})))+' '+x(bars.length-1)+','+bottom+' '+x(0)+','+bottom} fill="#568bc444"/>}<Polyline points={path(bars.map(b=>({time:b.time,value:b.close})))} stroke={colors.primary} fill="none" strokeWidth={1.6}/></G>}
    {series.map((s,i)=><G key={i}>{s.type==='histogram'?s.data.filter(p=>timeIndex.has(p.time)).map(p=><Rect key={p.time} x={x(timeIndex.get(p.time))-width/2} y={Math.min(y(p.value),y(Math.max(min,Math.min(max,0))))} width={width} height={Math.max(1,Math.abs(y(p.value)-y(Math.max(min,Math.min(max,0)))))} fill={p.color||s.color}/>):s.type==='dots'?s.data.filter(p=>timeIndex.has(p.time)).map(p=><Circle key={p.time} cx={x(timeIndex.get(p.time))} cy={y(p.value)} r={2} fill={s.color}/>):<Polyline points={path(s.data)} fill="none" stroke={s.color} strokeWidth={1.4}/>}</G>)}
    {levels.map((l,i)=><G key={i}><Line x1={left} x2={right} y1={y(l.price)} y2={y(l.price)} stroke="#f4bd69" strokeDasharray="4 3"/><SvgText x={left+4} y={y(l.price)-3} fontSize={10} fill="#f4bd69">{l.label||format(l.price)}</SvgText></G>)}
    {selected&&timeIndex.has(selected)&&<Line x1={x(timeIndex.get(selected))} x2={x(timeIndex.get(selected))} y1={top} y2={bottom} stroke="#a8bacd" strokeDasharray="4 4"/>}
    {bars.length>0&&<G><SvgText x={left} y={h-5} fill={colors.textMuted} fontSize={9}>{new Date(bars[0].time*1000).toLocaleDateString()}</SvgText><SvgText x={right-60} y={h-5} fill={colors.textMuted} fontSize={9}>{new Date(bars.at(-1).time*1000).toLocaleDateString()}</SvgText></G>}
  </Svg>{onSelect&&<View style={styles.plotNav}><Chip label="Previous candle" onPress={()=>onSelect(-1)}/><Chip label="Next candle" onPress={()=>onSelect(1)}/></View>}</View>;
}

export default function AnalysisChart({stock,request}){
  const [settings,setSettings]=useState(defaultChart),[data,setData]=useState(null),[levels,setLevels]=useState([]),[status,setStatus]=useState('Loading chart settings…'),[saveStatus,setSaveStatus]=useState(''),[ready,setReady]=useState(false),[showStudies,setShowStudies]=useState(false),[showLevels,setShowLevels]=useState(false),[price,setPrice]=useState(''),[label,setLabel]=useState(''),[count,setCount]=useState(90),[offset,setOffset]=useState(0),[selected,setSelected]=useState(null);
  const saves=useRef(Promise.resolve()),requestRef=useRef(request);requestRef.current=request;
  const symbol=encodeURIComponent(stock.symbol);
  useEffect(()=>{let alive=true;Promise.all([requestRef.current('preferences'),requestRef.current('levels/'+symbol)]).then(([preferences,stored])=>{if(alive){setSettings(normalizeChartSettings(preferences));setLevels(stored);}}).catch(e=>{if(alive)setSaveStatus(e.message);}).finally(()=>{if(alive)setReady(true);});return()=>{alive=false;};},[symbol]);
  useEffect(()=>{if(!ready)return;let alive=true,busy=false;
    const load=async()=>{if(busy)return;busy=true;try{const result=await requestRef.current('history/'+symbol+'?range='+settings.range+'&interval='+settings.interval);if(alive){setData(result);setStatus(result.source+' · '+result.bars.length+' candles · '+new Date(result.checkedAt).toLocaleTimeString());}}catch(e){if(alive)setStatus(e.message);}finally{busy=false;}};
    setData(null);setStatus('Loading chart history…');setOffset(0);setSelected(null);load();const timer=setInterval(load,60000);return()=>{alive=false;clearInterval(timer);};
  },[symbol,ready,settings.range,settings.interval]);
  function save(path,value){setSaveStatus('Saving…');saves.current=saves.current.catch(()=>{}).then(()=>requestRef.current(path,value)).then(()=>setSaveStatus('Saved to your account.')).catch(e=>setSaveStatus('Unable to save: '+e.message));}
  function change(next){const valid=validChartSettings(next);if(!valid){setSaveStatus('Choose valid parameters. Fast length must be smaller than slow length.');return;}setSettings(valid);save('preferences',valid);}
  function storeLevels(next){setLevels(next);save('levels/'+symbol,{levels:next});}
  const allBars=data?.bars||[],end=Math.max(1,allBars.length-offset),shown=allBars.slice(Math.max(0,end-count),end);
  const studies=useMemo(()=>allBars.length?calculateStudies(allBars,settings,{intraday:['1m','5m','15m','30m','1h'].includes(settings.interval),hasVolume:data?.hasVolume===true}):[],[data,settings]);
  const candle=shown.find(b=>b.time===selected)||shown.at(-1);
  function select(step){const i=shown.findIndex(b=>b.time===(candle?.time));setSelected(shown[Math.max(0,Math.min(shown.length-1,i+step))]?.time);}
  if(!ready)return <Text style={styles.copy}>{status}</Text>;
  return <View style={styles.panel}>
    <InfoLabel id="chart" style={styles.title}>Price analysis</InfoLabel>
    <InfoLabel id="chartRange" style={styles.copy}>Range / interval</InfoLabel><View style={styles.row}>{Object.keys(ranges).map(range=><Chip key={range} label={range} active={settings.range===range} onPress={()=>change({...settings,range,interval:ranges[range].intervals.includes(settings.interval)?settings.interval:ranges[range].preferred})}/>)}</View>
    <View style={styles.row}>{ranges[settings.range].intervals.map(interval=><Chip key={interval} label={interval} active={settings.interval===interval} onPress={()=>change({...settings,interval})}/>)}</View>
    <InfoLabel id="chartTypes" style={styles.copy}>Chart type</InfoLabel><View style={styles.row}>{chartStyles.map(([style,name])=><Chip key={style} label={name} active={settings.style===style} onPress={()=>change({...settings,style})}/>)}</View>
    <InfoLabel id="chartScale" style={styles.copy}>Price scale</InfoLabel><View style={styles.row}>{['normal','log','percent'].map(scale=><Chip key={scale} label={scale==='normal'?'Linear':scale==='log'?'Log':'Percent'} active={settings.scale===scale} onPress={()=>change({...settings,scale})}/>)}<Chip label="Grid" active={settings.grid} onPress={()=>change({...settings,grid:!settings.grid})}/></View>
    <View style={styles.row}><Chip label="Zoom in" onPress={()=>setCount(n=>Math.max(10,Math.floor(n*.7)))}/><Chip label="Zoom out" onPress={()=>setCount(n=>Math.max(10,Math.min(allBars.length,Math.ceil(n*1.5))))}/><Chip label="Earlier" onPress={()=>setOffset(n=>Math.min(Math.max(0,allBars.length-10),n+Math.floor(count/2)))}/><Chip label="Latest" onPress={()=>{setOffset(0);setSelected(null);}}/></View>
    {candle&&<Text style={styles.copy}>{new Date(candle.time*1000).toLocaleString()} · O {format(candle.open)} H {format(candle.high)} L {format(candle.low)} C {format(candle.close)}{candle.volume!==null?' · Volume '+candle.volume:''}</Text>}
    {shown.length>0&&<Plot bars={settings.style==='heikin'?heikinAshi(allBars).slice(Math.max(0,end-count),end):shown} series={studies.filter(s=>s.available&&s.pane==='price').flatMap(s=>s.series)} levels={levels} style={settings.style} grid={settings.grid} scale={settings.scale} onSelect={select} selected={candle?.time}/>}
    {studies.map(s=>s.available&&s.pane==='lower'?<View key={s.id}><InfoLabel id={'study:'+s.id} style={styles.copy}>{s.label}</InfoLabel><Plot bars={shown} series={s.series} levels={s.levels.map(price=>({price,label:''}))} grid={settings.grid} height={125}/></View>:!s.available?<Text key={s.id} style={styles.copy}>{s.label}: {s.reason}</Text>:null)}
    <Text accessibilityLiveRegion="polite" style={styles.copy}>{status}</Text><Text accessibilityLiveRegion="polite" style={styles.copy}>{saveStatus}</Text>
    <View style={styles.row}><Chip label="Indicators" active={showStudies} onPress={()=>setShowStudies(v=>!v)}/><InfoButton id="chartStudies"/><Chip label="Price levels" active={showLevels} onPress={()=>setShowLevels(v=>!v)}/><InfoButton id="chartLevels"/></View>
    {showStudies&&Object.entries(studyDefs).map(([id,def])=>{const study=settings.studies.find(s=>s.id===id);return <View key={id} style={styles.study}><View style={styles.row}><Chip label={def.label} active={!!study} onPress={()=>change({...settings,studies:study?settings.studies.filter(s=>s.id!==id):[...settings.studies,newStudy(id)]})}/><InfoButton id={'study:'+id}/></View>{study&&def.params.map(p=><View key={p.key} style={styles.row}><Text style={styles.copy}>{p.label}: {study[p.key]}</Text><Chip label="−" onPress={()=>change({...settings,studies:settings.studies.map(s=>s.id===id?{...s,[p.key]:Number((s[p.key]-p.step).toFixed(4))}:s)})}/><Chip label="+" onPress={()=>change({...settings,studies:settings.studies.map(s=>s.id===id?{...s,[p.key]:Number((s[p.key]+p.step).toFixed(4))}:s)})}/></View>)}</View>;})}
    {showLevels&&<View style={styles.study}><TextInput style={styles.input} placeholder="Price (USD)" placeholderTextColor={colors.textMuted} keyboardType="decimal-pad" value={price} onChangeText={setPrice}/><TextInput style={styles.input} placeholder="Label" placeholderTextColor={colors.textMuted} value={label} maxLength={40} onChangeText={setLabel}/><Chip label="Add level" onPress={()=>{const number=Number(price);if(number>=.0001&&number<=1000000&&levels.length<20){storeLevels([...levels,{price:number,label}]);setPrice('');setLabel('');}else setSaveStatus('Enter a valid price; up to 20 levels.');}}/>{levels.map((l,i)=><View key={i} style={styles.row}><Text style={styles.copy}>{l.label} $ {format(l.price)}</Text><Chip label="Remove" onPress={()=>storeLevels(levels.filter((_,index)=>index!==i))}/></View>)}</View>}
    <View style={styles.row}><Chip label="Clear chart" onPress={()=>{storeLevels([]);change({...settings,studies:[]});}}/><Chip label="Reset layout" onPress={()=>{storeLevels([]);change(defaultChart());}}/><InfoButton id="chartClear"/></View>
  </View>;
}
const styles=StyleSheet.create({panel:{gap:9},row:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:5},chip:{minHeight:40,justifyContent:'center',paddingHorizontal:10,borderWidth:1,borderColor:colors.borderStrong,borderRadius:10},selected:{backgroundColor:colors.primary,borderColor:colors.primary},label:{color:colors.text,fontSize:12,fontWeight:'700'},selectedText:{color:colors.ink},title:{color:colors.text,fontSize:17,fontWeight:'800'},copy:{color:colors.textMuted,fontSize:12,lineHeight:19},plot:{backgroundColor:'#13161b',borderWidth:1,borderColor:colors.border,borderRadius:10,overflow:'hidden'},plotNav:{flexDirection:'row',justifyContent:'space-between',padding:5},study:{borderBottomWidth:1,borderColor:colors.border,paddingVertical:5,gap:5},input:{color:colors.text,borderWidth:1,borderColor:colors.borderStrong,borderRadius:8,padding:10}});
