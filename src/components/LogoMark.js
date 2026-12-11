import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors } from '../theme';

export default function LogoMark({ compact = false }) {
  return (
    <View style={styles.row} accessibilityLabel="StockStart">
      <View style={[styles.mark, compact && styles.markCompact]}>
        <View style={[styles.bar, styles.barOne]} />
        <View style={[styles.bar, styles.barTwo]} />
        <View style={[styles.bar, styles.barThree]} />
      </View>
      {!compact && (
        <Text style={styles.name}>
          Stock<Text style={styles.accent}>Start</Text>
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  mark: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 3,
    paddingBottom: 8,
  },
  markCompact: { width: 32, height: 32, borderRadius: 10, paddingBottom: 7 },
  bar: { width: 4, borderRadius: 3, backgroundColor: colors.ink },
  barOne: { height: 8 },
  barTwo: { height: 14 },
  barThree: { height: 20 },
  name: { color: colors.text, fontSize: 22, fontWeight: '800', letterSpacing: -0.6 },
  accent: { color: colors.primary },
});
