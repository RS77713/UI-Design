import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { colors } from '../theme';

export function PageHeader({ eyebrow, title, copy, action }) {
  return (
    <View style={styles.pageHeader}>
      <View style={styles.pageHeaderText}>
        {!!eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
        <Text style={styles.title}>{title}</Text>
        {!!copy && <Text style={styles.copy}>{copy}</Text>}
      </View>
      {action}
    </View>
  );
}

export function SectionHeader({ title, actionLabel, onAction }) {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {!!actionLabel && (
        <Pressable accessibilityRole="button" onPress={onAction} style={({ pressed }) => pressed && styles.pressed}>
          <Text style={styles.link}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

export function PrimaryButton({ label, onPress, secondary = false, disabled = false, small = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, secondary && styles.buttonSecondary, small && styles.buttonSmall, disabled && styles.buttonDisabled, pressed && !disabled && styles.pressed]}
    >
      <Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{label}</Text>
    </Pressable>
  );
}

export function DemoBadge() {
  return (
    <View style={styles.demoBadge}>
      <View style={styles.demoDot} />
      <Text style={styles.demoText}>Demo market data</Text>
    </View>
  );
}

export const commonStyles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 22, borderWidth: 1, borderColor: colors.border, padding: 20 },
});

const styles = StyleSheet.create({
  pageHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 18, marginBottom: 26 },
  pageHeaderText: { flex: 1 },
  eyebrow: { color: colors.primary, fontSize: 11, fontWeight: '900', letterSpacing: 1.3, marginBottom: 8 },
  title: { color: colors.text, fontSize: 30, lineHeight: 36, fontWeight: '800', letterSpacing: -1 },
  copy: { marginTop: 9, maxWidth: 620, color: colors.textMuted, fontSize: 14, lineHeight: 21 },
  sectionHeader: { minHeight: 34, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sectionTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  link: { color: colors.primary, fontSize: 13, fontWeight: '800' },
  button: { minHeight: 46, paddingHorizontal: 20, borderRadius: 14, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  buttonSecondary: { backgroundColor: colors.surfaceRaised, borderWidth: 1, borderColor: colors.borderStrong },
  buttonSmall: { minHeight: 38, paddingHorizontal: 15, borderRadius: 12 },
  buttonDisabled: { opacity: 0.45 },
  buttonText: { color: colors.ink, fontSize: 14, fontWeight: '900' },
  buttonTextSecondary: { color: colors.text },
  pressed: { opacity: 0.72 },
  demoBadge: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999, backgroundColor: colors.surfaceSoft, borderWidth: 1, borderColor: colors.border },
  demoDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.amber },
  demoText: { color: colors.textMuted, fontSize: 11, fontWeight: '700' },
});
