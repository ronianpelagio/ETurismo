import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Animated,
  Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';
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
    goldGlow: t.goldGlow,
    border: t.border,
    borderGold: t.borderGold,
    crimson: t.crimson,
    deep: t.deep,
  };
}

type DevotionalScreen = 'hub' | 'stations' | 'rosary';

// Shared devotional ornament — a small gold cross used as a divider motif
function Ornament({ color = '#D4B567' }: { color?: string }) {
  return (
    <View style={st.ornamentRow}>
      <View style={[st.ornamentRule, { backgroundColor: C.borderGold }]} />
      <Text style={[st.ornamentGlyph, { color }]}>✝</Text>
      <View style={[st.ornamentRule, { backgroundColor: C.borderGold }]} />
    </View>
  );
}

// Shared section label — mirrors the labeled sections inside the detail sheets
function SectionLabel({ label, color }: { label: string; color: string }) {
  return (
    <View style={st.sectionLabelRow}>
      <View style={[st.sectionDot, { backgroundColor: color }]} />
      <Text style={[st.sectionLabel, { color }]}>{label}</Text>
    </View>
  );
}

const HUB_HERO = require('../../assets/covers/glorious-cover.png');

const DEVOTIONALS = [
  {
    id: 'stations' as const,
    title: 'Stations of the Cross',
    subtitle:
      'Walk the Via Dolorosa with Christ through 14 stations of reflection and prayer.',
    icon: 'git-network-outline' as const,
    color: '#8B1A2F',
    colorLight: 'rgba(139,26,47,0.1)',
    colorBorder: 'rgba(139,26,47,0.25)',
    cover: require('../../assets/stations/stations-cover.png'),
    stats: '14 Stations',
    tradition: 'Lenten Devotion',
  },
  {
    id: 'rosary' as const,
    title: 'Mysteries of the Rosary',
    subtitle: 'Meditate on the life of Christ through 20 mysteries across 4 sets.',
    icon: 'ellipse-outline' as const,
    color: '#B08A2E',
    colorLight: 'rgba(176,138,46,0.1)',
    colorBorder: 'rgba(176,138,46,0.25)',
    cover: require('../../assets/Rosary/rosary-cover.png'),
    stats: '4 Sets · 20 Mysteries',
    tradition: 'Marian Devotion',
  },
];

