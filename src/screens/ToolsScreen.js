import React, { useState } from 'react';
import { ScrollView, Text, TextInput, View, StyleSheet } from 'react-native';
import { PrimaryButton, commonStyles } from '../components/Common';
import {InfoLabel} from '../components/InfoButton';
import { priceScenario, splitScenario } from '../data/trading';
import { demoInstruments,findStock,categoryOf } from '../data/marketData';
import { colors } from '../theme';

export default function ToolsScreen({onBack,profile}) {
  const [company,setCompany]=useState('NVDA');
  const [quantity,setQuantity]=useState('2');
  const [future,setFuture]=useState('140');
  const [price,setPrice]=useState('100');
  const [held,setHeld]=useState('4');
  const [oldShares,setOldShares]=useState('1');
  const [newShares,setNewShares]=useState('2');
  const [profit,setProfit]=useState('');
  const [split,setSplit]=useState('');
  const field=(label,value,update)=> <View><Text style={styles.label}>{label}</Text><TextInput style={styles.input} accessibilityLabel={label} value={value} onChangeText={update} keyboardType="decimal-pad"/></View>;
  return <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <PrimaryButton secondary label="Back to Discover" onPress={onBack}/>
    <View style={commonStyles.card}><InfoLabel id="calculator" style={styles.title}>Profit and loss scenario</InfoLabel><Text style={styles.label}>Uses your broker profile for commission and leverage.</Text>
      <View style={styles.companies}>{demoInstruments.map(s=><PrimaryButton key={s.symbol} label={s.symbol} secondary={company!==s.symbol} onPress={()=>setCompany(s.symbol)}/>)}</View>
      {field('Shares',quantity,setQuantity)}{field('Future selling price (USD)',future,setFuture)}
      <PrimaryButton label="Calculate profit or loss" onPress={()=>{const r=priceScenario(company,Number(quantity),future.trim()?Number(future):NaN,profile[categoryOf(findStock(company))]);setProfit(r?`Cost USD ${r.cost.toFixed(2)} · Proceeds USD ${r.proceeds.toFixed(2)} · Return USD ${r.gain.toFixed(2)} (${r.percent.toFixed(2)}%) · Break-even USD ${r.breakEven.toFixed(2)}`:'Check the amount and price.');}}/>
      <Text accessibilityLiveRegion="polite" style={styles.label}>{profit}</Text>
    </View>
    <View style={commonStyles.card}><InfoLabel id="split" style={styles.title}>Stock split calculator</InfoLabel>
      {field('Share price (USD)',price,setPrice)}{field('Shares held',held,setHeld)}{field('Old shares',oldShares,setOldShares)}{field('New shares',newShares,setNewShares)}
      <PrimaryButton label="Calculate split" onPress={()=>{const r=splitScenario(Number(price),Number(held),Number(oldShares),Number(newShares));setSplit(r?`${Number(r.shares.toFixed(4))} shares at USD ${r.price.toFixed(2)} · Total USD ${r.value.toFixed(2)}`:'Enter positive values.');}}/>
      <Text accessibilityLiveRegion="polite" style={styles.label}>{split}</Text>
    </View>
  </ScrollView>;
}
const styles=StyleSheet.create({content:{gap:14,paddingBottom:110},title:{color:colors.text,fontSize:21,fontWeight:'700'},label:{color:colors.textMuted,marginVertical:8},input:{height:46,borderColor:colors.borderStrong,borderWidth:1,borderRadius:12,padding:12,color:colors.text},companies:{flexDirection:'row',flexWrap:'wrap',gap:6}});
