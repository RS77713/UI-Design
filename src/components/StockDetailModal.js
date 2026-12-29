import React, { useMemo, useState, useEffect } from 'react';
import { View, Text, Pressable, TextInput, ScrollView, StyleSheet, useWindowDimensions } from 'react-native';
import { TickerBadge } from './StockRow';
import AnalysisChart from './AnalysisChart';
import {InfoLabel,InfoButton} from './InfoButton';
import MiniChart from './MiniChart';
import { PrimaryButton } from './Common';
import { estimateTrade } from '../data/trading';
import { colors, shadow } from '../theme';

export default function StockDetailModal({ stock, visible, onClose, isWatched, onToggleWatchlist, cash, owned, position, settings, busy, onPracticeBuy, onPracticeSell, onCreateAlert, chartRequest, initialStrategy }) {
  const { width } = useWindowDimensions();
  const [mode, setMode] = useState(initialStrategy?'chart':'overview');
  const [sharesText, setSharesText] = useState('1');
  const [targetText, setTargetText] = useState('');
  const [quoteChanged,setQuoteChanged]=useState(false);
  useEffect(()=>{if(stock?.source==='market'&&(mode==='buy'||mode==='sell')){setMode('overview');setQuoteChanged(true);}},[stock?.price]);
  const shares = Math.max(0, Number(sharesText) || 0);
  const trade = stock ? estimateTrade(mode,shares,stock.price,cash,owned,settings,position) : null;
  const selling=mode==='sell';
  const target = targetText.replace(',', '.');
  const validTarget = /^\d+(\.\d{1,2})?$/.test(target) && Number(target)>0 && Number(target)<=1000000;

  const explanation = useMemo(() => {
    if (!stock) return '';
    return stock.change >= 0
      ? 'The reference price is higher than the previous reference point.'
      : 'The reference price is lower than the previous reference point.';
  }, [stock]);

  if (!stock || !visible) return null;

  const close = () => {
    setMode('overview');
    setSharesText('1');
    setTargetText('');
    onClose();
  };

  return (
    <Pressable style={styles.backdrop} onPress={close}>
      <Pressable onPress={() => {}} style={[styles.sheet, width < 620 && styles.sheetMobile, shadow]}>
          <View style={styles.header}>
            <View style={styles.identity}>
              <TickerBadge symbol={stock.ticker||stock.symbol} large />
              <View>
                <Text style={styles.symbol}>{stock.ticker||stock.symbol}</Text>
                <Text style={styles.name}>{stock.name} Â· {stock.sector}</Text>
              </View>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close company details" onPress={close} style={styles.closeButton}>
              <Text style={styles.closeText}>Close</Text>
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
            <View style={styles.quoteRow}>
              <View>
                <InfoLabel id="price" style={styles.price}>${stock.price.toFixed(2)}</InfoLabel>
                <Text style={[styles.change, { color: stock.change >= 0 ? colors.positive : colors.negative }]}>{stock.change >= 0 ? '+' : ''}{stock.change.toFixed(2)}% reference move</Text>
              </View>
              {stock.points&&<MiniChart points={stock.points} width={Math.max(46,Math.min(160,width-260))} height={72} negative={stock.change < 0} />}
            </View>

            <Text style={styles.explanation}>{stock.source==='market'?(stock.provider||'Market quote')+': '+new Date(stock.date).toLocaleString():explanation}</Text>
            {quoteChanged&&<Text style={styles.error}>The market price changed. Review the new price before placing an order.</Text>}
            {stock.stale&&<Text style={styles.error}>Last saved price. Trading requires a new quote.</Text>}
            <View style={styles.metrics}>
              <View style={styles.metric}><InfoLabel id="cap" style={styles.metricLabel}>Company value</InfoLabel><Text style={styles.metricValue}>{stock.marketCap||'Unavailable'}</Text><Text style={styles.metricHint}>Market capitalisation</Text></View>
              <View style={styles.metric}><InfoLabel id="pe" style={styles.metricLabel}>P/E ratio</InfoLabel><Text style={styles.metricValue}>{stock.pe||'Unavailable'}</Text><Text style={styles.metricHint}>Price compared with earnings</Text></View>
            </View>
            <View style={styles.summaryBox}>
              <Text style={styles.summaryTitle}>In simple terms</Text>
              <Text style={styles.summaryCopy}>{stock.description} All trades use simulated money.</Text>
            </View>

            <View style={styles.modeTabs}>
              {(owned?['overview','chart','buy','sell','alert']:['overview','chart','buy','alert']).map((item) => (
                <Pressable key={item} accessibilityRole="button" accessibilityState={{selected:item===mode}} onPress={() => {setMode(item);setQuoteChanged(false);}} style={[styles.modeTab, mode === item && styles.modeTabActive]}>
                  <Text style={[styles.modeText, mode === item && styles.modeTextActive]}>{item === 'buy' ? 'Practice buy' : item === 'sell' ? 'Practice sell' : item === 'alert' ? 'Set alert' : item==='chart'?'Chart':'Overview'}</Text>
                </Pressable>
              ))}
            </View>

            {mode==='chart'&&<AnalysisChart stock={stock} request={chartRequest} initialStrategy={initialStrategy}/>}
            {mode === 'overview' && (
              <View style={styles.actionPanel}>
                <InfoButton id="watchlist"/><Text style={styles.actionTitle}>{isWatched ? 'This company is on your watchlist.' : 'Keep this company easy to find.'}</Text>
                <PrimaryButton label={isWatched ? 'Remove from watchlist' : 'Add to watchlist'} secondary={isWatched} onPress={() => onToggleWatchlist(stock.symbol)} />
              </View>
            )}

            {(mode === 'buy'||selling) && (
              <View style={styles.actionPanel}>
                <Text style={styles.actionTitle}>{selling?'Sell practice units':'Buy practice units'}</Text>
                <Text style={styles.actionCopy}>{selling?owned+' units owned':'Available demo cash: $'+cash.toFixed(2)}</Text>
                <InfoButton id="leverage"/><Text style={styles.actionCopy}>{settings.leverage}:1 leverage for new positions</Text><InfoLabel id="quantity" style={styles.inputLabel}>Whole units</InfoLabel>
                <TextInput value={sharesText} onChangeText={setSharesText} keyboardType="number-pad" style={styles.input} accessibilityLabel="Number of practice shares" />
                <View style={styles.reviewRow}><Text style={styles.reviewLabel}>{selling?'Gross proceeds':'Share cost'}</Text><Text style={styles.reviewValue}>${trade.gross.toFixed(2)}</Text></View>
                <InfoButton id="commission"/><Text style={styles.actionCopy}>Commission ${trade.fee.toFixed(2)} · Margin ${trade.margin.toFixed(2)} · {selling?'Net proceeds':'Total cost'} ${trade.net.toFixed(2)} · Cash after ${trade.cashAfter.toFixed(2)}</Text>
                {!trade.valid && <Text style={styles.error}>Enter a whole share amount within your {selling?'holding':'available cash including commission'}.</Text>}
                <PrimaryButton label={`Confirm practice ${mode}`} disabled={!trade.valid||busy||stock.stale} onPress={() => (selling?onPracticeSell:onPracticeBuy)(stock.symbol,shares)} />
              </View>
            )}

            {mode === 'alert' && (
              <View style={styles.actionPanel}>
                <InfoLabel id="alert" style={styles.actionTitle}>Choose a price target</InfoLabel>
                <Text style={styles.actionCopy}>The prototype saves the condition but does not send real notifications.</Text>
                <Text style={styles.inputLabel}>Notify above</Text>
                <TextInput value={targetText} onChangeText={setTargetText} keyboardType="decimal-pad" placeholder={`${(stock.price * 1.05).toFixed(2)}`} placeholderTextColor={colors.textFaint} style={styles.input} accessibilityLabel="Alert target price" />
                {!!targetText && !validTarget && <Text style={styles.error}>Enter a price between $0.01 and $1,000,000 with up to two decimals.</Text>}
                <PrimaryButton label="Save practice alert" disabled={!validTarget} onPress={() => onCreateAlert(stock.symbol, Number(target))} />
              </View>
            )}
          </ScrollView>
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: { position: 'absolute', zIndex: 1000, elevation: 30, top: 0, right: 0, bottom: 0, left: 0, padding: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.78)' },
  sheet: { width: '100%', maxWidth: 620, maxHeight: '92%', borderRadius: 28, overflow: 'hidden', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderStrong },
  sheetMobile: { maxHeight: '96%', borderRadius: 22 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: 20, borderBottomWidth: 1, borderBottomColor: colors.border },
  identity: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  symbol: { color: colors.text, fontSize: 20, fontWeight: '900' },
  name: { marginTop: 4, color: colors.textMuted, fontSize: 12 },
  closeButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: colors.surfaceRaised },
  closeText: { color: colors.textMuted, fontSize: 11, fontWeight: '800' },
  body: { padding: 20, paddingBottom: 30 },
  quoteRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16 },
  price: { color: colors.text, fontSize: 34, fontWeight: '900', letterSpacing: -1.2 },
  change: { marginTop: 6, fontSize: 12, fontWeight: '800' },
  explanation: { marginTop: 14, color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  metrics: { flexDirection: 'row', gap: 10, marginTop: 18 },
  metric: { flex: 1, minHeight: 94, padding: 13, borderRadius: 15, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border },
  metricLabel: { color: colors.textMuted, fontSize: 10, fontWeight: '700' },
  metricValue: { marginTop: 7, color: colors.text, fontSize: 18, fontWeight: '900' },
  metricHint: { marginTop: 5, color: colors.textFaint, fontSize: 12, lineHeight: 17 },
  summaryBox: { marginTop: 12, padding: 15, borderRadius: 16, backgroundColor: colors.surfaceSoft },
  summaryTitle: { color: colors.primary, fontSize: 12, fontWeight: '900' },
  summaryCopy: { marginTop: 7, color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  modeTabs: { flexDirection: 'row', gap: 5, marginTop: 18, padding: 4, borderRadius: 14, backgroundColor: colors.canvas },
  modeTab: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderRadius: 11 },
  modeTabActive: { backgroundColor: colors.surfaceSoft },
  modeText: { color: colors.textFaint, fontSize: 11, fontWeight: '800' },
  modeTextActive: { color: colors.primary },
  actionPanel: { gap: 12, marginTop: 14, padding: 16, borderRadius: 18, backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.border },
  actionTitle: { color: colors.text, fontSize: 15, fontWeight: '800' },
  actionCopy: { color: colors.textMuted, fontSize: 11, lineHeight: 17 },
  inputLabel: { marginTop: 2, color: colors.textMuted, fontSize: 10, fontWeight: '800' },
  input: { height: 46, paddingHorizontal: 13, borderRadius: 13, color: colors.text, backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.borderStrong },
  reviewRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  reviewLabel: { color: colors.textMuted, fontSize: 11 },
  reviewValue: { color: colors.text, fontSize: 12, fontWeight: '900' },
  error: { color: colors.negative, fontSize: 10 },
});
