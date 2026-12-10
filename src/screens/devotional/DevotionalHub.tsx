import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useAppTheme } from '../../context/ThemeContext';
import { THEMES } from '../../constants/themes';
import StationsOfTheCross from './StationsOfTheCross';
import MysteriesOfRosary from './MysteriesOfRosary';

function buildC(t: typeof THEMES[keyof typeof THEMES]) {
  return {
    bg: t.bg,
    surface: t.surface,
    raised: t.raised,
    ink: t.ink,
    inkMid: t.inkMid,
    inkDim: t.inkDim,
    gold: t.gold,
    goldSoft: t.goldSoft,
    border: t.border,
    borderGold: t.borderGold,
    deep: t.deep,
  };
}

type DevotionalScreen = 'hub' | 'stations' | 'rosary';

const DEVOTIONALS = [
  {
    id: 'stations' as const,
    title: 'Stations of the Cross',
    subtitle: 'Walk the Via Dolorosa with Christ through 14 stations of reflection and prayer.',
    icon: 'git-network-outline' as const,
    color: '#8B1A2F',
    colorLight: 'rgba(139,26,47,0.1)',
    colorBorder: 'rgba(139,26,47,0.25)',
    stations: '14 Stations',
    tradition: 'Lenten Devotion',
  },
  {
    id: 'rosary' as const,
    title: 'Mysteries of the Rosary',
    subtitle: 'Meditate on the life of Christ through 20 mysteries across 4 sets.',
    icon: 'ellipse-outline' as const,
    color: '#D4B567',
    colorLight: 'rgba(212,181,103,0.1)',
    colorBorder: 'rgba(212,181,103,0.25)',
    stations: '4 Sets · 20 Mysteries',
    tradition: 'Marian Devotion',
  },
];

export default function DevotionalHub({ onBack, initialScreen }: { onBack: () => void; initialScreen?: DevotionalScreen }) {
  const { theme } = useAppTheme();
  const C = buildC(theme);
  const insets = useSafeAreaInsets();
  const [screen, setScreen] = useState<DevotionalScreen>(initialScreen ?? 'hub');

  if (screen === 'stations') {
    return <StationsOfTheCross onBack={() => setScreen('hub')} />;
  }

  if (screen === 'rosary') {
    return <MysteriesOfRosary onBack={() => setScreen('hub')} />;
  }

  return (
    <SafeAreaView style={[st.root, { backgroundColor: C.bg }]} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={[st.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={onBack} style={st.backBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={C.ink} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[st.eyebrow, { color: C.gold }]}>SACRED HERITAGE</Text>
          <Text style={[st.headerTitle, { color: C.ink }]}>Devotional Guide</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[st.scroll, { paddingBottom: insets.bottom + 100 }]}
      >
        {/* Intro */}
        <View style={st.intro}>
          <View
            style={[
              st.introIconWrap,
              { backgroundColor: 'rgba(212,181,103,0.1)', borderColor: 'rgba(212,181,103,0.25)' },
            ]}
          >
            <Ionicons name="flower-outline" size={26} color={C.gold} />
          </View>
          <Text style={[st.introTitle, { color: C.ink }]}>Pray &amp; Reflect</Text>
          <Text style={[st.introBody, { color: C.inkMid }]}>
            Enrich your visit with these two great Catholic devotional practices. Walk the
            Stations of the Cross or meditate on the Mysteries of the Rosary — each one
            a path deeper into the life of Christ.
          </Text>
        </View>

        {/* Cards */}
        {DEVOTIONALS.map(item => (
          <TouchableOpacity
            key={item.id}
            style={[st.card, { backgroundColor: C.surface, borderColor: C.border }]}
            onPress={() => setScreen(item.id)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={item.title}
          >
            {/* Icon area */}
            <View
              style={[
                st.cardIcon,
                { backgroundColor: item.colorLight, borderColor: item.colorBorder },
              ]}
            >
              <Ionicons name={item.icon} size={28} color={item.color} />
            </View>

            {/* Text */}
            <View style={st.cardContent}>
              <View style={st.cardTopRow}>
                <Text style={[st.cardTitle, { color: C.ink }]}>{item.title}</Text>
                <Ionicons name="chevron-forward" size={18} color={C.inkDim} />
              </View>
              <Text style={[st.cardSubtitle, { color: C.inkMid }]}>{item.subtitle}</Text>
              <View style={st.cardPillRow}>
                <View
                  style={[
                    st.cardPill,
                    { backgroundColor: item.colorLight, borderColor: item.colorBorder },
                  ]}
                >
                  <Ionicons name="layers-outline" size={10} color={item.color} />
                  <Text style={[st.cardPillText, { color: item.color }]}>{item.stations}</Text>
                </View>
                <View
                  style={[
                    st.cardPill,
                    { backgroundColor: item.colorLight, borderColor: item.colorBorder },
                  ]}
                >
                  <Ionicons name="ribbon-outline" size={10} color={item.color} />
                  <Text style={[st.cardPillText, { color: item.color }]}>{item.tradition}</Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        {/* Quick note */}
        <View style={[st.noteCard, { backgroundColor: C.surface, borderColor: C.border }]}>
          <Ionicons name="information-circle-outline" size={16} color={C.inkDim} />
          <Text style={[st.noteText, { color: C.inkMid }]}>
            These devotionals are offline-available and do not require an internet connection.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 2.5,
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  scroll: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
  intro: {
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingTop: 20,
    paddingBottom: 24,
    gap: 10,
  },
  introIconWrap: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: 4,
  },
  introTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  introBody: {
    fontSize: 13.5,
    lineHeight: 21,
    textAlign: 'center',
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 14,
    padding: 18,
    gap: 14,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 10,
    elevation: 2,
  },
  cardIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  cardContent: {
    gap: 6,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
    flex: 1,
  },
  cardSubtitle: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  cardPillRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  cardPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 50,
    borderWidth: 1,
  },
  cardPillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    marginTop: 4,
  },
  noteText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 19,
  },
});