// ── Devotional Card ────────────────────────────────────────────────────────────
function DevotionalCard({
  item,
  onPress,
}: {
  item: typeof DEVOTIONALS[number];
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={onPress}
      onPressIn={() =>
        Animated.spring(scale, { toValue: 0.98, useNativeDriver: true, tension: 300, friction: 10 }).start()
      }
      onPressOut={() =>
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 300, friction: 10 }).start()
      }
      accessibilityRole="button"
      accessibilityLabel={item.title}
    >
      <Animated.View
        style={[
          st.card,
          { backgroundColor: C.raised, borderColor: C.border, transform: [{ scale }] },
        ]}
      >
        {/* Cover */}
        <View>
          <Image source={item.cover} style={st.cardCover} resizeMode="cover" />
          <LinearGradient
            colors={['rgba(10,5,3,0.1)', 'rgba(10,5,3,0.8)']}
            locations={[0.35, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={st.cardCoverOverlay}>
            <View style={st.cardIconChip}>
              <Ionicons name={item.icon} size={18} color="#fff" />
            </View>
            <Text style={st.cardTitle}>{item.title}</Text>
            <View style={st.cardCoverPills}>
              <View style={[st.cardPillDark, { borderColor: item.color }]}>
                <Ionicons name="layers-outline" size={10} color="#fff" />
                <Text style={st.cardPillDarkText}>{item.stats}</Text>
              </View>
              <View style={[st.cardPillDark, { borderColor: item.color }]}>
                <Ionicons name="ribbon-outline" size={10} color="#fff" />
                <Text style={st.cardPillDarkText}>{item.tradition}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Body */}
        <View style={st.cardBody}>
          <Text style={[st.cardSubtitle, { color: C.inkMid }]}>{item.subtitle}</Text>
          <View style={st.cardOpenRow}>
            <View style={[st.cardOpenChip, { backgroundColor: item.colorLight, borderColor: item.colorBorder }]}>
              <Ionicons name="book-outline" size={12} color={item.color} />
              <Text style={[st.cardOpenText, { color: item.color }]}>OPEN GUIDE</Text>
            </View>
            <View style={[st.cardArrow, { backgroundColor: item.color }]}>
              <Ionicons name="chevron-forward" size={14} color="#fff" />
            </View>
          </View>
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

// ── Main Screen ────────────────────────────────────────────────────────────────
export default function DevotionalHub({
  onBack,
  initialScreen,
}: {
  onBack: () => void;
  initialScreen?: DevotionalScreen;
}) {
  const { theme } = useAppTheme();
  C = buildC(theme);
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
        <View style={[st.guidesPill, { backgroundColor: C.goldSoft, borderColor: C.borderGold }]}>
          <Ionicons name="library-outline" size={11} color={C.gold} />
          <Text style={[st.guidesPillText, { color: C.gold }]}>2 GUIDES</Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[st.scroll, { paddingBottom: insets.bottom + 100 }]}
      >
        {/* Hero banner */}
        <View style={st.heroBlock}>
          <View style={[st.heroCard, { borderColor: C.border }]}>
            <Image source={HUB_HERO} style={st.heroArt} resizeMode="cover" />
            <LinearGradient
              colors={['rgba(10,5,3,0.1)', 'rgba(10,5,3,0.82)']}
              locations={[0.3, 1]}
              style={StyleSheet.absoluteFill}
            />
            <View style={st.heroOverlay}>
              <View style={st.heroIcon}>
                <Ionicons name="flower-outline" size={18} color="#E8C46A" />
              </View>
              <Text style={st.heroTitle}>Pray &amp; Reflect</Text>
              <Text style={st.heroSubtitle}>Two great Catholic devotions for your visit</Text>
            </View>
          </View>

          <Ornament />

          <Text style={[st.heroBody, { color: C.inkMid }]}>
            Enrich your visit with these two great Catholic devotional practices. Walk the
            Stations of the Cross or meditate on the Mysteries of the Rosary — each one
            a path deeper into the life of Christ.
          </Text>
        </View>

        {/* Cards */}
        <SectionLabel label="CHOOSE A DEVOTION" color="#B08A2E" />
        <View style={st.cardsWrap}>
          {DEVOTIONALS.map(item => (
            <DevotionalCard key={item.id} item={item} onPress={() => setScreen(item.id)} />
          ))}
        </View>

        {/* Quick note */}
        <View style={[st.noteCard, { backgroundColor: C.goldSoft, borderColor: C.borderGold }]}>
          <View style={st.noteIcon}>
            <Ionicons name="information-circle-outline" size={16} color={C.gold} />
          </View>
          <Text style={[st.noteText, { color: C.inkMid }]}>
            These devotionals are designed to be used in a self-guided manner. You can pause,
            reflect, and pray at your own pace. For a more immersive experience, consider using
            headphones or a quiet space.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

let C = buildC(THEMES.light);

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
  heroBlock: {
    paddingTop: 16,
    paddingBottom: 6,
    gap: 16,
  },
  ornamentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'center',
    marginTop: 2,
  },
  ornamentRule: {
    width: 34,
    height: 1,
    borderRadius: 1,
  },
  ornamentGlyph: {
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '600',
  },
  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 6,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  sectionDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sectionLabel: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 2.5,
  },
  cardsWrap: {},
  guidesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 50,
    borderWidth: 1,
  },
  guidesPillText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroArt: {
    width: '100%',
    height: 190,
  },
  heroOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    gap: 5,
  },
  heroIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(212,181,103,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  heroTitle: {
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: -0.3,
    color: '#fff',
  },
  heroSubtitle: {
    fontSize: 11.5,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
    letterSpacing: 0.3,
  },
  heroBody: {
    fontSize: 13.5,
    lineHeight: 21,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 10,
    elevation: 2,
  },
  cardCover: {
    width: '100%',
    height: 150,
  },
  cardCoverOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 14,
    gap: 7,
  },
  cardIconChip: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(10,5,3,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: -0.3,
    color: '#fff',
  },
  cardCoverPills: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
  },
  cardPillDark: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 50,
    borderWidth: 1,
    backgroundColor: 'rgba(10,5,3,0.45)',
  },
  cardPillDarkText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  cardBody: {
    padding: 14,
    gap: 12,
  },
  cardSubtitle: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  cardOpenRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardOpenChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 50,
    borderWidth: 1,
  },
  cardOpenText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  cardArrow: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  noteCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginTop: 4,
  },
  noteIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(212,181,103,0.12)',
    flexShrink: 0,
  },
  noteText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 19,
  },
});
