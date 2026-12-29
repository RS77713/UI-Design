import React from 'react';
import { ScrollView, Text, View, StyleSheet } from 'react-native';
import { PageHeader, PrimaryButton, commonStyles } from '../components/Common';
import { tips,logicExamples,studyHelp } from '../data/help';
import { studyDefs } from '../data/charts';
import { InfoLabel } from '../components/InfoButton';
import { colors } from '../theme';
export default function GuideScreen({onBack,onStrategies}){
  const cards=(items)=>items.map(item=><View key={item.title} style={styles.card}><Text style={styles.heading}>{item.title}</Text><Text style={styles.body}>{item.body}</Text></View>);
  return <ScrollView contentContainerStyle={styles.content}>
    <PageHeader eyebrow="LEARNING CENTRE" title="Trading guide" copy="Practical tips, trading logic and 30 technical studies."/>
    <PrimaryButton secondary label="Back to dashboard" onPress={onBack}/>
    <PrimaryButton label="Explore all 30 strategies" onPress={onStrategies}/>
    <View style={commonStyles.card}><Text style={styles.title}>Practical tips</Text>{cards(tips)}</View>
    <View style={commonStyles.card}><Text style={styles.title}>Trading logic examples</Text><Text style={styles.body}>Practice exercises use historical data and cannot guarantee returns.</Text>{cards(logicExamples)}</View>
    <View style={commonStyles.card}><Text style={styles.title}>30 technical studies</Text>{Object.entries(studyDefs).map(([id,def])=><View key={id} style={styles.card}><InfoLabel id={'study:'+id} style={styles.heading}>{def.label}</InfoLabel><Text style={styles.body}>{studyHelp[id]}</Text></View>)}</View>
  </ScrollView>;
}
const styles=StyleSheet.create({content:{gap:14,paddingBottom:110},card:{borderBottomWidth:1,borderColor:colors.border,paddingVertical:12,gap:5},title:{fontSize:20,fontWeight:'800',color:colors.text},heading:{fontSize:15,fontWeight:'800',color:colors.text},body:{fontSize:14,lineHeight:21,color:colors.textMuted}});
