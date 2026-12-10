import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  FlatList,
  Modal,
  Animated,
  Dimensions,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useAppTheme } from '../../context/ThemeContext';
import { THEMES } from '../../constants/themes';
import { STATIONS_OF_THE_CROSS, type Station } from '../../features/devotional/data/stationsOfTheCross';

const { height: H } = Dimensions.get('window');

// ── Theme ─────────────────────────────────────────────────────────────────────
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
let C = buildC(THEMES.light);

// Crimson is the traditional colour for Stations of the Cross
const ACCENT = '#8B1A2F';
const ACCENT_LIGHT = 'rgba(139,26,47,0.1)';
const ACCENT_BORDER = 'rgba(139,26,47,0.25)';

// ── Station Detail Modal ───────────────────────────────────────────────────────
function StationModal({
  station,
  onClose,
  onNext,
  onPrev,
}: {
  station: Station | null;
  onClose: () => void;
  onNext?: () => void;
  onPrev?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(H)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!station) return;
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 12,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 280,
        useNativeDriver: true,
      }),
    ]).start();
  }, [station]);

  const dismiss = useCallback(() => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: H,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  }, [onClose]);

  if (!station) return null;

  return (
    <Modal
      transparent
      animationType="none"
      visible={!!station}
      onRequestClose={dismiss}
      statusBarTranslucent
    >
      {/* Backdrop */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,5,3,0.75)', opacity: fadeAnim }]}
      >
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={dismiss} activeOpacity={1} />
      </Animated.View>

      {/* Sheet */}
      <Animated.View
        style={[
          ms.sheet,
          {
            backgroundColor: C.bg,
            transform: [{ translateY: slideAnim }],
            paddingBottom: insets.bottom + 16,
          },
        ]}
      >
        {/* Header band */}
        <View style={[ms.headerBand, { borderBottomColor: C.border }]}>
          <View style={ms.handle} />
          <View style={ms.headerRow}>
            <View style={[ms.stationBadge, { backgroundColor: ACCENT }]}>
              <Text style={ms.stationBadgeText}>STATION {station.number}</Text>
            </View>
            <TouchableOpacity onPress={dismiss} style={ms.closeBtn} activeOpacity={0.8}>
              <Ionicons name="close" size={18} color={C.inkMid} />
            </TouchableOpacity>
          </View>
          <Text style={[ms.title, { color: C.ink }]}>{station.title}</Text>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={ms.body}
          bounces={false}
        >
          {/* Scripture */}
          <View style={[ms.scriptureCard, { backgroundColor: ACCENT_LIGHT, borderColor: ACCENT_BORDER }]}>
            <Ionicons name="book-outline" size={16} color={ACCENT} style={{ marginBottom: 8 }} />
            <Text style={[ms.scriptureText, { color: C.ink }]}>{station.scripture}</Text>
            <Text style={ms.scriptureRef}>{station.scriptureRef}</Text>
          </View>

          {/* Reflection */}
          <View style={ms.section}>
            <View style={ms.sectionLabelRow}>
              <View style={[ms.sectionDot, { backgroundColor: ACCENT }]} />
              <Text style={[ms.sectionLabel, { color: ACCENT }]}>REFLECTION</Text>
            </View>
            <Text style={[ms.bodyText, { color: C.inkMid }]}>{station.reflection}</Text>
          </View>

          {/* Prayer */}
          <View style={[ms.prayerCard, { backgroundColor: C.surface, borderColor: C.border }]}>
            <View style={ms.sectionLabelRow}>
              <Ionicons name="hand-left-outline" size={14} color={ACCENT} />
              <Text style={[ms.sectionLabel, { color: ACCENT }]}>PRAYER</Text>
            </View>
            <Text style={[ms.prayerText, { color: C.ink }]}>{station.prayer}</Text>
          </View>
        </ScrollView>

        {/* Navigation footer */}
        <View style={[ms.footer, { borderTopColor: C.border }]}>
          <TouchableOpacity
            onPress={() => { onPrev?.(); }}
            disabled={!onPrev}
            style={[ms.navBtn, !onPrev && ms.navBtnDisabled, { borderColor: onPrev ? ACCENT : C.border }]}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={18} color={onPrev ? ACCENT : C.inkDim} />
            <Text style={[ms.navBtnText, { color: onPrev ? ACCENT : C.inkDim }]}>Prev</Text>
          </TouchableOpacity>

          <View style={ms.stepsRow}>
            {STATIONS_OF_THE_CROSS.map((_, i) => (
              <View
                key={i}
                style={[
                  ms.stepDot,
                  {
                    backgroundColor:
                      i + 1 === station.number ? ACCENT : C.border,
                    width: i + 1 === station.number ? 18 : 5,
                  },
                ]}
              />
            ))}
          </View>

          <TouchableOpacity
            onPress={() => { onNext?.(); }}
            disabled={!onNext}
            style={[
              ms.navBtn,
              !onNext && ms.navBtnDisabled,
              { borderColor: onNext ? C.ink : C.border, backgroundColor: onNext ? C.ink : C.bg },
            ]}
            activeOpacity={0.8}
          >
            <Text style={[ms.navBtnText, { color: onNext ? '#fff' : C.inkDim }]}>Next</Text>
            <Ionicons name="chevron-forward" size={18} color={onNext ? '#fff' : C.inkDim} />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

const ms = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: H * 0.92,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: -6 },
    shadowRadius: 20,
    elevation: 24,
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.12)',
    marginTop: 10,
    marginBottom: 12,
  },
  headerBand: {
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  stationBadge: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 50,
  },
  stationBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    color: '#fff',
    letterSpacing: 1.5,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
    lineHeight: 26,
  },
  body: {
    padding: 20,
    gap: 20,
    paddingBottom: 8,
  },
  scriptureCard: {
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  scriptureText: {
    fontSize: 15,
    lineHeight: 23,
    fontStyle: 'italic',
    fontWeight: '600',
    marginBottom: 8,
  },
  scriptureRef: {
    fontSize: 11,
    fontWeight: '800',
    color: ACCENT,
    letterSpacing: 0.5,
  },
  section: {
    gap: 10,
  },
  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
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
  bodyText: {
    fontSize: 14,
    lineHeight: 23,
    textAlign: 'justify',
  },
  prayerCard: {
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    gap: 10,
  },
  prayerText: {
    fontSize: 14,
    lineHeight: 23,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: 1,
  },
  navBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1.2,
  },
  navBtnDisabled: {
    opacity: 0.4,
  },
  navBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  stepsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    flexWrap: 'wrap',
  },
  stepDot: {
    height: 5,
    borderRadius: 3,
  },
});

