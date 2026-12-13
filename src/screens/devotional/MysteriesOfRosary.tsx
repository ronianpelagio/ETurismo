import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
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
  Image,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useAppTheme } from '../../context/ThemeContext';
import { THEMES } from '../../constants/themes';
import {
  ROSARY_SETS,
  ROSARY_COVER,
  type RosarySet,
  type RosaryDecade,
} from '../../features/devotional/data/mysteriesOfRosary';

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

// Gold is the Rosary's accent (per-set colours stay on the content itself)
const ACCENT = '#B08A2E';

// Cover banners shipped in src/assets/covers. Plain covers only — set titles
// and prayer days are rendered as overlay text on top of the artwork.
const SET_COVERS: Record<string, number> = {
  joyful: require('../../assets/covers/joyful-cover.png'),
  luminous: require('../../assets/covers/luminous-cover.png'),
  sorrowful: require('../../assets/covers/sorrowful-cover.png'),
  glorious: require('../../assets/covers/glorious-cover.png'),
};

type ListItem =
  | { kind: 'header'; set: RosarySet }
  | { kind: 'decade'; set: RosarySet; decade: RosaryDecade };

const decadeKey = (setId: string, n: number) => `${setId}-${n}`;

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

// ── Decade Detail Modal ────────────────────────────────────────────────────────
function DecadeModal({
  decade,
  set,
  onClose,
  onNext,
  onPrev,
}: {
  decade: RosaryDecade | null;
  set: RosarySet | null;
  onClose: () => void;
  onNext?: () => void;
  onPrev?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const slideAnim = useRef(new Animated.Value(H)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const heroAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!decade) return;
    slideAnim.setValue(H);
    fadeAnim.setValue(0);
    heroAnim.setValue(0);
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 12,
      }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
      Animated.timing(heroAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();
  }, [decade]);

  const dismiss = useCallback(() => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: H, duration: 300, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 0, duration: 220, useNativeDriver: true }),
    ]).start(() => onClose());
  }, [onClose]);

  if (!decade || !set) return null;

  const accentColor = set.color;
  const accentLight = accentColor + '1A';
  const accentBorder = accentColor + '40';

  return (
    <Modal
      transparent
      animationType="none"
      visible={!!decade}
      onRequestClose={dismiss}
      statusBarTranslucent
    >
      {/* Backdrop */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,5,3,0.78)', opacity: fadeAnim }]}
      >
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={dismiss} activeOpacity={1} />
      </Animated.View>

      {/* Sheet */}
      <Animated.View
        style={[
          dm.sheet,
          {
            backgroundColor: C.bg,
            transform: [{ translateY: slideAnim }],
            paddingBottom: insets.bottom + 12,
          },
        ]}
      >
        {/* Decade artwork with gradient fade into the sheet */}
        <View>
          <Animated.Image
            source={decade.image}
            style={[dm.heroImage, { opacity: heroAnim, backgroundColor: C.deep }]}
            resizeMode="contain"
          />
          <LinearGradient
            colors={['rgba(10,5,3,0.35)', C.bg]}
            locations={[0.35, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={dm.heroTopRow}>
            <TouchableOpacity onPress={dismiss} style={dm.closeBtn} activeOpacity={0.8}>
              <Ionicons name="close" size={18} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={dm.body}
          bounces={false}
        >
          {/* Title */}
          <Text style={[dm.crossGlyph, { color: accentColor }]}>✝</Text>
          <Text style={[dm.mysteryTitle, { color: C.ink }]}>{decade.mystery}</Text>
          <View style={[dm.titleRule, { backgroundColor: accentColor }]} />
          <View style={[dm.fruitPill, { backgroundColor: accentLight, borderColor: accentBorder }]}>
            <Ionicons name="leaf-outline" size={11} color={accentColor} />
            <Text style={[dm.fruitText, { color: accentColor }]}>Fruit: {decade.fruit}</Text>
          </View>

          {/* Scripture */}
          <View style={[dm.scriptureCard, { backgroundColor: accentLight, borderColor: accentBorder }]}>
            <View style={dm.sectionLabelRow}>
              <Ionicons name="book-outline" size={14} color={accentColor} />
              <Text style={[dm.sectionLabel, { color: accentColor }]}>SCRIPTURE</Text>
            </View>
            <Text style={[dm.scriptureText, { color: C.ink }]}>{decade.scripture}</Text>
            <Text style={[dm.scriptureRef, { color: accentColor }]}>{decade.scriptureRef}</Text>
          </View>

          {/* Meditation */}
          <View style={dm.section}>
            <View style={dm.sectionLabelRow}>
              <View style={[dm.sectionDot, { backgroundColor: accentColor }]} />
              <Text style={[dm.sectionLabel, { color: accentColor }]}>MEDITATION</Text>
            </View>
            <Text style={[dm.bodyText, { color: C.inkMid }]}>{decade.reflection}</Text>
          </View>

          {/* How to pray this decade */}
          <View style={[dm.howCard, { backgroundColor: C.surface, borderColor: C.border }]}>
            <View style={dm.sectionLabelRow}>
              <Ionicons name="hand-left-outline" size={14} color={accentColor} />
              <Text style={[dm.sectionLabel, { color: accentColor }]}>HOW TO PRAY THIS DECADE</Text>
            </View>
            {[
              'Announce the mystery and think about it briefly.',
              'Say the Our Father.',
              'Say ten Hail Marys while meditating on the mystery.',
              'Say the Glory Be.',
              '(Optional) O my Jesus, forgive us our sins…',
            ].map((step, i) => (
              <View key={i} style={dm.stepRow}>
                <View style={[dm.stepNum, { backgroundColor: accentLight }]}>
                  <Text style={[dm.stepNumText, { color: accentColor }]}>{i + 1}</Text>
                </View>
                <Text style={[dm.stepText, { color: C.inkMid }]}>{step}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Navigation footer */}
        <View style={[dm.footer, { borderTopColor: C.border }]}>
          <TouchableOpacity
            onPress={() => { onPrev?.(); }}
            disabled={!onPrev}
            style={[dm.navBtn, !onPrev && dm.navBtnDisabled, { borderColor: onPrev ? accentColor : C.border }]}
            activeOpacity={0.8}
          >
            <Ionicons name="chevron-back" size={18} color={onPrev ? accentColor : C.inkDim} />
            <Text style={[dm.navBtnText, { color: onPrev ? accentColor : C.inkDim }]}>Prev</Text>
          </TouchableOpacity>

          <View style={dm.dotsRow}>
            {[1, 2, 3, 4, 5].map(n => (
              <View
                key={n}
                style={[
                  dm.dot,
                  {
                    backgroundColor: n === decade.number ? accentColor : C.border,
                    width: n === decade.number ? 18 : 7,
                  },
                ]}
              />
            ))}
          </View>

          <TouchableOpacity
            onPress={() => { onNext?.(); }}
            disabled={!onNext}
            style={[
              dm.navBtn,
              !onNext && dm.navBtnDisabled,
              { borderColor: onNext ? C.ink : C.border, backgroundColor: onNext ? C.ink : C.bg },
            ]}
            activeOpacity={0.8}
          >
            <Text style={[dm.navBtnText, { color: onNext ? '#fff' : C.inkDim }]}>Next</Text>
            <Ionicons name="chevron-forward" size={18} color={onNext ? '#fff' : C.inkDim} />
          </TouchableOpacity>
        </View>
      </Animated.View>
    </Modal>
  );
}

const dm = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    maxHeight: H * 0.94,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: -6 },
    shadowRadius: 20,
    elevation: 24,
  },
  heroImage: {
    width: '100%',
    height: Math.min(H * 0.3, 220),
  },
  heroTopRow: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(10,5,3,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    padding: 20,
    paddingTop: 6,
    gap: 18,
    paddingBottom: 8,
  },
  crossGlyph: {
    fontSize: 14,
    lineHeight: 16,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  mysteryTitle: {
    fontSize: 21,
    fontWeight: '900',
    letterSpacing: -0.4,
    lineHeight: 27,
    textAlign: 'center',
  },
  titleRule: {
    alignSelf: 'center',
    width: 44,
    height: 3,
    borderRadius: 2,
  },
  fruitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 50,
    borderWidth: 1,
  },
  fruitText: {
    fontSize: 11,
    fontWeight: '700',
  },
  scriptureCard: {
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    gap: 10,
  },
  scriptureText: {
    fontSize: 15,
    lineHeight: 23,
    fontStyle: 'italic',
    fontWeight: '600',
  },
  scriptureRef: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  section: { gap: 10 },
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
  howCard: {
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    gap: 12,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  stepNumText: {
    fontSize: 11,
    fontWeight: '900',
  },
  stepText: {
    flex: 1,
    fontSize: 13.5,
    lineHeight: 20,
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
  navBtnDisabled: { opacity: 0.4 },
  navBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  dotsRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  dot: {
    height: 7,
    borderRadius: 4,
  },
});

// ── Set Section Banner ─────────────────────────────────────────────────────────
function SetBanner({
  set,
  expanded,
  onToggle,
}: {
  set: RosarySet;
  expanded: boolean;
  onToggle: () => void;
}) {
  const rotateAnim = useRef(new Animated.Value(expanded ? 1 : 0)).current;

  useEffect(() => {
    Animated.timing(rotateAnim, {
      toValue: expanded ? 1 : 0,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [expanded]);

  const rotate = rotateAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityLabel={`${set.title}, tap to ${expanded ? 'collapse' : 'expand'}`}
    >
      <View style={sb.wrap}>
        <View style={[sb.banner, { borderColor: expanded ? set.color + '40' : C.border }]}>
          <Image
            source={SET_COVERS[set.id]}
            style={sb.bannerArt}
            resizeMode="cover"
          />
          {/* Scrim on both the top text band and the bottom subtitle band */}
          <LinearGradient
            colors={['rgba(10,5,3,0.78)', 'rgba(10,5,3,0.05)', 'rgba(10,5,3,0.62)']}
            locations={[0, 0.45, 1]}
            style={StyleSheet.absoluteFill}
          />

          {/* Top band: icon, set title and its prayer days */}
          <View style={sb.topBand}>
            <View style={sb.iconWrap}>
              <Ionicons name={set.icon as any} size={16} color="#fff" />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={sb.title}>{set.title}</Text>
              <View style={sb.daysPill}>
                <Ionicons name="calendar-outline" size={11} color="#fff" />
                <Text style={sb.daysText}>Prayed on {set.days}</Text>
              </View>
            </View>
            <Animated.View style={[sb.chevronChip, { transform: [{ rotate }] }]}>
              <Ionicons name="chevron-down" size={16} color="#fff" />
            </Animated.View>
          </View>

          {/* Bottom band: subtitle / collapse hint */}
          <View style={sb.bottomBand}>
            <Text style={sb.subtitle} numberOfLines={1}>
              {expanded ? set.subtitle : `${set.subtitle} · tap to view mysteries`}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const sb = StyleSheet.create({
  wrap: {
    marginTop: 22,
    marginBottom: 6,
  },
  banner: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 2,
  },
  bannerArt: {
    width: '100%',
    height: 140,
  },
  topBand: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10,5,3,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    flexShrink: 0,
  },
  title: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.3,
    color: '#fff',
  },
  daysPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 50,
    backgroundColor: 'rgba(10,5,3,0.55)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  daysText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    color: '#fff',
  },
  chevronChip: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(10,5,3,0.55)',
    flexShrink: 0,
  },
  bottomBand: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 12,
  },
  subtitle: {
    fontSize: 11,
    lineHeight: 15,
    color: 'rgba(255,255,255,0.85)',
  },
});

