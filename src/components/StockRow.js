import React from 'react';
import { Pressable, View, Text, StyleSheet } from 'react-native';
import MiniChart from './MiniChart';
import { colors } from '../theme';

const badgeColors = {
  AAPL: '#C8D1D8',
  NVDA: '#B9F36A',
  MSFT: '#8BBEFF',
  TSLA: '#FF9A8D',
  AMZN: '#F7C96E',
  GOOGL: '#BFA7FF',
};

export function TickerBadge({ symbol, large = false }) {
  return (
    <View style={[styles.badge, { backgroundColor: badgeColors[symbol] || colors.primary }, large && styles.badgeLarge]}>
      <Text style={[styles.badgeText, large && styles.badgeTextLarge]}>{symbol.slice(0, large ? 2 : 1)}</Text>
    </View>
  );
}

export default function StockRow({ stock, onPress, compact = false }) {
  const positive = stock.change >= 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Open ${stock.name}, ${stock.price.toFixed(2)} dollars`}
      onPress={onPress}
      style={({ pressed }) => [styles.row, compact && styles.rowCompact, pressed && styles.pressed]}
    >
      <View style={styles.identity}>
        <TickerBadge symbol={stock.ticker||stock.symbol} />
        <View style={styles.identityText}>
          <Text style={styles.symbol}>{stock.ticker||stock.symbol}</Text>
          <Text style={styles.name} numberOfLines={1}>{stock.name}</Text>
        </View>
      </View>
      {!compact && stock.points && <MiniChart points={stock.points} width={94} height={38} negative={!positive} />}
      <View style={styles.quote}>
        <Text style={styles.price}>${stock.price.toFixed(2)}</Text>
        <Text style={[styles.change, { color: positive ? colors.positive : colors.negative }]}>
          {positive ? '+' : ''}{stock.change.toFixed(2)}%
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 76,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 14,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowCompact: { minHeight: 64 },
  pressed: { opacity: 0.72 },
  identity: { flex: 1, minWidth: 120, flexDirection: 'row', alignItems: 'center', gap: 11 },
  identityText: { flex: 1 },
  badge: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  badgeLarge: { width: 54, height: 54, borderRadius: 17 },
  badgeText: { color: colors.ink, fontSize: 15, fontWeight: '900' },
  badgeTextLarge: { fontSize: 18 },
  symbol: { color: colors.text, fontSize: 15, fontWeight: '800' },
  name: { marginTop: 3, color: colors.textMuted, fontSize: 12 },
  quote: { width: 82, alignItems: 'flex-end' },
  price: { color: colors.text, fontSize: 15, fontWeight: '700' },
  change: { marginTop: 4, fontSize: 12, fontWeight: '700' },
});