// ── Station Card ───────────────────────────────────────────────────────────────
function StationCard({
  station,
  onPress,
  visited,
}: {
  station: Station;
  onPress: () => void;
  visited: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;

  return (
    <TouchableOpacity
      activeOpacity={1}
      onPress={onPress}
      onPressIn={() =>
        Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, tension: 300, friction: 10 }).start()
      }
      onPressOut={() =>
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, tension: 300, friction: 10 }).start()
      }
      accessibilityRole="button"
      accessibilityLabel={`Station ${station.number}: ${station.title}`}
    >
      <Animated.View
        style={[
          sc.card,
          { backgroundColor: C.surface, borderColor: visited ? ACCENT_BORDER : C.border },
          { transform: [{ scale }] },
          visited && sc.cardVisited,
        ]}
      >
        {/* Number circle */}
        <View
          style={[
            sc.numberCircle,
            { backgroundColor: visited ? ACCENT : ACCENT_LIGHT, borderColor: ACCENT_BORDER },
          ]}
        >
          <Text style={[sc.number, { color: visited ? '#fff' : ACCENT }]}>{station.number}</Text>
        </View>

        {/* Content */}
        <View style={sc.content}>
          <Text style={[sc.title, { color: C.ink }]} numberOfLines={2}>
            {station.title}
          </Text>
          <Text style={[sc.preview, { color: C.inkDim }]} numberOfLines={2}>
            {station.reflection}
          </Text>
        </View>

        {/* Arrow */}
        <View style={[sc.arrow, { backgroundColor: visited ? ACCENT_LIGHT : C.deep }]}>
          <Ionicons name="chevron-forward" size={14} color={visited ? ACCENT : C.inkDim} />
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

