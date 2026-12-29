import React from 'react';
import { Alert, Pressable, Text, View, StyleSheet } from 'react-native';
import { getHelp } from '../data/help';
import { colors } from '../theme';
export function InfoButton({id}) {
  const item=getHelp(id);
  if(!item)return null;
  return <Pressable hitSlop={8} accessibilityRole="button" accessibilityLabel={'About '+item.title} onPress={()=>Alert.alert(item.title,item.body)} style={styles.button}><Text style={styles.icon}>i</Text></Pressable>;
}
export function InfoLabel({id,children,style}) {
  return <View style={styles.row}><Text style={style}>{children}</Text><InfoButton id={id}/></View>;
}
const styles=StyleSheet.create({
  row:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:6},
  button:{width:30,height:30,borderWidth:1,borderColor:colors.borderStrong,borderRadius:15,justifyContent:'center',alignItems:'center'},
  icon:{fontWeight:'900',color:colors.primary,fontSize:13}
});
