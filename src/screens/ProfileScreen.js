import React,{useState,useEffect} from 'react';
import {ScrollView,Text,TextInput,View,StyleSheet} from 'react-native';
import {PrimaryButton,commonStyles} from '../components/Common';
import {InfoLabel} from '../components/InfoButton';
import {marketCategories,validProfile} from '../data/broker';
import {colors} from '../theme';

const titles={stocks:'Stocks',futures:'Futures',indices:'Indices'};
const inputs=[['leverage','Leverage multiplier (n:1)'],['flat','Fixed commission (USD)'],['perUnit','Commission per unit (USD)'],['percent','Commission (% of trade value)']];
const asForm=profile=>({broker:profile.broker,...Object.fromEntries(marketCategories.map(category=>[category,Object.fromEntries(inputs.map(([field])=>[field,String(profile[category][field])]))]))});
export default function ProfileScreen({profile,onSave,onBack,busy,onLicense}) {
  const [draft,setDraft]=useState(()=>asForm(profile));
  useEffect(()=>setDraft(asForm(profile)),[profile.revision]);
  const converted={broker:draft.broker,...Object.fromEntries(marketCategories.map(category=>[category,Object.fromEntries(inputs.map(([field])=>[field,draft[category][field].trim()?Number(draft[category][field]):NaN]))]))};
  const valid=validProfile(converted);
  return <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
    <PrimaryButton secondary label="Back to Home" onPress={onBack}/>
    <View style={commonStyles.card}><InfoLabel id="broker" style={styles.title}>Broker profile</InfoLabel><Text style={styles.copy}>Set the costs and leverage that apply to new practice orders.</Text>
      <Text style={styles.label}>Broker name</Text><TextInput style={styles.input} value={draft.broker} onChangeText={broker=>setDraft({...draft,broker})} accessibilityLabel="Broker name" maxLength={80}/></View>
    {marketCategories.map(category=><View key={category} style={commonStyles.card}><Text style={styles.title}>{titles[category]}</Text>{inputs.map(([field,label])=><View key={field}><InfoLabel id={field==='leverage'?'leverage':'commission'} style={styles.label}>{label}</InfoLabel><TextInput style={styles.input} value={draft[category][field]} keyboardType="decimal-pad" accessibilityLabel={titles[category]+' '+label} onChangeText={value=>setDraft({...draft,[category]:{...draft[category],[field]:value}})}/></View>)}</View>)}
    <Text style={styles.copy}>New orders use the leverage selected here. Closing an existing position releases its original margin. Large losses may create negative cash. Automatic liquidation and funding costs are outside this simulation.</Text>
    {!valid&&<Text accessibilityLiveRegion="polite" style={styles.error}>Use leverage from 1 to 100 and valid nonnegative commission amounts.</Text>}
    <PrimaryButton label="Save broker profile" disabled={!valid||busy} onPress={()=>onSave(converted)}/>
    <Text style={styles.copy}>© 2026 Edgars Mihailovskis. All rights reserved.</Text><PrimaryButton secondary label="Copyright and license" onPress={onLicense}/>
  </ScrollView>;
}
const styles=StyleSheet.create({content:{gap:14,paddingBottom:110},title:{color:colors.text,fontSize:21,fontWeight:'700'},copy:{color:colors.textMuted,lineHeight:20,marginVertical:6},label:{color:colors.textMuted,marginTop:12,marginBottom:6},input:{height:46,borderColor:colors.borderStrong,borderWidth:1,borderRadius:12,padding:12,color:colors.text},error:{color:colors.negative}});
