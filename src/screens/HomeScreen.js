import React from 'react';
import { ScrollView, View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { PageHeader, SectionHeader, PrimaryButton, DemoBadge, commonStyles } from '../components/Common';
import {InfoLabel,InfoButton} from '../components/InfoButton';
import PortfolioHistory from '../components/PortfolioHistory';
import StockRow from '../components/StockRow';
import { colors } from '../theme';
import { marketRefreshMs } from '../data/scan';
import { findStock } from '../data/marketData';

export default function HomeScreen({ watchlist, holdings, cash, instruments, onOpenStock, onChangeTab, onScan, onHistory }) {
  const { width } = useWindowDimensions();
  const narrow = width < 760;
  const watchlistStocks = watchlist.map(id=>instruments[id]||findStock(id)).filter(Boolean);
  const [lesson,setLesson]=React.useState(0);
  const [movers,setMovers]=React.useState([]);
  const [marketStatus,setMarketStatus]=React.useState('Loading market prices...');
  React.useEffect(()=>{
    async function refresh(){
      try{const response=await onScan('gainers');setMovers(response.results.slice(0,5));setMarketStatus('Checked '+new Date(response.checkedAt).toLocaleTimeString());}
      catch{setMarketStatus('Market scan unavailable.');}
    }
    refresh();const timer=setInterval(refresh,marketRefreshMs);return ()=>clearInterval(timer);
  },[]);
  const lessons=[
    ['Price and value','Share price multiplied by the number of shares tells you the company’s market value.'],
    ['The role of cash','Buying shares moves cash into holdings. The commission reduces your total slightly.'],
    ['Reading a percentage','A $5 increase on $100 is 5%. The same $5 on $200 is 2.5%.']
  ];
  const current = holdings.reduce((sum, item) => sum + item.equity, 0);

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <PageHeader
        eyebrow="WELCOME BACK"
        title="Build confidence before you invest."
        copy="Follow a few companies, practise trades with simulated money and learn what each number means."
        action={!narrow ? <DemoBadge /> : null}
      />

      {narrow && <View style={styles.mobileBadge}><DemoBadge /></View>}

      <View style={[styles.heroGrid, narrow && styles.stack]}>
        <View style={[styles.balanceCard, !narrow && styles.heroLarge]}>
          <View style={styles.balanceTop}>
            <View>
              <InfoLabel id="balance" style={styles.label}>SIMULATED PORTFOLIO</InfoLabel>
              <Text style={styles.balance}>${(current+cash).toFixed(2)}</Text>
              <Text style={[styles.gain,{color:colors.textMuted}]}>${cash.toFixed(2)} cash · ${current.toFixed(2)} position equity</Text>
            </View>
          </View>
          <PortfolioHistory onHistory={onHistory}/>
          <View style={styles.balanceActions}>
            <PrimaryButton label="Explore stocks" onPress={() => onChangeTab('discover')} />
            <PrimaryButton label="View portfolio" secondary onPress={() => onChangeTab('portfolio')} />
          </View>
        </View>

        <View style={[commonStyles.card, styles.lessonCard]}>
          <InfoLabel id="lessons" style={styles.lessonKicker}>LESSON {lesson+1} OF 3</InfoLabel>
          <Text style={styles.lessonTitle}>{lessons[lesson][0]}</Text>
          <Text style={styles.lessonCopy}>{lessons[lesson][1]}</Text>
          <View style={styles.lessonProgress}>
            <View style={[styles.lessonProgressFill,{width:((lesson+1)*100/3)+'%'}]} />
          </View>
          <PrimaryButton small secondary label={lesson===2?'Review lessons':'Next lesson'} onPress={()=>setLesson((lesson+1)%3)}/><PrimaryButton small secondary label="Trading guide" onPress={()=>onChangeTab('guide')}/>
        </View>
      </View>

      <View style={[commonStyles.card,{marginTop:16}]}><Text style={styles.lessonTitle}>Explore trading strategies</Text><Text style={styles.lessonCopy}>30 strategies with indicator settings, entry and exit functions, worked examples and chart presets.</Text><PrimaryButton label="Browse strategies" onPress={()=>onChangeTab('strategies')}/></View>
      <View style={[styles.mainGrid, narrow && styles.stack]}>
        <View style={[commonStyles.card, styles.watchlistCard]}>
          <SectionHeader title="Your watchlist" actionLabel="Discover more" onAction={() => onChangeTab('discover')} />
          <InfoButton id="watchlist"/><Text style={styles.sectionCopy}>{watchlist.length?'Select a company for details.':'Choose a company in Discover to start your watchlist.'}</Text>
          <View style={styles.rows}>
            {watchlistStocks.map((stock) => <StockRow key={stock.symbol} stock={stock} onPress={() => onOpenStock(stock.symbol)} />)}
          </View>
        </View>

        <View style={[commonStyles.card, styles.stepsCard]}>
          <SectionHeader title="Market movers" actionLabel="Open scanner" onAction={()=>onChangeTab('discover')}/>
          <InfoButton id="scanner"/><Text style={styles.sectionCopy}>{marketStatus}</Text>
          {movers.map(item=><StockRow key={item.id} stock={{...item,symbol:item.id}} compact onPress={()=>onOpenStock(item.id)}/>)}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 110 },
  mobileBadge: { alignItems: 'flex-start', marginTop: -12, marginBottom: 18 },
  heroGrid: { flexDirection: 'row', gap: 18, alignItems: 'stretch' },
  heroLarge: { flex: 1.65 },
  stack: { flexDirection: 'column' },
  balanceCard: { minHeight: 248, padding: 24, borderRadius: 24, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.borderStrong },
  balanceTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  label: { color: colors.textMuted, fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  balance: { marginTop: 13, color: colors.text, fontSize: 36, fontWeight: '800', letterSpacing: -1.3 },
  gain: { marginTop: 7, fontSize: 13, fontWeight: '700' },
  balanceActions: { marginTop: 'auto', paddingTop: 24, flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  lessonCard: { flex: 1, minHeight: 248, backgroundColor: colors.surface },
  lessonKicker: { color: colors.amber, fontSize: 10, fontWeight: '900', letterSpacing: 1.05 },
  lessonTitle: { marginTop: 18, color: colors.text, fontSize: 21, lineHeight: 27, fontWeight: '800' },
  lessonCopy: { marginTop: 9, color: colors.textMuted, fontSize: 13, lineHeight: 20 },
  lessonProgress: { marginTop: 'auto', height: 5, borderRadius: 4, backgroundColor: colors.border },
  lessonProgressFill: { width: '34%', height: 5, borderRadius: 4, backgroundColor: colors.amber },
  lessonMeta: { marginTop: 8, color: colors.textFaint, fontSize: 10, fontWeight: '700' },
  mainGrid: { flexDirection: 'row', gap: 18, alignItems: 'flex-start', marginTop: 18 },
  watchlistCard: { flex: 1.55 },
  stepsCard: { flex: 1 },
  sectionCopy: { marginTop: 2, color: colors.textMuted, fontSize: 12 },
  rows: { marginTop: 10 },
  step: { flexDirection: 'row', gap: 12, paddingVertical: 15, borderBottomWidth: 1, borderBottomColor: colors.border },
  stepNumber: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceSoft },
  stepNumberText: { color: colors.primary, fontWeight: '900', fontSize: 12 },
  stepText: { flex: 1 },
  stepTitle: { color: colors.text, fontSize: 13, fontWeight: '800' },
  stepCopy: { marginTop: 4, color: colors.textMuted, fontSize: 11, lineHeight: 16 },
});
