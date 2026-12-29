import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import LogoMark from './LogoMark';
import { colors } from '../theme';

export const navItems = [
  { key: 'home', label: 'Home', short: 'H' },
  { key: 'discover', label: 'Discover', short: 'D' },
  { key: 'portfolio', label: 'Portfolio', short: 'P' },
  { key: 'strategies', label: 'Strategies', short: 'S' },
  { key: 'alerts', label: 'Alerts', short: 'A' },
];

function NavButton({ item, active, onPress, compact = false }) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={({ pressed }) => [styles.navButton, compact && styles.navButtonCompact, active && styles.navButtonActive, pressed && styles.pressed]}
    >
      <View style={[styles.navIcon, active && styles.navIconActive]}>
        <Text style={[styles.navIconText, active && styles.navIconTextActive]}>{item.short}</Text>
      </View>
      <Text style={[styles.navLabel, active && styles.navLabelActive]}>{item.label}</Text>
    </Pressable>
  );
}

export function Sidebar({ activeTab, onChange }) {
  return (
    <View style={styles.sidebar}>
      <LogoMark />
      <View style={styles.sideNav}>
        {navItems.map((item) => (
          <NavButton key={item.key} item={item} active={activeTab === item.key} onPress={() => onChange(item.key)} />
        ))}
      </View>
      <View style={styles.practiceCard}>
        <Text style={styles.practiceEyebrow}>PRACTICE MODE</Text>
        <Text style={styles.practiceTitle}>Learn with zero risk</Text>
        <Text style={styles.practiceCopy}>Every trade in this prototype uses simulated money.</Text>
      </View>
      <Text style={styles.disclaimer}>Demo data • not financial advice</Text>
    </View>
  );
}

export function BottomNavigation({ activeTab, onChange }) {
  return (
    <View style={styles.bottomBar} accessibilityRole="tablist">
      {navItems.map((item) => (
        <NavButton key={item.key} item={item} compact active={activeTab === item.key} onPress={() => onChange(item.key)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: {
    width: 246,
    minHeight: '100%',
    paddingHorizontal: 24,
    paddingTop: 28,
    paddingBottom: 24,
    borderRightWidth: 1,
    borderRightColor: colors.border,
    backgroundColor: colors.surface,
  },
  sideNav: { marginTop: 46, gap: 8 },
  navButton: { height: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, borderRadius: 14 },
  navButtonCompact: { flex: 1, height: 58, flexDirection: 'column', justifyContent: 'center', gap: 3, paddingHorizontal: 2, borderRadius: 0 },
  navButtonActive: { backgroundColor: colors.surfaceSoft },
  pressed: { opacity: 0.72 },
  navIcon: { width: 30, height: 30, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceRaised },
  navIconActive: { backgroundColor: colors.primary },
  navIconText: { color: colors.textMuted, fontSize: 12, fontWeight: '800' },
  navIconTextActive: { color: colors.ink },
  navLabel: { color: colors.textMuted, fontSize: 14, fontWeight: '700' },
  navLabelActive: { color: colors.text },
  practiceCard: { marginTop: 'auto', padding: 16, borderRadius: 18, backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.border },
  practiceEyebrow: { color: colors.primary, fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  practiceTitle: { marginTop: 9, color: colors.text, fontSize: 15, fontWeight: '800' },
  practiceCopy: { marginTop: 6, color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  disclaimer: { marginTop: 14, color: colors.textFaint, fontSize: 10, textAlign: 'center' },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 72,
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingBottom: 4,
  },
});
