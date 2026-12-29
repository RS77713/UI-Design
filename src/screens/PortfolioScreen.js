import React from 'react';
import { ScrollView, View, Text, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { PageHeader, SectionHeader, PrimaryButton, commonStyles } from '../components/Common';
import PortfolioHistory from '../components/PortfolioHistory';
import {InfoLabel,InfoButton} from '../components/InfoButton';
import { TickerBadge } from '../components/StockRow';
import { findStock } from '../data/marketData';
import { colors } from '../theme';

export default function PortfolioScreen({ holdings, cash, feesPaid, trades, instruments, onChangeTab, onOpenStock, onHistory }) {
  const { width } = useWindowDimensions();
  const narrow = width < 760;
  const rows = holdings.map((holding) => ({ ...holding, stock: instruments[holding.symbol]||findStock(holding.symbol) })).filter((item) => item.stock);
  const marketValue = rows.reduce((sum, item) => sum + item.equity, 0);

  const gain = marketValue + cash - 1000;
  const total = marketValue + cash;

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <PageHeader eyebrow="PRACTICE PORTFOLIO" title="See what your choices would do." copy="Review virtual cash, margin, exposure and position returns." />
      <View style={[styles.summaryGrid, narrow && styles.stack]}>
        <View style={[styles.totalCard, !narrow && styles.totalLarge]}>
          <InfoLabel id="balance" style={styles.kicker}>TOTAL SIMULATED VALUE</InfoLabel>
          <Text style={styles.total}>${total.toFixed(2)}</Text>
          <Text style={[styles.gain, { color: colors.ink }]}>{gain >= 0 ? '+' : '-'}${Math.abs(gain).toFixed(2)} ({(gain/10).toFixed(2)}%) net return · Fees ${feesPaid.toFixed(2)}</Text>
          <View style={styles.splitBar}>
            <View style={[styles.investedBar, { flex: Math.max(marketValue,0) || .001 }]} />
            <View style={[styles.cashBar, { flex: Math.max(cash,0) || .001 }]} />
          </View>
          <View style={styles.legend}>
            <Text style={styles.legendText}>Holdings ${marketValue.toFixed(0)}</Text>
            <Text style={styles.legendText}>Cash ${cash.toFixed(0)}</Text>
          </View>
        </View>
        <View style={[commonStyles.card, styles.tipCard]}>
          <Text style={styles.tipKicker}>BEGINNER TIP</Text>
          <Text style={styles.tipTitle}>Diversification reduces concentration</Text>
          <Text style={styles.tipCopy}>Holding several types of companies can reduce the effect of one company moving sharply.</Text>
        </View>
      </View>

      <View style={[commonStyles.card,styles.holdingsCard]}><PortfolioHistory onHistory={onHistory}/></View>
      <View style={[commonStyles.card, styles.holdingsCard]}>
        <View style={{flexDirection:'row',gap:6,alignItems:'center',flexWrap:'wrap'}}><Text style={styles.meta}>Holding P/L</Text><InfoButton id="pnl"/><Text style={styles.meta}>Margin return</Text><InfoButton id="marginReturn"/></View>
        <SectionHeader title="Holdings" actionLabel="Explore stocks" onAction={() => onChangeTab('discover')} />
        {rows.length ? rows.map((item) => {
          const value = item.equity;
          const itemGain = item.profit;
          return (
            <Pressable key={item.symbol} accessibilityRole="button" accessibilityLabel={`Trade ${item.symbol}`} onPress={()=>onOpenStock(item.symbol)} style={styles.holdingRow}>
              <View style={styles.holdingIdentity}>
                <TickerBadge symbol={item.stock.ticker||item.symbol} />
                <View>
                  <Text style={styles.symbol}>{item.stock.ticker||item.symbol}</Text>
                  <Text style={styles.meta}>{item.shares} units at ${item.averagePrice.toFixed(2)}</Text><Text style={styles.meta}>Margin ${item.margin.toFixed(2)} · Exposure ${item.notional.toFixed(2)}</Text>
                </View>
              </View>
              <View style={styles.holdingQuote}>
                <Text style={styles.value}>${value.toFixed(2)}</Text>
                <Text style={[styles.itemGain, { color: itemGain >= 0 ? colors.positive : colors.negative }]}>{itemGain >= 0 ? '+' : '-'}${Math.abs(itemGain).toFixed(2)} ({(item.profitPercent||0).toFixed(2)}%)</Text>{Math.abs(item.margin-item.entryCost)>.01&&<Text style={styles.meta}>Margin return {(item.marginReturnPercent||0).toFixed(2)}%</Text>}
              </View>
            </Pressable>
          );
        }) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No practice holdings yet</Text>
            <Text style={styles.emptyCopy}>Open a company and use the Practice buy button.</Text>
            <PrimaryButton label="Explore companies" onPress={() => onChangeTab('discover')} />
          </View>
        )}
      </View>
      <View style={[commonStyles.card, styles.holdingsCard]}><InfoLabel id="history" style={styles.symbol}>Order history</InfoLabel>
        {trades.length?trades.map(t=><View key={t.id} style={styles.holdingRow}><View><Text style={styles.symbol}>{t.side==='sell'?'Sold':'Bought'} {t.shares} × {t.symbol.replace(/^MKT:/,'')}</Text><Text style={styles.meta}>Commission ${t.fee.toFixed(2)}</Text></View><Text style={styles.value}>${t.net.toFixed(2)}</Text></View>):<Text style={styles.meta}>No orders yet.</Text>}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 110 },
  summaryGrid: { flexDirection: 'row', gap: 18 },
  stack: { flexDirection: 'column' },
  totalCard: { minHeight: 245, padding: 24, borderRadius: 24, backgroundColor: colors.primary },
  totalLarge: { flex: 1.5 },
  kicker: { color: '#152947', fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  total: { marginTop: 14, color: colors.ink, fontSize: 38, fontWeight: '900', letterSpacing: -1.4 },
  gain: { marginTop: 6, fontSize: 13, fontWeight: '900' },
  splitBar: { marginTop: 'auto', height: 10, flexDirection: 'row', overflow: 'hidden', borderRadius: 7, backgroundColor: '#6389b7' },
  investedBar: { backgroundColor: colors.ink },
  cashBar: { backgroundColor: '#324d73' },
  legend: { marginTop: 10, flexDirection: 'row', justifyContent: 'space-between' },
  legendText: { color: '#152947', fontSize: 11, fontWeight: '800' },
  tipCard: { flex: 1 },
  tipKicker: { color: colors.blue, fontSize: 10, fontWeight: '900', letterSpacing: 1.05 },
  tipTitle: { marginTop: 17, color: colors.text, fontSize: 20, lineHeight: 26, fontWeight: '800' },
  tipCopy: { marginTop: 10, color: colors.textMuted, fontSize: 13, lineHeight: 20 },
  holdingsCard: { marginTop: 18 },
  holdingRow: { minHeight: 76, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.border },
  holdingIdentity: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 11 },
  symbol: { color: colors.text, fontSize: 15, fontWeight: '800' },
  meta: { marginTop: 4, color: colors.textMuted, fontSize: 11 },
  holdingQuote: { alignItems: 'flex-end' },
  value: { color: colors.text, fontSize: 15, fontWeight: '800' },
  itemGain: { marginTop: 4, fontSize: 11, fontWeight: '800' },
  empty: { alignItems: 'center', gap: 12, paddingVertical: 44 },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  emptyCopy: { color: colors.textMuted, fontSize: 12, textAlign: 'center' },
});
