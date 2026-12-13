import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import { useAppTheme } from '../../../context/ThemeContext';
import { THEMES } from '../../../constants/themes';
import { StatusBar } from 'expo-status-bar';
import { Enter, Press, GrowLine, Float } from '../../../features/motion';
function buildC(t: typeof THEMES[keyof typeof THEMES]) {
  return { bg: t.bg, surface: t.surface, ink: t.ink, inkMid: t.inkMid, inkLight: t.inkDim, gold: t.gold, goldSoft: t.goldSoft, border: t.border, error: t.crimson, success: t.teal, raised: t.raised };
}
let C = buildC(THEMES.light);
let styles: ReturnType<typeof getStyles>;

export default function SettingPlaceholder({
  title,
  onBack,
}: {
  title: string;
  onBack?: () => void;
}) {
  const { theme } = useAppTheme(); C = buildC(theme); styles = getStyles(C);
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <Enter from="top" distance={14} delay={60} style={styles.header}>
        <Press onPress={onBack} style={styles.backBtn} activeOpacity={0.7}>
        <Ionicons name="chevron-back" size={20} color={C.ink} />
        </Press>
        <Text style={styles.title}>{title}</Text>
        <View style={{ width: 40 }} />
      </Enter>

      <GrowLine style={styles.divider} delay={250} />

      <View style={styles.body}>
        <Enter from="zoom" delay={350}>
          <View style={styles.card}>
            <Float distance={4} style={{ alignSelf: 'flex-start', marginBottom: 10 }}>
              <Ionicons name="hourglass-outline" size={22} color={C.gold} />
            </Float>
            <Text style={styles.cardEyebrow}>Coming Soon</Text>
            <Text style={styles.cardText}>This Settings screen is not implemented yet.</Text>
          </View>
        </Enter>
      </View>
    </SafeAreaView>
  );
}

function getStyles(C: ReturnType<typeof buildC>) { return StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.bg },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 10,
  },

  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.surface,
    borderWidth: 1,
    borderColor: C.border,
    justifyContent: 'center',
    alignItems: 'center',
  },

  title: {
    fontSize: 18,
    fontWeight: '800',
    color: C.ink,
  },

  divider: {
    height: 3,
    backgroundColor: C.gold,
    marginHorizontal: 18,
    borderRadius: 2,
    marginBottom: 6,
  },

  body: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },

  card: {
    backgroundColor: C.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
  },

  cardEyebrow: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2.5,
    color: C.gold,
    textTransform: 'uppercase',
    marginBottom: 10,
  },

  cardText: {
    fontSize: 14,
    color: C.inkMid,
    lineHeight: 20,
  },
});
}
