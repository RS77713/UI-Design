import React from 'react';
import { ScrollView, View, Text, Pressable, StyleSheet } from 'react-native';
import { PageHeader, SectionHeader, commonStyles } from '../components/Common';
import {InfoButton} from '../components/InfoButton';
import { TickerBadge } from '../components/StockRow';
import { findStock } from '../data/marketData';
import { colors } from '../theme';

export default function AlertsScreen({ alerts, instruments, onToggle, onRemove, onChangeTab }) {
  return (
    <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <PageHeader eyebrow="PRICE ALERTS" title="Let the target come to you." copy="Targets are saved to your account. No external notifications are sent." />
      <View style={[commonStyles.card, styles.alertsCard]}>
        <InfoButton id="alert"/><SectionHeader title="Your alerts" actionLabel="Add from Discover" onAction={() => onChangeTab('discover')} />
        {alerts.length ? alerts.map((alert) => {
          const stock = instruments[alert.symbol]||findStock(alert.symbol);
          return (
            <View key={alert.id} style={styles.alertRow}>
              <View style={styles.identity}>
                <TickerBadge symbol={alert.symbol} />
                <View style={styles.identityText}>
                  <Text style={styles.symbol}>{stock?.ticker||alert.symbol}</Text>
                  <Text style={styles.description}>Notify when price is {alert.direction} ${Number(alert.target).toFixed(2)}</Text>
                  {!!stock && <Text style={styles.current}>{!alert.enabled?'Paused':stock.price>alert.target?'Target exceeded':'Below or at target'} · ${stock.price.toFixed(2)}</Text>}
                </View>
              </View>
              <View style={styles.actions}>
                <Pressable accessibilityLabel={alert.symbol+' alert above '+alert.target} accessibilityRole="switch" accessibilityState={{ checked: alert.enabled }} onPress={() => onToggle(alert.id)} style={[styles.switch, alert.enabled && styles.switchOn]}>
                  <View style={[styles.thumb, alert.enabled && styles.thumbOn]} />
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => onRemove(alert.id)} style={styles.removeButton}>
                  <Text style={styles.removeText}>Remove</Text>
                </Pressable>
              </View>
            </View>
          );
        }) : (
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>No alerts yet</Text>
            <Text style={styles.emptyCopy}>Open a company in Discover and choose Set alert.</Text>
          </View>
        )}
      </View>
      <View style={[commonStyles.card, styles.helpCard]}>
        <Text style={styles.helpKicker}>HOW IT HELPS</Text>
        <Text style={styles.helpTitle}>A target turns a vague idea into a clear condition.</Text>
        <Text style={styles.helpCopy}>For example: “Tell me if AAPL moves above $160.” A real app would check live data and send a notification. This prototype demonstrates only the interaction.</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: 110 },
  alertsCard: {},
  alertRow: { minHeight: 92, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 15, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.border },
  identity: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  identityText: { flex: 1 },
  symbol: { color: colors.text, fontSize: 15, fontWeight: '800' },
  description: { marginTop: 4, color: colors.textMuted, fontSize: 12 },
  current: { marginTop: 4, color: colors.textFaint, fontSize: 10 },
  actions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  switch: { width: 44, height: 25, borderRadius: 15, padding: 3, backgroundColor: colors.borderStrong },
  switchOn: { backgroundColor: colors.primary },
  thumb: { width: 19, height: 19, borderRadius: 10, backgroundColor: colors.textMuted },
  thumbOn: { marginLeft: 19, backgroundColor: colors.ink },
  removeButton: { paddingVertical: 7, paddingHorizontal: 9 },
  removeText: { color: colors.negative, fontSize: 11, fontWeight: '800' },
  empty: { alignItems: 'center', paddingVertical: 48 },
  emptyTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  emptyCopy: { marginTop: 8, color: colors.textMuted, fontSize: 12, textAlign: 'center' },
  helpCard: { marginTop: 18, backgroundColor: colors.surfaceRaised },
  helpKicker: { color: colors.primary, fontSize: 10, fontWeight: '900', letterSpacing: 1.1 },
  helpTitle: { marginTop: 12, maxWidth: 650, color: colors.text, fontSize: 20, lineHeight: 27, fontWeight: '800' },
  helpCopy: { marginTop: 9, maxWidth: 760, color: colors.textMuted, fontSize: 13, lineHeight: 20 },
});
