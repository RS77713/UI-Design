import React, { useRef, useState, useEffect } from 'react';
import { Alert, Linking, TextInput, ScrollView, Text, View, Pressable, StyleSheet, Platform, Modal, KeyboardAvoidingView } from 'react-native';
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
import { marketRefreshMs } from './src/data/scan';
import { categoryOf } from './src/data/marketData';
import ProfileScreen from './src/screens/ProfileScreen';
import StrategiesScreen from './src/screens/StrategiesScreen';
import GuideScreen from './src/screens/GuideScreen';
import ToolsScreen from './src/screens/ToolsScreen';
import { colors } from './src/theme';

const origin=(process.env.EXPO_PUBLIC_API_URL || (Platform.OS==='android'?'http://10.0.2.2:4400':'http://127.0.0.1:4400')).replace(/\/$/,'');
async function api(path,token,data){
  if (!__DEV__ && !origin.startsWith('https://')) throw Error('Configure an HTTPS API address for this build.');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),path.startsWith('market/')?25000:12000);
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
  const [selectedStrategy,setSelectedStrategy]=useState(null);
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
  useEffect(()=>{
    if(!user)return;
    const timer=setInterval(async()=>{
      if(lock.current)return;
      try{
        const account=await api('me',token.current);
        if(token.current)setUser(account);
        if(selected?.source==='market'){
          const quote=await api('instruments/'+encodeURIComponent(selected.symbol),token.current);
          setSelected(current=>current?.symbol===quote.symbol?quote:current);
        }
      }catch(error){if(error.status===401)reset();}
    },marketRefreshMs);
    return ()=>clearInterval(timer);
  },[Boolean(user),selected?.symbol]);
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
      if(path==='buy'||path==='sell'){
        const key=path+'-'+data.symbol+'-'+data.shares+'-'+selected.price+'-'+user.profile.revision;
        data.expectedPrice=selected.price;
        data.expectedRevision=user.profile.revision;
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
  const stock=selected;
  const watched=user?.watchlist.includes(stock?.symbol);
  const openStock=(symbol,strategy=null)=>run(async()=>{order.current=null;setSelectedStrategy(strategy);setSelected(await api('instruments/'+encodeURIComponent(symbol),token.current));});
  const changeTab=t=>{setTab(t);run(refresh);};
  return <SafeAreaView style={styles.root}>
    <View style={styles.header}>
      <LogoMark/>
      {user && <View style={styles.account}><Pressable accessibilityRole="button" onPress={()=>setTab('profile')}><Text style={styles.link}>Profile</Text></Pressable><Pressable accessibilityRole="button" disabled={busy} onPress={()=>run(async()=>{await api('logout',token.current,{});reset();})}><Text style={styles.link}>Sign out</Text></Pressable></View>}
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
      <Text style={styles.copy}>© 2026 Edgars Mihailovskis. All rights reserved.</Text><Pressable accessibilityRole="link" onPress={()=>Linking.openURL(origin+'/license')}><Text style={styles.link}>Copyright and license</Text></Pressable>
    </ScrollView>:<View style={styles.content}>
      {busy&&<Text accessibilityRole="alert" style={styles.copy}>Updating account…</Text>}
      {tab==='home'&&<HomeScreen {...user} onOpenStock={openStock} onChangeTab={changeTab} onHistory={range=>api('portfolio/history?range='+range,token.current)} onScan={preset=>api('market/scan?preset='+preset,token.current)}/>}
      {tab==='discover'&&<DiscoverScreen onOpenStock={openStock} onSearchMarket={query=>api('market/search?q='+encodeURIComponent(query),token.current)} onScan={preset=>api('market/scan?preset='+preset,token.current)} onQuotes={ids=>api('market/quotes?symbols='+encodeURIComponent(ids.join(',')),token.current)} onTools={()=>setTab('tools')}/>}
      {tab==='guide'&&<GuideScreen onBack={()=>setTab('home')} onStrategies={()=>setTab('strategies')}/>}
      {tab==='strategies'&&<StrategiesScreen onBack={()=>setTab('home')} onOpenStock={openStock} request={(path,data)=>api(path,token.current,data)}/>}
      {tab==='tools'&&<ToolsScreen profile={user.profile} onBack={()=>setTab('discover')}/>}
      {tab==='profile'&&<ProfileScreen onLicense={()=>Linking.openURL(origin+'/license')} profile={user.profile} busy={busy} onSave={profile=>save('profile',profile,'Broker profile saved','profile')} onBack={()=>setTab('home')}/>}
      {tab==='portfolio'&&<PortfolioScreen {...user} onHistory={range=>api('portfolio/history?range='+range,token.current)} onChangeTab={changeTab} onOpenStock={openStock}/>}
      {tab==='alerts'&&<AlertsScreen {...user} onChangeTab={changeTab}
        onToggle={id=>save('alerts/'+id,{action:user.alerts.find(a=>a.id===id).enabled?'disable':'enable'},'Alert updated')}
        onRemove={id=>Alert.alert('Remove this alert?',undefined,[{text:'Cancel'},{text:'Remove',onPress:()=>save('alerts/'+id,{action:'remove'},'Alert removed')}])}/>}
      <BottomNavigation activeTab={tab} onChange={changeTab}/>
      {selected&&<Modal transparent onRequestClose={()=>setSelected(null)} animationType="fade">
        <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':'height'}>
          <StockDetailModal visible stock={stock} onClose={()=>setSelected(null)} isWatched={watched} cash={user.cash} owned={user.holdings.find(h=>h.symbol===stock.symbol)?.shares||0} position={user.holdings.find(h=>h.symbol===stock.symbol)} settings={user.profile[categoryOf(stock)]} busy={busy}
            initialStrategy={selectedStrategy} chartRequest={(path,data)=>api('chart/'+path,token.current,data)}
            onToggleWatchlist={symbol=>save('watchlist',{symbol,watching:!watched},'Watchlist updated')}
            onPracticeBuy={(symbol,shares)=>save('buy',{symbol,shares},'Purchase saved','portfolio')}
            onPracticeSell={(symbol,shares)=>save('sell',{symbol,shares},'Sale saved','portfolio')}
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
  account:{flexDirection:'row',gap:12,alignItems:'center'},
  root:{flex:1,backgroundColor:colors.canvas},
  content:{flex:1,paddingHorizontal:14,paddingTop:12,paddingBottom:72},
  header:{paddingHorizontal:16,paddingVertical:10,flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  link:{color:colors.primary,paddingVertical:12,fontWeight:'700'},
  auth:{gap:14,padding:24,maxWidth:540,width:'100%',alignSelf:'center'},
  heading:{fontSize:30,fontWeight:'800',color:colors.text},
  copy:{color:colors.textMuted,fontSize:15},
  input:{padding:14,borderRadius:12,borderWidth:1,borderColor:colors.textFaint,color:colors.text,fontSize:16}
});
