import React, { useMemo, useState, useEffect } from 'react';
import { ScrollView, View, Text, TextInput, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import { PageHeader, DemoBadge, PrimaryButton, commonStyles } from '../components/Common';
import {InfoLabel,InfoButton} from '../components/InfoButton';
import StockRow from '../components/StockRow';
import { stocks,practiceContracts } from '../data/marketData';
import { filterScan,scanPresets,marketRefreshMs } from '../data/scan';
import { compareStocks } from '../data/trading';
import { colors } from '../theme';

const sectors = ['All', ...new Set(stocks.map(s => s.sector))];

export default function DiscoverScreen({ onOpenStock, onTools, onSearchMarket, onScan, onQuotes }) {
  const { width } = useWindowDimensions();
  const [query, setQuery] = useState('');
  const [sector, setSector] = useState('All');
  const [movement,setMovement]=useState('All');
  const [sort,setSort]=useState('');
  const [results,setResults]=useState([]);
  const [message,setMessage]=useState('');
  const [searching,setSearching]=useState(false);
  const [scanRows,setScanRows]=useState([]);
  const [preset,setPreset]=useState('active');
  const [scanStatus,setScanStatus]=useState('Loading market data...');
  const [filters,setFilters]=useState({});
  const filteredScan=filterScan(scanRows,filters);
  async function runScan(current=preset){
    setScanStatus('Scanning the market...');
    try{const response=await onScan(current);setScanRows(response.results);setScanStatus(response.results.length+' listed stocks · checked '+new Date(response.checkedAt).toLocaleTimeString());}
    catch(error){setScanStatus('Market scan unavailable. Previous data remains visible.');}
  }
  async function refreshResults(items){
    if(!items.length)return;
    const quotes=await onQuotes(items.map(r=>r.id));
    const prices=new Map(quotes.map(q=>[q.symbol,q]));
    setResults(items.map(item=>({...item,...(prices.get(item.id)?.unavailable?{}:prices.get(item.id))})));
  }
  useEffect(()=>{
    runScan(preset);
    const timer=setInterval(()=>runScan(preset),marketRefreshMs);
    return ()=>clearInterval(timer);
  },[preset]);
  useEffect(()=>{
    if(!results.length)return;
    const timer=setInterval(()=>refreshResults(results).catch(()=>setMessage('Market quotes could not be refreshed.')),marketRefreshMs);
    return ()=>clearInterval(timer);
  },[results]);
  const filterInput=(key,label)=><View key={key}><Text style={styles.inputLabel}>{label}</Text><TextInput style={styles.input} keyboardType="decimal-pad" placeholder="Any" placeholderTextColor={colors.textFaint} accessibilityLabel={label} value={filters[key]||''} onChangeText={value=>setFilters({...filters,[key]:value})}/></View>;
  async function searchMarket(){
    if(!query.trim()){setMessage('Enter a ticker or company name.');return;}
    setSearching(true);setResults([]);setMessage('Searching US stocks...');
    try{const items=await onSearchMarket(query.trim());setResults(items);setMessage(items.length?'Market search results':'No listed stocks found.');await refreshResults(items);}catch(error){setMessage(error.message||'Market search unavailable.');}finally{setSearching(false);}
  }
  const filtered = useMemo(() => stocks.filter((stock) => {
    const matchesText = `${stock.symbol} ${stock.name}`.toLowerCase().includes(query.trim().toLowerCase());
    const matchesSector = sector === 'All' || stock.sector === sector;
    return matchesText && matchesSector && (movement==='All'||(movement==='Gainers'?stock.change>0:stock.change<0));
  }).sort((a,b)=>compareStocks(a,b,sort)), [query,sector,movement,sort]);

  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <PageHeader eyebrow="DISCOVER" title="Start with companies you recognise." copy="Scan listed US stocks. Quotes refresh every minute." action={width >= 760 ? <DemoBadge /> : null} />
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
        <PrimaryButton label={searching?'Searching...':'Search all US stocks'} disabled={searching} onPress={searchMarket}/><Text accessibilityLiveRegion="polite" style={styles.inputLabel}>{message}</Text>{results.map(item=><Pressable key={item.id} accessibilityRole="button" onPress={()=>onOpenStock(item.id)} style={styles.marketRow}><Text style={styles.resultsTitle}>{item.ticker}</Text><Text style={styles.resultsMeta}>{item.name}</Text><Text style={styles.resultsTitle}>{Number.isFinite(item.price)?'$'+item.price.toFixed(2):'View quote'} {Number.isFinite(item.change)?item.change.toFixed(2)+'%':''}</Text></Pressable>)}
        <PrimaryButton secondary label="Trading calculators" onPress={onTools}/>
      </View>

      <View style={[commonStyles.card,styles.resultsCard]}>
        <InfoLabel id="scanner" style={styles.resultsTitle}>Market scanner</InfoLabel><View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}><InfoButton id="volume"/><InfoButton id="cap"/><InfoButton id="pe"/><InfoButton id="sector"/></View>
        <Text style={styles.resultsMeta}>Market prices and movement update every minute.</Text>
        <View style={styles.chips}>{scanPresets.map(([key,label])=><Pressable accessibilityRole="button" accessibilityState={{selected:preset===key}} key={key} style={[styles.chip,preset===key&&styles.chipActive]} onPress={()=>setPreset(key)}><Text style={[styles.chipText,preset===key&&styles.chipTextActive]}>{label}</Text></Pressable>)}</View>
        {filterInput('minPrice','Minimum share price (USD)')}{filterInput('maxPrice','Maximum share price (USD)')}{filterInput('minChange','Minimum daily change (%)')}{filterInput('minVolume','Minimum volume')}{filterInput('minMarketCap','Minimum market cap (USD)')}{filterInput('maxMarketCap','Maximum market cap (USD)')}{filterInput('maxPE','Maximum P/E')}
        <View style={styles.chips}>{[['','Provider order'],['gain','Gain'],['loss','Loss'],['price','Price'],['volume','Volume'],['cap','Market cap'],['pe','P/E']].map(([key,label])=><Pressable key={label} accessibilityRole="button" accessibilityState={{selected:(filters.sort||'')===key}} style={[styles.chip,(filters.sort||'')===key&&styles.chipActive]} onPress={()=>setFilters({...filters,sort:key})}><Text style={[styles.chipText,(filters.sort||'')===key&&styles.chipTextActive]}>{label}</Text></Pressable>)}</View>
        {['sector','country'].map(field=><View key={field}><Text style={styles.inputLabel}>{field==='sector'?'Sector':'Country'}</Text><View style={styles.chips}>{['',...new Set(scanRows.map(row=>row[field]).filter(Boolean))].map(value=><Pressable key={value} accessibilityRole="button" accessibilityState={{selected:(filters[field]||'')===value}} style={[styles.chip,(filters[field]||'')===value&&styles.chipActive]} onPress={()=>setFilters({...filters,[field]:value})}><Text style={[styles.chipText,(filters[field]||'')===value&&styles.chipTextActive]}>{value||'All'}</Text></Pressable>)}</View></View>)}
        <PrimaryButton label="Run scan" onPress={()=>runScan()}/><PrimaryButton secondary label="Clear scan filters" onPress={()=>setFilters({})}/>
        <Text accessibilityLiveRegion="polite" style={styles.resultsMeta}>{scanStatus}</Text>
        {filteredScan.map(item=><Pressable key={item.id} accessibilityRole="button" onPress={()=>onOpenStock(item.id)} style={styles.marketRow}><Text style={styles.resultsTitle}>{item.ticker} · ${item.price.toFixed(2)}</Text><Text style={styles.resultsMeta}>{item.name} · {Number.isFinite(item.change)?item.change.toFixed(2)+'%':'Movement unavailable'}</Text><Text style={styles.resultsMeta}>Volume {item.volume?.toLocaleString()||'—'} · Market cap {item.marketCap?.toLocaleString()||'—'}</Text><Text style={styles.resultsMeta}>{item.date?new Date(item.date).toLocaleString():''}</Text></Pressable>)}
      </View>
      <View style={[commonStyles.card, styles.resultsCard]}>
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsTitle}>{filtered.length} offline examples</Text>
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
