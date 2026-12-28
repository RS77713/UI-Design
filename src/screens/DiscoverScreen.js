import React, { useMemo, useState } from 'react';
import { ScrollView, View, Text, TextInput, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { PageHeader, DemoBadge, PrimaryButton, commonStyles } from '../components/Common';
import StockRow from '../components/StockRow';
import { stocks,practiceContracts } from '../data/marketData';
import { compareStocks } from '../data/trading';
import { colors } from '../theme';

const sectors = ['All', ...new Set(stocks.map(s => s.sector))];

export default function DiscoverScreen({ onOpenStock, onTools, onSearchMarket }) {
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [sector, setSector] = useState('All');
  const [movement,setMovement]=useState('All');
  const [sort,setSort]=useState('');
  const [results,setResults]=useState([]);
  const [message,setMessage]=useState('');
  const [searching,setSearching]=useState(false);
  async function searchMarket(){
    if(!query.trim()){setMessage('Enter a ticker or company name.');return;}
    setSearching(true);setResults([]);setMessage('Searching US stocks...');
    try{const items=await onSearchMarket(query.trim());setResults(items);setMessage(items.length?'Market search results':'No listed stocks found.');}catch(error){setMessage(error.message||'Market search unavailable.');}finally{setSearching(false);}
  }
  const filtered = useMemo(() => stocks.filter((stock) => {
    const matchesText = `${stock.symbol} ${stock.name}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesSector = sector === 'All' || stock.sector === sector;
    return matchesText && matchesSector && (movement==='All'||(movement==='Gainers'?stock.change>0:stock.change<0));
  }).sort((a,b)=>compareStocks(a,b,sort)), [query,sector,movement,sort]);

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <PageHeader eyebrow="DISCOVER" title="Start with companies you recognise." copy="Search US stocks or explore fixed-price practice instruments." action={width >= 760 ? <DemoBadge /> : null} />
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
        <Text style={styles.inputLabel}>Price movement</Text>
        <View style={styles.chips}>{['All','Gainers','Decliners'].map(item=><Pressable key={item} accessibilityRole="button" accessibilityState={{selected:movement===item}} onPress={()=>setMovement(item)} style={[styles.chip,movement===item&&styles.chipActive]}><Text style={[styles.chipText,movement===item&&styles.chipTextActive]}>{item}</Text></Pressable>)}</View>
        <Text style={styles.inputLabel}>Sort by</Text>
        <View style={styles.chips}>{[['','Default'],['gain','Gain'],['price','Price'],['value','P/E']].map(([key,label])=><Pressable key={key} accessibilityRole="button" accessibilityState={{selected:sort===key}} onPress={()=>setSort(key)} style={[styles.chip,sort===key&&styles.chipActive]}><Text style={[styles.chipText,sort===key&&styles.chipTextActive]}>{label}</Text></Pressable>)}</View>
        <PrimaryButton label={searching?'Searching...':'Search all US stocks'} disabled={searching} onPress={searchMarket}/><Text accessibilityLiveRegion="polite" style={styles.inputLabel}>{message}</Text>{results.map(item=><Pressable key={item.id} accessibilityRole="button" onPress={()=>onOpenStock(item.id)} style={styles.marketRow}><Text style={styles.resultsTitle}>{item.ticker}</Text><Text style={styles.resultsMeta}>{item.name}</Text></Pressable>)}
        <PrimaryButton secondary label="Trading calculators" onPress={onTools}/>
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
      <View style={[commonStyles.card,styles.resultsCard]}><Text style={styles.resultsTitle}>Futures and indices</Text><Text style={styles.resultsMeta}>Illustrative contracts, one dollar per point.</Text>{practiceContracts.map(stock=><StockRow key={stock.symbol} stock={stock} onPress={()=>onOpenStock(stock.symbol)}/>)}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 110 },
  marketRow:{paddingVertical:12,borderBottomWidth:1,borderBottomColor:colors.border},
  searchCard: { paddingBottom: 16 },
  inputLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '800', marginBottom: 8 },
  input: { height: 50, borderRadius: 15, paddingHorizontal: 16, color: colors.text, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.borderStrong, fontSize: 15 },
  chips: { flexDirection:"row", flexWrap:"wrap", gap: 8, paddingVertical: 10 },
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
