import React, { useMemo, useState } from 'react';
import { ScrollView, View, Text, TextInput, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { PageHeader, DemoBadge, commonStyles } from '../components/Common';
import StockRow from '../components/StockRow';
import { stocks } from '../data/marketData';
import { colors } from '../theme';

const sectors = ['All', ...new Set(stocks.map(s => s.sector))];

export default function DiscoverScreen({ onOpenStock }) {
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [sector, setSector] = useState('All');
  const filtered = useMemo(() => stocks.filter((stock) => {
    const matchesText = `${stock.symbol} ${stock.name}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesSector = sector === 'All' || stock.sector === sector;
    return matchesText && matchesSector;
  }), [query, sector]);

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <PageHeader eyebrow="DISCOVER" title="Start with companies you recognise." copy="Search the demo market, compare simple price movements and open a company to learn more." action={width >= 760 ? <DemoBadge /> : null} />
      <View style={[commonStyles.card, styles.searchCard]}>
        <Text style={styles.inputLabel}>Search by company or ticker</Text>
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Try AAPL or Apple"
          placeholderTextColor={colors.textFaint}
          style={styles.input}
          autoCapitalize="characters"
          accessibilityLabel="Search companies"
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {sectors.map((item) => (
            <Pressable key={item} accessibilityRole="button" accessibilityState={{selected:sector===item}} onPress={() => setSector(item)} style={[styles.chip, sector === item && styles.chipActive]}>
              <Text style={[styles.chipText, sector === item && styles.chipTextActive]}>{item}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <View style={[commonStyles.card, styles.resultsCard]}>
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsTitle}>{filtered.length} companies</Text>
          <Text style={styles.resultsMeta}>Practice prices</Text>
        </View>
        {filtered.length ? filtered.map((stock) => <StockRow key={stock.symbol} stock={stock} onPress={() => onOpenStock(stock.symbol)} />) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No matching company</Text>
            <Text style={styles.emptyCopy}>Try another ticker or choose All sectors.</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 110 },
  searchCard: { paddingBottom: 16 },
  inputLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '800', marginBottom: 8 },
  input: { height: 50, borderRadius: 15, paddingHorizontal: 16, color: colors.text, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.borderStrong, fontSize: 15 },
  chips: { gap: 8, paddingTop: 14 },
  chip: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: 999, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.textMuted, fontSize: 11, fontWeight: '800' },
  chipTextActive: { color: colors.ink },
  resultsCard: { marginTop: 18 },
  resultsHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingBottom: 6 },
  resultsTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  resultsMeta: { color: colors.textFaint, fontSize: 10 },
  empty: { alignItems: 'center', paddingVertical: 50 },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  emptyCopy: { marginTop: 7, color: colors.textMuted, fontSize: 12 },
});
