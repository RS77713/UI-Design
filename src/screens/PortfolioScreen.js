import React from 'react';
import { ScrollView, View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import { PageHeader, SectionHeader, PrimaryButton, commonStyles } from '../components/Common';
import { TickerBadge } from '../components/StockRow';
import { findStock } from '../data/marketData';
import { colors } from '../theme';

export default function PortfolioScreen({ holdings, cash, onChangeTab }) {
  const { width } = useWindowDimensions();
  const narrow = width < 760;
  const rows = holdings.map((holding) => ({ ...holding, stock: findStock(holding.symbol) })).filter((item) => item.stock);
  const marketValue = rows.reduce((sum, item) => sum + item.shares * item.stock.price, 0);
  const totalCost = rows.reduce((sum, item) => sum + item.shares * item.averagePrice, 0);
  const gain = marketValue - totalCost;
  const total = marketValue + cash;

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <PageHeader eyebrow="PRACTICE PORTFOLIO" title="See what your choices would do." copy="This portfolio uses simulated cash and static prices, so you can learn without placing a real trade." />
      <View style={[styles.summaryGrid, narrow && styles.stack]}>
        <View style={[styles.totalCard, !narrow && styles.totalLarge]}>
          <Text style={styles.kicker}>TOTAL SIMULATED VALUE</Text>
          <Text style={styles.total}>${total.toFixed(2)}</Text>
          <Text style={[styles.gain, { color: gain >= 0 ? colors.positive : colors.negative }]}>{gain >= 0 ? '+' : '-'}${Math.abs(gain).toFixed(2)} on holdings</Text>
          <View style={styles.splitBar}>
            <View style={[styles.investedBar, { flex: marketValue || 1 }]} />
            <View style={[styles.cashBar, { flex: cash || 1 }]} />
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

      <View style={[commonStyles.card, styles.holdingsCard]}>
        <SectionHeader title="Holdings" actionLabel="Explore stocks" onAction={() => onChangeTab('discover')} />
        {rows.length ? rows.map((item) => {
          const value = item.shares * item.stock.price;
          const itemGain = value - item.shares * item.averagePrice;
          return (
            <View key={item.symbol} style={styles.holdingRow}>
              <View style={styles.holdingIdentity}>
                <TickerBadge symbol={item.symbol} />
                <View>
                  <Text style={styles.symbol}>{item.symbol}</Text>
                  <Text style={styles.meta}>{item.shares} shares at ${item.averagePrice.toFixed(2)}</Text>
                </View>
              </View>
              <View style={styles.holdingQuote}>
                <Text style={styles.value}>${value.toFixed(2)}</Text>
                <Text style={[styles.itemGain, { color: itemGain >= 0 ? colors.positive : colors.negative }]}>{itemGain >= 0 ? '+' : '-'}${Math.abs(itemGain).toFixed(2)}</Text>
              </View>
            </View>
          );
        }) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No practice holdings yet</Text>
            <Text style={styles.emptyCopy}>Open a company and use the Practice buy button.</Text>
            <PrimaryButton label="Explore companies" onPress={() => onChangeTab('discover')} />
          </View>
        )}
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
  kicker: { color: '#3A521F', fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  total: { marginTop: 14, color: colors.ink, fontSize: 38, fontWeight: '900', letterSpacing: -1.4 },
  gain: { marginTop: 6, fontSize: 13, fontWeight: '900' },
  splitBar: { marginTop: 'auto', height: 10, flexDirection: 'row', overflow: 'hidden', borderRadius: 7, backgroundColor: '#7FA93E' },
  investedBar: { backgroundColor: colors.ink },
  cashBar: { backgroundColor: '#6F9438' },
  legend: { marginTop: 10, flexDirection: 'row', justifyContent: 'space-between' },
  legendText: { color: '#2C401C', fontSize: 11, fontWeight: '800' },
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
