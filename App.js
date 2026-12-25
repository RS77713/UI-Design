import React, { useRef, useState } from 'react';
import { Alert, TextInput, ScrollView, Text, View, Pressable, StyleSheet, Platform, Modal, KeyboardAvoidingView } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { BottomNavigation } from './src/components/AppNavigation';
import LogoMark from './src/components/LogoMark';
import StockDetailModal from './src/components/StockDetailModal';
import HomeScreen from './src/screens/HomeScreen';
import DiscoverScreen from './src/screens/DiscoverScreen';
import PortfolioScreen from './src/screens/PortfolioScreen';
import AlertsScreen from './src/screens/AlertsScreen';
import { PrimaryButton } from './src/components/Common';
import { colors } from './src/theme';

const origin=(process.env.EXPO_PUBLIC_API_URL || (Platform.OS==='android'?'http://10.0.2.2:4400':'http://127.0.0.1:4400')).replace(/\/$/,'');
async function api(path,token,data){
  if (!__DEV__ && !origin.startsWith('https://')) throw Error('Configure an HTTPS API address for this build.');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),12000);
  try{
    const response=await fetch(origin+'/api/'+path,{
      credentials:'omit',signal:controller.signal,
      method:data?'POST':'GET',headers:{'X-StockStart':'native','Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},
      body:data?JSON.stringify(data):undefined
    });
    const result=await response.json();
    if (!response.ok) throw Object.assign(Error(result.error),{status:response.status});
    return result;
  }finally{clearTimeout(timer);}
}
function Shell(){
  const [user,setUser]=useState(null);
  const [tab,setTab]=useState('home');
  const [selected,setSelected]=useState(null);
  const [register,setRegister]=useState(false);
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  const token=useRef(null),lock=useRef(false),order=useRef(null);
  function reset(){
    token.current=null;
    order.current=null;
    setUser(null);
    setPassword('');
    setTab('home');
    setSelected(null);
    setRegister(false);
  }
  async function run(work){
    if(lock.current)return;
    lock.current=true;
    setBusy(true);
    try{ await work(); }
    catch(error){
      if(error.status===401)reset();
      Alert.alert('StockStart',error.status?error.message:'Could not reach the server. Check your connection and account before retrying.');
    } finally {lock.current=false;setBusy(false);}
  }
  async function refresh(){ setUser(await api('me',token.current)); }
  function authenticate(){
    run(async()=>{
      const session=await api(register?'register':'login',null,{email,password});
      token.current=session.token;
      setPassword('');
      await refresh();
    });
  }
  function save(path,data,message,destination){
    return run(async()=>{
      if(path==='buy'){
        const key=data.symbol+'-'+data.shares;
        if(order.current?.key!==key)order.current={key,...await api('order-reference',token.current)};
        data.requestId=order.current.requestId;
      }
      await api(path,token.current,data);
      order.current=null;
      setSelected(null);
      if(destination)setTab(destination);
      await refresh();
      Alert.alert('Practice account',message);
    });
  }
  const watched=user?.watchlist.includes(selected?.symbol);
  const changeTab=t=>{setTab(t);run(refresh);};
  return <SafeAreaView style={styles.root}>
    <View style={styles.header}>
      <LogoMark/>
      {user && <Pressable accessibilityRole="button" disabled={busy} onPress={()=>run(async()=>{await api('logout',token.current,{});reset();})}><Text style={styles.link}>Sign out</Text></Pressable>}
    </View>
    {!user?<ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.auth}>
      <Text accessibilityRole="header" style={styles.heading}>{register?'Create account':'Sign in'}</Text>
      <Text style={styles.copy}>Practise with $1,000 in simulated cash. No real trades.</Text>
      <Text style={styles.copy}>Email</Text>
      <TextInput autoCapitalize="none" keyboardType="email-address" autoComplete="email" accessibilityLabel="Email" value={email} onChangeText={setEmail} style={styles.input}/>
      <Text style={styles.copy}>Password · 12 to 128 characters</Text>
      <TextInput secureTextEntry autoCapitalize="none" autoComplete={register?'new-password':'current-password'} accessibilityLabel="Password" value={password} onChangeText={setPassword} maxLength={128} style={styles.input}/>
      <PrimaryButton disabled={busy} label={busy?'Please wait…':register?'Create account':'Sign in'} onPress={authenticate}/>
      <PrimaryButton secondary disabled={busy} label={register?'Back to sign in':'Create account'} onPress={()=>setRegister(!register)}/>
    </ScrollView>:<View style={styles.content}>
      {busy&&<Text accessibilityRole="alert" style={styles.copy}>Updating account…</Text>}
      {tab==='home'&&<HomeScreen {...user} onOpenStock={setSelected} onChangeTab={changeTab}/>}
      {tab==='discover'&&<DiscoverScreen onOpenStock={setSelected}/>}
      {tab==='portfolio'&&<PortfolioScreen {...user} onChangeTab={changeTab}/>}
      {tab==='alerts'&&<AlertsScreen {...user} onChangeTab={changeTab}
        onToggle={id=>save('alerts/'+id,{action:user.alerts.find(a=>a.id===id).enabled?'disable':'enable'},'Alert updated')}
        onRemove={id=>Alert.alert('Remove this alert?',undefined,[{text:'Cancel'},{text:'Remove',onPress:()=>save('alerts/'+id,{action:'remove'},'Alert removed')}])}/>}
      <BottomNavigation activeTab={tab} onChange={changeTab}/>
      {selected&&<Modal transparent onRequestClose={()=>setSelected(null)} animationType="fade">
        <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}>
          <StockDetailModal visible stock={selected} onClose={()=>setSelected(null)} isWatched={watched} cash={user.cash}
            onToggleWatchlist={symbol=>save('watchlist',{symbol,watching:!watched},'Watchlist updated')}
            onPracticeBuy={(symbol,shares)=>save('buy',{symbol,shares},'Purchase saved','portfolio')}
            onCreateAlert={(symbol,target)=>save('alerts',{symbol,target},'Price alert saved','alerts')}/>
        </KeyboardAvoidingView>
      </Modal>}
    </View>}
  </SafeAreaView>;
}
export default function App(){
  return <SafeAreaProvider><StatusBar style="light"/><Shell/></SafeAreaProvider>;
}
const styles=StyleSheet.create({
  root:{flex:1,backgroundColor:colors.canvas},
  content:{flex:1,paddingHorizontal:14,paddingTop:12,paddingBottom:72},
  header:{paddingHorizontal:16,paddingVertical:10,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  link:{color:colors.primary,paddingVertical:12,fontWeight:'700'},
  auth:{gap:14,padding:24,maxWidth:540,width:'100%',alignSelf:'center'},
  heading:{fontSize:30,fontWeight:'800',color:colors.text},
  copy:{color:colors.textMuted,fontSize:15},
  input:{padding:14,borderRadius:12,borderWidth:1,borderColor:colors.textFaint,color:colors.text,fontSize:16}
});