const sc = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  cardVisited: {
    shadowOpacity: 0.07,
    elevation: 3,
  },
  numberCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    flexShrink: 0,
  },
  number: {
    fontSize: 15,
    fontWeight: '900',
  },
  content: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
  },
  preview: {
    fontSize: 11.5,
    lineHeight: 17,
  },
  arrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});

// ── Main Screen ────────────────────────────────────────────────────────────────
export default function StationsOfTheCross({ onBack }: { onBack: () => void }) {
  const { theme } = useAppTheme();
  C = buildC(theme);

  const insets = useSafeAreaInsets();
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [visitedNums, setVisitedNums] = useState<Set<number>>(new Set());

  const openStation = (station: Station) => {
    setSelectedStation(station);
    setVisitedNums(prev => new Set([...prev, station.number]));
  };

  const goNext = () => {
    if (!selectedStation) return;
    const next = STATIONS_OF_THE_CROSS.find(s => s.number === selectedStation.number + 1);
    if (next) {
      setVisitedNums(prev => new Set([...prev, next.number]));
      setSelectedStation(next);
    }
  };

  const goPrev = () => {
    if (!selectedStation) return;
    const prev = STATIONS_OF_THE_CROSS.find(s => s.number === selectedStation.number - 1);
    if (prev) setSelectedStation(prev);
  };

  const visitedCount = visitedNums.size;
  const pct = Math.round((visitedCount / 14) * 100);

  return (
    <SafeAreaView style={[st.root, { backgroundColor: C.bg }]} edges={['top']}>
      <StatusBar style="dark" />

      {/* Header */}
      <View style={[st.header, { borderBottomColor: C.border }]}>
        <TouchableOpacity onPress={onBack} style={st.backBtn} activeOpacity={0.7}>
          <Ionicons name="chevron-back" size={22} color={C.ink} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={st.eyebrow}>DEVOTIONAL GUIDE</Text>
          <Text style={[st.headerTitle, { color: C.ink }]}>Stations of the Cross</Text>
        </View>
        <View style={[st.progressPill, { backgroundColor: ACCENT_LIGHT, borderColor: ACCENT_BORDER }]}>
          <Text style={[st.progressPillText, { color: ACCENT }]}>{visitedCount}/14</Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={[st.progressTrack, { backgroundColor: C.border }]}>
        <View style={[st.progressFill, { backgroundColor: ACCENT, width: `${pct}%` as any }]} />
      </View>

      <FlatList
        data={STATIONS_OF_THE_CROSS}
        keyExtractor={s => String(s.number)}
        contentContainerStyle={[st.list, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={st.intro}>
            <View style={[st.introIcon, { backgroundColor: ACCENT_LIGHT, borderColor: ACCENT_BORDER }]}>
              <Ionicons name="git-network-outline" size={22} color={ACCENT} />
            </View>
            <Text style={[st.introTitle, { color: C.ink }]}>Walking the Via Dolorosa</Text>
            <Text style={[st.introBody, { color: C.inkMid }]}>
              The Stations of the Cross trace the final hours of Jesus Christ's life — from his condemnation
              by Pilate to his burial in the tomb. Each station is an invitation to slow down, reflect,
              and join Christ in his suffering. Tap any station to begin.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <StationCard
            station={item}
            visited={visitedNums.has(item.number)}
            onPress={() => openStation(item)}
          />
        )}
      />

      <StationModal
        station={selectedStation}
        onClose={() => setSelectedStation(null)}
        onNext={selectedStation && selectedStation.number < 14 ? goNext : undefined}
        onPrev={selectedStation && selectedStation.number > 1 ? goPrev : undefined}
      />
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
    color: ACCENT,
    letterSpacing: 2.5,
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  progressPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 50,
    borderWidth: 1,
  },
  progressPillText: {
    fontSize: 12,
    fontWeight: '800',
  },
  progressTrack: { height: 3 },
  progressFill: { height: '100%' as any },
  list: { paddingHorizontal: 16, paddingTop: 4 },
  intro: {
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingTop: 20,
    paddingBottom: 20,
    gap: 10,
  },
  introIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: 4,
  },
  introTitle: {
    fontSize: 17,
    fontWeight: '900',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  introBody: {
    fontSize: 13.5,
    lineHeight: 21,
    textAlign: 'center',
  },
});
