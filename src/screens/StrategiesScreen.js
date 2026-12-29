import React,{useState,useRef} from 'react';
import { ScrollView, Text, View, TextInput, Pressable, StyleSheet } from 'react-native';
import { PageHeader, PrimaryButton, commonStyles } from '../components/Common';
import { strategies,categories,describeRule,describeSetup } from '../data/strategies';
import StrategyCalculator from '../components/StrategyCalculator';
import { colors } from '../theme';
export default function StrategiesScreen({onOpenStock,onBack,request}){
  const [query,setQuery]=useState(''),[category,setCategory]=useState(''),[expanded,setExpanded]=useState({}),[ticker,setTicker]=useState('AMD');
  const [preview,setPreview]=useState(null);const scroll=useRef(null);
  const validTicker=/^[A-Z0-9][A-Z0-9.-]{0,15}$/.test(ticker.trim().toUpperCase());
  const rows=strategies.filter(s=>(!category||s.category===category)&&[s.name,s.description,describeSetup(s)].join(' ').toLowerCase().includes(query.toLowerCase()));
  return <ScrollView ref={scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <PageHeader eyebrow="LEARNING CENTRE" title="Trading strategies" copy="30 practice strategies with chart rules, examples and limitations."/>
    <PrimaryButton secondary label="Back to dashboard" onPress={onBack}/>
    <StrategyCalculator request={request} preview={preview}/>
    <TextInput accessibilityLabel="Search strategies" style={styles.input} placeholder="Search strategies" placeholderTextColor={colors.textMuted} value={query} onChangeText={setQuery}/>
    <Text style={styles.copy}>Practice stock ticker (supported US listing)</Text><TextInput accessibilityLabel="Practice stock ticker" style={styles.input} autoCapitalize="characters" maxLength={16} value={ticker} onChangeText={setTicker}/>
    <View style={styles.row}>{['',...categories].map(c=><Pressable key={c} accessibilityRole="button" accessibilityState={{selected:c===category}} onPress={()=>setCategory(c)} style={[styles.chip,c===category&&styles.selected]}><Text style={styles.text}>{c||'All'}</Text></Pressable>)}</View>
    <Text style={styles.copy}>{rows.length} strategies</Text>
    {rows.map(s=><View key={s.id} style={commonStyles.card}>
      <Text style={styles.meta}>{s.category} · {s.level}</Text><Text style={styles.title}>{s.name}</Text><Text style={styles.copy}>{s.description}</Text>
      <Text style={styles.heading}>Indicators and settings</Text><Text style={styles.copy}>{describeSetup(s)} · {s.range} / {s.interval}</Text>
      <Text style={styles.heading}>Entry function</Text><Text style={styles.rule}>{describeRule(s.entry)}</Text><Text style={styles.heading}>Exit function</Text><Text style={styles.rule}>{describeRule(s.exit)}</Text>
      <PrimaryButton secondary label={expanded[s.id]?'Hide example':'Example and limitations'} onPress={()=>setExpanded(old=>({...old,[s.id]:!old[s.id]}))}/>
      {expanded[s.id]&&<><Text style={styles.copy}>{s.example}</Text><Text style={styles.copy}>{s.limitations}</Text></>}
      <PrimaryButton secondary label="Preview in calculator" disabled={!validTicker} onPress={()=>{setPreview({id:s.id,ticker:ticker.trim().toUpperCase()});scroll.current?.scrollTo({y:0,animated:true});}}/>
      <PrimaryButton label={validTicker?'Try on '+ticker.trim().toUpperCase()+' chart':'Choose a valid ticker'} disabled={!validTicker} onPress={()=>onOpenStock('MKT:'+ticker.trim().toUpperCase(),s.id)}/>
    </View>)}
    <Text style={styles.copy}>Rules are historical practice exercises, using simulated money. They do not predict returns.</Text>
  </ScrollView>;
}
const styles=StyleSheet.create({content:{gap:12,paddingBottom:110},row:{flexDirection:'row',gap:6,flexWrap:'wrap'},chip:{borderWidth:1,borderColor:colors.borderStrong,borderRadius:10,padding:9,minHeight:40,justifyContent:'center'},selected:{backgroundColor:'#375177'},input:{padding:12,borderRadius:10,borderWidth:1,borderColor:colors.borderStrong,color:colors.text},title:{fontSize:20,fontWeight:'800',color:colors.text,marginBottom:8},heading:{fontWeight:'800',color:colors.text,fontSize:13,marginTop:9},rule:{backgroundColor:'#283243',padding:10,borderRadius:8,color:colors.text,fontSize:13,marginVertical:5},text:{color:colors.text},copy:{color:colors.textMuted,fontSize:13,lineHeight:20,marginVertical:6},meta:{color:colors.blue,fontWeight:'700',fontSize:12}});