// ── Mystery Card ───────────────────────────────────────────────────────────────
function DecadeCard({
  set,
  decade,
  visited,
  onPress,
}: {
  set: RosarySet;
  decade: RosaryDecade;
  visited: boolean;
  onPress: () => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const accentBorder = set.color + '40';
  const accentLight = set.color + '1A';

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
      accessibilityLabel={`Decade ${decade.number}: ${decade.mystery}`}
    >
      <Animated.View
        style={[
          dc.card,
          { backgroundColor: C.raised, borderColor: visited ? accentBorder : C.border },
          { transform: [{ scale }] },
        ]}
      >
        {/* Artwork */}
        <View style={[dc.artWrap, { borderColor: C.border }]}>
          <Image source={decade.image} style={dc.art} resizeMode="cover" />
          <LinearGradient
            colors={['rgba(10,5,3,0.45)', 'rgba(10,5,3,0)']}
            style={StyleSheet.absoluteFill}
          />
        </View>

        {/* Content */}
        <View style={dc.content}>
          <Text style={[dc.kicker, { color: set.color }]}>
            {set.title.toUpperCase().replace(' MYSTERIES', '')}
          </Text>
          <Text style={[dc.title, { color: C.ink }]} numberOfLines={2}>
            {decade.mystery}
          </Text>
          <Text style={[dc.preview, { color: C.inkDim }]} numberOfLines={2}>
            {decade.scriptureRef} · {decade.reflection}
          </Text>
        </View>

        {/* Arrow / visited check */}
        <View
          style={[
            dc.arrow,
            { backgroundColor: visited ? set.color : C.deep, borderColor: visited ? set.color : C.border },
          ]}
        >
          <Ionicons
            name={visited ? 'checkmark' : 'chevron-forward'}
            size={14}
            color={visited ? '#fff' : C.inkDim}
          />
        </View>
      </Animated.View>
    </TouchableOpacity>
  );
}

