import React, { useMemo, useState } from 'react';
import { View, Text, Pressable, StyleSheet, useWindowDimensions, Platform } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Sidebar, BottomNavigation } from './src/components/AppNavigation';
import LogoMark from './src/components/LogoMark';
import StockDetailModal from './src/components/StockDetailModal';
import HomeScreen from './src/screens/HomeScreen';
import DiscoverScreen from './src/screens/DiscoverScreen';
import PortfolioScreen from './src/screens/PortfolioScreen';
import AlertsScreen from './src/screens/AlertsScreen';
import { colors } from './src/theme';
import { stocks, initialWatchlist, initialHoldings, initialAlerts } from './src/data/marketData';

function AppShell() {
  const { width } = useWindowDimensions();
  const desktop = width >= 900;
  const [activeTab, setActiveTab] = useState('home');
  const [selectedSymbol, setSelectedSymbol] = useState(null);
  const [watchlist, setWatchlist] = useState(initialWatchlist);
  const [holdings, setHoldings] = useState(initialHoldings);
  const [alerts, setAlerts] = useState(initialAlerts);
  const [cash, setCash] = useState(1000);
  const [toast, setToast] = useState('');
  const selectedStock = useMemo(() => stocks.find((stock) => stock.symbol === selectedSymbol), [selectedSymbol]);

  const showToast = (message) => {
    setToast(message);
    setTimeout(() => setToast(''), 2600);
  };

  const toggleWatchlist = (symbol) => {
    setWatchlist((current) => {
      const exists = current.includes(symbol);
      showToast(exists ? `${symbol} removed from your watchlist` : `${symbol} added to your watchlist`);
      return exists ? current.filter((item) => item !== symbol) : [...current, symbol];
    });
  };

  const practiceBuy = (symbol, shares) => {
    const stock = stocks.find((item) => item.symbol === symbol);
    if (!stock) return;
    const cost = stock.price * shares;
    if (cost > cash || shares <= 0) return;
    setCash((value) => value - cost);
    setHoldings((current) => {
      const existing = current.find((item) => item.symbol === symbol);
      if (!existing) return [...current, { symbol, shares, averagePrice: stock.price }];
      const totalShares = existing.shares + shares;
      const averagePrice = ((existing.shares * existing.averagePrice) + cost) / totalShares;
      return current.map((item) => item.symbol === symbol ? { ...item, shares: totalShares, averagePrice } : item);
    });
    showToast(`Practice buy confirmed: ${shares} ${symbol} share${shares === 1 ? '' : 's'}`);
  };

  const createAlert = (symbol, target) => {
    setAlerts((current) => [
      ...current.filter((item) => !(item.symbol === symbol && item.target === target)),
      { id: `${symbol}-${target}-${Date.now()}`, symbol, target, direction: 'above', enabled: true },
    ]);
    showToast(`Practice alert saved for ${symbol}`);
  };

  const renderScreen = () => {
    const shared = { onChangeTab: setActiveTab };
    if (activeTab === 'discover') return <DiscoverScreen onOpenStock={setSelectedSymbol} />;
    if (activeTab === 'portfolio') return <PortfolioScreen {...shared} holdings={holdings} cash={cash} />;
    if (activeTab === 'alerts') return <AlertsScreen {...shared} alerts={alerts} onToggle={(id) => setAlerts((current) => current.map((item) => item.id === id ? { ...item, enabled: !item.enabled } : item))} onRemove={(id) => setAlerts((current) => current.filter((item) => item.id !== id))} />;
    return <HomeScreen {...shared} watchlist={watchlist} holdings={holdings} onOpenStock={setSelectedSymbol} />;
  };

  return (
    <SafeAreaView style={styles.safe} edges={desktop ? ['top', 'bottom'] : ['top']}>
      <View style={styles.app}>
        {desktop && <Sidebar activeTab={activeTab} onChange={setActiveTab} />}
        <View style={styles.main}>
          {!desktop && (
            <View style={styles.mobileHeader}>
              <LogoMark />
              <View style={styles.demoPill}><Text style={styles.demoPillText}>PRACTICE</Text></View>
            </View>
          )}
          <View style={[styles.page, desktop ? styles.pageDesktop : styles.pageMobile]}>{renderScreen()}</View>
        </View>
        {!desktop && <BottomNavigation activeTab={activeTab} onChange={setActiveTab} />}
        {!!toast && (
          <Pressable onPress={() => setToast('')} style={[styles.toast, desktop ? styles.toastDesktop : styles.toastMobile]} accessibilityRole="alert">
            <Text style={styles.toastText}>{toast}</Text>
          </Pressable>
        )}
        <StockDetailModal
          stock={selectedStock}
          visible={!!selectedStock}
          onClose={() => setSelectedSymbol(null)}
          isWatched={!!selectedStock && watchlist.includes(selectedStock.symbol)}
          onToggleWatchlist={toggleWatchlist}
          cash={cash}
          onPracticeBuy={practiceBuy}
          onCreateAlert={createAlert}
        />
      </View>
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AppShell />
    </SafeAreaProvider>
  );
}

if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.title = 'StockStart - Beginner investing practice';
  document.body.style.backgroundColor = colors.canvas;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.canvas },
  app: { flex: 1, minHeight: Platform.OS === 'web' ? '100vh' : undefined, flexDirection: 'row', backgroundColor: colors.canvas },
  main: { flex: 1 },
  mobileHeader: { height: 66, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  demoPill: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.surfaceSoft },
  demoPillText: { color: colors.primary, fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  page: { flex: 1, width: '100%', alignSelf: 'center' },
  pageDesktop: { maxWidth: 1240, paddingHorizontal: 34, paddingTop: 32 },
  pageMobile: { paddingHorizontal: 16, paddingTop: 22, paddingBottom: 72 },
  toast: { position: 'absolute', zIndex: 50, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 14, backgroundColor: colors.primary, borderWidth: 1, borderColor: colors.primaryDark },
  toastDesktop: { right: 28, bottom: 28 },
  toastMobile: { left: 16, right: 16, bottom: 84 },
  toastText: { color: colors.ink, fontSize: 12, fontWeight: '900', textAlign: 'center' },
});
