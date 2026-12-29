import React,{useEffect,useMemo,useRef,useState} from 'react';
import {View,Text,Pressable,StyleSheet,useWindowDimensions} from 'react-native';
import Svg,{Circle,Defs,LinearGradient,Line,Path,Stop,Text as SvgText} from 'react-native-svg';
import {portfolioGeometry,portfolioMoney} from '../data/portfolio-chart';
import { InfoLabel } from './InfoButton';
import {colors} from '../theme';
export default function PortfolioHistory({onHistory}){
  const [range,setRange]=useState('1W'),[points,setPoints]=useState([]),[status,setStatus]=useState('Loading account history…');
  const request=useRef(onHistory);request.current=onHistory;
  const {width}=useWindowDimensions(),plotWidth=Math.max(270,Math.min(width-72,660));
  useEffect(()=>{
    let alive=true,busy=false;
    const load=async()=>{if(busy)return;busy=true;try{const data=await request.current(range);if(alive){setPoints(data.points);setStatus(data.points.length+' recorded values · Values update while the app is in use.');}}catch(e){if(alive)setStatus('Could not refresh portfolio history.');}finally{busy=false;}};
    load();const timer=setInterval(load,60000);return()=>{alive=false;clearInterval(timer);};
  },[range]);
  const g=useMemo(()=>portfolioGeometry(points,plotWidth,200),[points,plotWidth]);
  const color=g?.negative?colors.negative:colors.primary;
  const coords=g?.coordinates||[],last=coords.at(-1),path=coords.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' ');
  return <View style={styles.container}><InfoLabel id="portfolioHistory" style={styles.title}>Portfolio performance</InfoLabel>
    <View style={styles.row}>{['1D','1W','1M','ALL'].map(item=><Pressable key={item} accessibilityRole="button" accessibilityState={{selected:item===range}} style={[styles.chip,item===range&&styles.active]} onPress={()=>setRange(item)}><Text style={styles.text}>{item}</Text></Pressable>)}</View>
    {g&&<Svg width="100%" height={200} viewBox={'0 0 '+plotWidth+' 200'} accessibilityLabel={'Recorded portfolio value '+portfolioMoney(last.point.total)}>
      <Defs><LinearGradient id="portfolio-area" x1="0" x2="0" y1="0" y2="1"><Stop offset="0" stopColor={color} stopOpacity=".35"/><Stop offset="1" stopColor={color} stopOpacity=".02"/></LinearGradient></Defs>
      {g.ticks.map((tick,i)=><React.Fragment key={i}><Line x1={g.left} x2={g.right} y1={tick.y} y2={tick.y} stroke="#48546a"/><SvgText x={g.right+5} y={tick.y+4} fill={colors.textMuted} fontSize={10}>{portfolioMoney(tick.value)}</SvgText></React.Fragment>)}
      <Line x1={g.left} x2={g.right} y1={g.baseline} y2={g.baseline} stroke="#9aacc2" strokeDasharray="4 5"/>
      {coords.length>1&&<><Path d={path+' L'+last.x+' '+g.bottom+' L'+coords[0].x+' '+g.bottom+' Z'} fill="url(#portfolio-area)"/><Path d={path} fill="none" stroke={color} strokeWidth={2.5}/></>}
      <Circle cx={last.x} cy={last.y} r={4.5} fill={color}/><SvgText x={g.left} y={191} fontSize={10} fill={colors.textMuted}>{new Date(points[0].time).toLocaleDateString()}</SvgText>
      {coords.length>1&&<SvgText x={g.right} y={191} textAnchor="end" fontSize={10} fill={colors.textMuted}>{new Date(points.at(-1).time).toLocaleDateString()}</SvgText>}
    </Svg>}
    <Text style={styles.copy} accessibilityLiveRegion="polite">{status}</Text>{last&&<Text style={styles.copy}>{portfolioMoney(last.point.total)} · {new Date(last.point.time).toLocaleString()}{last.point.stale?' · Last saved quotes':''}</Text>}
  </View>;
}
const styles=StyleSheet.create({container:{gap:8,marginTop:16},title:{color:colors.text,fontWeight:'800',fontSize:16},row:{flexDirection:'row',gap:6,flexWrap:'wrap'},chip:{paddingHorizontal:12,minHeight:40,justifyContent:'center',borderRadius:9,borderColor:colors.borderStrong,borderWidth:1},active:{backgroundColor:'#38557b'},text:{color:colors.text,fontWeight:'700'},copy:{color:colors.textMuted,fontSize:12,lineHeight:17}});