const dc = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  artWrap: {
    width: 70,
    height: 84,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    flexShrink: 0,
  },
  art: {
    width: '100%',
    height: '100%',
  },
  content: {
    flex: 1,
    gap: 3,
  },
  kicker: {
    fontSize: 8.5,
    fontWeight: '900',
    letterSpacing: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    lineHeight: 19,
  },
  preview: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  arrow: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
});

// ── Main Screen ────────────────────────────────────────────────────────────────
export default function MysteriesOfRosary({ onBack }: { onBack: () => void }) {
  const { theme } = useAppTheme();
  C = buildC(theme);

  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState<{ set: RosarySet; decade: RosaryDecade } | null>(null);
  const [visitedKeys, setVisitedKeys] = useState<Set<string>>(new Set());
  const [expandedSetId, setExpandedSetId] = useState<string | null>(null);

  // Only the expanded set's decades are rendered; opening one closes the rest
  const listData = useMemo<ListItem[]>(() => {
    const out: ListItem[] = [];
    for (const set of ROSARY_SETS) {
      out.push({ kind: 'header', set });
      if (expandedSetId === set.id) {
        for (const decade of set.decades) out.push({ kind: 'decade', set, decade });
      }
    }
    return out;
  }, [expandedSetId]);

  const openDecade = (set: RosarySet, decade: RosaryDecade) => {
    setSelected({ set, decade });
    setVisitedKeys(prev => new Set([...prev, decadeKey(set.id, decade.number)]));
  };

  const goNext = () => {
    if (!selected) return;
    const { set, decade } = selected;
    const next = set.decades.find(d => d.number === decade.number + 1);
    if (next) {
      setVisitedKeys(prev => new Set([...prev, decadeKey(set.id, next.number)]));
      setSelected({ set, decade: next });
    }
  };

  const goPrev = () => {
    if (!selected) return;
    const prev = selected.set.decades.find(d => d.number === selected.decade.number - 1);
    if (prev) setSelected({ set: selected.set, decade: prev });
  };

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
          <Text style={[st.headerTitle, { color: C.ink }]}>Mysteries of the Rosary</Text>
        </View>
      </View>

      <FlatList
        data={listData}
        keyExtractor={(item, i) => (item.kind === 'header' ? `h-${item.set.id}` : `d-${item.set.id}-${item.decade.number}-${i}`)}
        contentContainerStyle={[st.list, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={st.intro}>
            {/* Cover banner */}
            <View style={[st.heroCard, { borderColor: C.border }]}>
              <Image
                source={ROSARY_COVER}
                style={st.heroArt}
                resizeMode="cover"
              />
              <LinearGradient
                colors={['rgba(10,5,3,0.1)', 'rgba(10,5,3,0.8)']}
                locations={[0.4, 1]}
                style={StyleSheet.absoluteFill}
              />
              <View style={st.heroOverlay}>
                <View style={st.heroIcon}>
                  <Ionicons name="ellipse-outline" size={18} color="#E8C46A" />
                </View>
                <Text style={st.heroTitle}>Praying the Holy Rosary</Text>
                <Text style={st.heroSubtitle}>4 sets of mysteries · 20 decades of meditation</Text>
              </View>
            </View>

            <Text style={[st.introBody, { color: C.inkMid }]}>
              The Rosary is a scriptural prayer that meditates on the life of Jesus through the
              eyes of Mary. It is divided into four sets of mysteries, each containing five
              decades. Tap a set below to open its mysteries.
            </Text>
            <Ornament />

            {/* Beads legend */}
            <View style={[st.legendCard, { backgroundColor: C.surface, borderColor: C.border }]}>
              <Text style={[st.legendTitle, { color: C.ink }]}>Structure of the Rosary</Text>
              {[
                { label: 'Apostles\' Creed', icon: 'book-outline' },
                { label: 'Our Father', icon: 'hand-left-outline' },
                { label: '3 Hail Marys (Faith, Hope, Charity)', icon: 'heart-outline' },
                { label: '5 Decades (each: Our Father + 10 Hail Marys + Glory Be)', icon: 'ellipse-outline' },
                { label: 'Hail Holy Queen', icon: 'star-outline' },
              ].map((item, i) => (
                <View key={i} style={st.legendRow}>
                  <View style={[st.legendIcon, { backgroundColor: 'rgba(212,181,103,0.1)', borderColor: 'rgba(212,181,103,0.2)' }]}>
                    <Ionicons name={item.icon as any} size={13} color={C.gold} />
                  </View>
                  <Text style={[st.legendText, { color: C.inkMid }]}>{item.label}</Text>
                </View>
              ))}
            </View>
          </View>
        }
        renderItem={({ item }) =>
          item.kind === 'header' ? (
            <SetBanner
              set={item.set}
              expanded={expandedSetId === item.set.id}
              onToggle={() =>
                setExpandedSetId(prev => (prev === item.set.id ? null : item.set.id))
              }
            />
          ) : (
            <DecadeCard
              set={item.set}
              decade={item.decade}
              visited={visitedKeys.has(decadeKey(item.set.id, item.decade.number))}
              onPress={() => openDecade(item.set, item.decade)}
            />
          )
        }
      />

      <DecadeModal
        decade={selected?.decade ?? null}
        set={selected?.set ?? null}
        onClose={() => setSelected(null)}
        onNext={selected && selected.decade.number < 5 ? goNext : undefined}
        onPrev={selected && selected.decade.number > 1 ? goPrev : undefined}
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
    color: '#D4B567',
    letterSpacing: 2.5,
    marginBottom: 2,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  list: { paddingHorizontal: 16, paddingTop: 4 },
  intro: {
    paddingTop: 16,
    paddingBottom: 6,
    gap: 16,
  },
  heroCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroArt: {
    width: '100%',
    height: 150,
  },
  heroOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 16,
    gap: 4,
  },
  heroIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(212,181,103,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  heroTitle: {
    fontSize: 18,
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
  introBody: {
    fontSize: 13.5,
    lineHeight: 21,
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  legendCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
  },
  legendTitle: {
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 4,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  legendIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    flexShrink: 0,
  },
  legendText: {
    fontSize: 12.5,
    lineHeight: 18,
    flex: 1,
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
});
