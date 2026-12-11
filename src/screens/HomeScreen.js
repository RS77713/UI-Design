import React from 'react';
import { ScrollView, View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { PageHeader, SectionHeader, PrimaryButton, DemoBadge, commonStyles } from '../components/Common';
import StockRow from '../components/StockRow';
import MiniChart from '../components/MiniChart';
import { colors } from '../theme';
import { findStock } from '../data/marketData';

export default function HomeScreen({ watchlist, holdings, onOpenStock, onChangeTab }) {
  const { width } = useWindowDimensions();
  const narrow = width < 760;
  const watchlistStocks = watchlist.map(findStock).filter(Boolean);
  const invested = holdings.reduce((sum, item) => sum + item.shares * item.averagePrice, 0);
  const current = holdings.reduce((sum, item) => sum + item.shares * (findStock(item.symbol)?.price || 0), 0);
  const gain = current - invested;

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
              <Text style={styles.label}>SIMULATED PORTFOLIO</Text>
              <Text style={styles.balance}>${current.toFixed(2)}</Text>
              <Text style={[styles.gain, { color: gain >= 0 ? colors.positive : colors.negative }]}> 
                {gain >= 0 ? '+' : '-'}${Math.abs(gain).toFixed(2)} since first trade
              </Text>
            </View>
            <MiniChart points={[42, 45, 44, 49, 52, 51, 56, 60, 59, 65]} width={narrow ? 100 : 170} height={68} />
          </View>
          <View style={styles.balanceActions}>
            <PrimaryButton label="Explore stocks" onPress={() => onChangeTab('discover')} />
            <PrimaryButton label="View portfolio" secondary onPress={() => onChangeTab('portfolio')} />
          </View>
        </View>

        <View style={[commonStyles.card, styles.lessonCard]}>
          <Text style={styles.lessonKicker}>TODAY'S 2-MINUTE LESSON</Text>
          <Text style={styles.lessonTitle}>Price is not the same as value</Text>
          <Text style={styles.lessonCopy}>A stock's price shows what one share costs. Company value also depends on how many shares exist.</Text>
          <View style={styles.lessonProgress}>
            <View style={styles.lessonProgressFill} />
          </View>
          <Text style={styles.lessonMeta}>Lesson 1 of 3</Text>
        </View>
      </View>

      <View style={[styles.mainGrid, narrow && styles.stack]}>
        <View style={[commonStyles.card, styles.watchlistCard]}>
          <SectionHeader title="Your watchlist" actionLabel="Discover more" onAction={() => onChangeTab('discover')} />
          <Text style={styles.sectionCopy}>A small list is easier to understand and compare.</Text>
          <View style={styles.rows}>
            {watchlistStocks.map((stock) => <StockRow key={stock.symbol} stock={stock} onPress={() => onOpenStock(stock.symbol)} />)}
          </View>
        </View>

        <View style={[commonStyles.card, styles.stepsCard]}>
          <SectionHeader title="Your next steps" />
          {[
            ['1', 'Explore one company', 'Open a stock and read its simple summary.'],
            ['2', 'Add a price alert', 'Choose a target and decide when to be notified.'],
            ['3', 'Practise a trade', 'Buy shares with simulated money and review the result.'],
          ].map(([number, title, copy]) => (
            <View key={number} style={styles.step}>
              <View style={styles.stepNumber}><Text style={styles.stepNumberText}>{number}</Text></View>
              <View style={styles.stepText}>
                <Text style={styles.stepTitle}>{title}</Text>
                <Text style={styles.stepCopy}>{copy}</Text>
              </View>
            </View>
          ))}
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
  lessonCard: { flex: 1, minHeight: 248, backgroundColor: '#17261E' },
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
