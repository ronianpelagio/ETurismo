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
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useAppTheme } from '../../context/ThemeContext';
import { THEMES } from '../../constants/themes';
import {
  ROSARY_SETS,
  type RosarySet,
  type RosaryDecade,
} from '../../features/devotional/data/mysteriesOfRosary';

const { height: H, width: W } = Dimensions.get('window');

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
    overlay: t.overlay,
  };
}
let C = buildC(THEMES.light);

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

  useEffect(() => {
    if (!decade) return;
    Animated.parallel([
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 65,
        friction: 12,
      }),
      Animated.timing(fadeAnim, { toValue: 1, duration: 280, useNativeDriver: true }),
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
  const accentLight = accentColor + '1A'; // ~10% opacity
  const accentBorder = accentColor + '40'; // ~25% opacity

  return (
    <Modal
      transparent
      animationType="none"
      visible={!!decade}
      onRequestClose={dismiss}
      statusBarTranslucent
    >
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,5,3,0.75)', opacity: fadeAnim }]}
      >
        <TouchableOpacity style={StyleSheet.absoluteFill} onPress={dismiss} activeOpacity={1} />
      </Animated.View>

      <Animated.View
        style={[
          dm.sheet,
          {
            backgroundColor: C.bg,
            transform: [{ translateY: slideAnim }],
            paddingBottom: insets.bottom + 16,
          },
        ]}
      >
        {/* Header */}
        <View style={[dm.headerBand, { borderBottomColor: C.border }]}>
          <View style={dm.handle} />
          <View style={dm.headerRow}>
            <View
              style={[
                dm.setBadge,
                { backgroundColor: accentLight, borderColor: accentBorder },
              ]}
            >
              <Ionicons name={set.icon as any} size={12} color={accentColor} />
              <Text style={[dm.setBadgeText, { color: accentColor }]}>
                {set.title.toUpperCase()} · DECADE {decade.number}
              </Text>
            </View>
            <TouchableOpacity onPress={dismiss} style={dm.closeBtn} activeOpacity={0.8}>
              <Ionicons name="close" size={18} color={C.inkMid} />
            </TouchableOpacity>
          </View>
          <Text style={[dm.mysteryTitle, { color: C.ink }]}>{decade.mystery}</Text>
          <View style={[dm.fruitPill, { backgroundColor: accentLight, borderColor: accentBorder }]}>
            <Ionicons name="leaf-outline" size={11} color={accentColor} />
            <Text style={[dm.fruitText, { color: accentColor }]}>Fruit: {decade.fruit}</Text>
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={dm.body}
          bounces={false}
        >
          {/* Scripture */}
          <View
            style={[
              dm.scriptureCard,
              { backgroundColor: accentLight, borderColor: accentBorder },
            ]}
          >
            <Ionicons
              name="book-outline"
              size={16}
              color={accentColor}
              style={{ marginBottom: 8 }}
            />
            <Text style={[dm.scriptureText, { color: C.ink }]}>{decade.scripture}</Text>
            <Text style={[dm.scriptureRef, { color: accentColor }]}>{decade.scriptureRef}</Text>
          </View>

          {/* Reflection */}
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
              '1. Announce the mystery and think about it briefly.',
              '2. Say the Our Father.',
              '3. Say ten Hail Marys while meditating on the mystery.',
              '4. Say the Glory Be.',
              '5. (Optional) O my Jesus, forgive us our sins…',
            ].map((step, i) => (
              <View key={i} style={dm.stepRow}>
                <View style={[dm.stepNum, { backgroundColor: accentLight }]}>
                  <Text style={[dm.stepNumText, { color: accentColor }]}>{i + 1}</Text>
                </View>
                <Text style={[dm.stepText, { color: C.inkMid }]}>{step.replace(/^\d+\.\s/, '')}</Text>
              </View>
            ))}
          </View>
        </ScrollView>

        {/* Navigation */}
        <View style={[dm.footer, { borderTopColor: C.border }]}>
          <TouchableOpacity
            onPress={onPrev}
            disabled={!onPrev}
            style={[
              dm.navBtn,
              !onPrev && dm.navBtnDisabled,
              { borderColor: onPrev ? accentColor : C.border },
            ]}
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
            onPress={onNext}
            disabled={!onNext}
            style={[
              dm.navBtn,
              !onNext && dm.navBtnDisabled,
              {
                borderColor: onNext ? C.ink : C.border,
                backgroundColor: onNext ? C.ink : C.bg,
              },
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
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  setBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 50,
    borderWidth: 1,
  },
  setBadgeText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 1,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mysteryTitle: {
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
    lineHeight: 26,
  },
  fruitPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 50,
    borderWidth: 1,
  },
  fruitText: {
    fontSize: 11,
    fontWeight: '700',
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

// ── Mystery Set Card ───────────────────────────────────────────────────────────
function MysterySetCard({
  set,
  onDecadePress,
}: {
  set: RosarySet;
  onDecadePress: (decade: RosaryDecade) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const heightAnim = useRef(new Animated.Value(0)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;

  const toggle = () => {
    const toValue = expanded ? 0 : 1;
    Animated.parallel([
      Animated.spring(heightAnim, { toValue, useNativeDriver: false, tension: 80, friction: 12 }),
      Animated.timing(rotateAnim, { toValue, duration: 250, useNativeDriver: true }),
    ]).start();
    setExpanded(!expanded);
  };

  const rotate = rotateAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const accentLight = set.color + '1A';
  const accentBorder = set.color + '40';

  return (
    <View
      style={[
        rc.setCard,
        { backgroundColor: C.surface, borderColor: expanded ? accentBorder : C.border },
      ]}
    >
      {/* Set header */}
      <TouchableOpacity
        onPress={toggle}
        activeOpacity={0.85}
        style={rc.setHeader}
        accessibilityRole="button"
        accessibilityLabel={`${set.title}, tap to ${expanded ? 'collapse' : 'expand'}`}
      >
        <View style={[rc.iconWrap, { backgroundColor: accentLight, borderColor: accentBorder }]}>
          <Ionicons name={set.icon as any} size={20} color={set.color} />
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={[rc.setTitle, { color: C.ink }]}>{set.title}</Text>
          <Text style={[rc.setSubtitle, { color: C.inkMid }]}>{set.subtitle}</Text>
          <View style={[rc.daysPill, { backgroundColor: accentLight, borderColor: accentBorder }]}>
            <Ionicons name="calendar-outline" size={10} color={set.color} />
            <Text style={[rc.daysText, { color: set.color }]}>{set.days}</Text>
          </View>
        </View>
        <Animated.View style={{ transform: [{ rotate }] }}>
          <Ionicons name="chevron-down" size={20} color={C.inkDim} />
        </Animated.View>
      </TouchableOpacity>

      {/* Decades */}
      {expanded && (
        <View style={[rc.decadesWrap, { borderTopColor: C.border }]}>
          {set.decades.map((decade, idx) => (
            <TouchableOpacity
              key={decade.number}
              style={[
                rc.decadeRow,
                idx < set.decades.length - 1 && { borderBottomColor: C.border, borderBottomWidth: 1 },
              ]}
              onPress={() => onDecadePress(decade)}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={`Decade ${decade.number}: ${decade.mystery}`}
            >
              <View style={[rc.decadeNum, { backgroundColor: accentLight, borderColor: accentBorder }]}>
                <Text style={[rc.decadeNumText, { color: set.color }]}>{decade.number}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[rc.decadeName, { color: C.ink }]}>{decade.mystery}</Text>
                <Text style={[rc.decadeFruit, { color: C.inkDim }]}>Fruit: {decade.fruit}</Text>
              </View>
              <Ionicons name="chevron-forward" size={15} color={C.inkDim} />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </View>
  );
}

const rc = StyleSheet.create({
  setCard: {
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 2,
  },
  setHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    flexShrink: 0,
  },
  setTitle: {
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  setSubtitle: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  daysPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 50,
    borderWidth: 1,
    marginTop: 4,
  },
  daysText: {
    fontSize: 10,
    fontWeight: '700',
  },
  decadesWrap: {
    borderTopWidth: 1,
  },
  decadeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  decadeNum: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    flexShrink: 0,
  },
  decadeNumText: {
    fontSize: 13,
    fontWeight: '900',
  },
  decadeName: {
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 2,
  },
  decadeFruit: {
    fontSize: 11,
    fontStyle: 'italic',
  },
});

// ── Main Screen ────────────────────────────────────────────────────────────────
export default function MysteriesOfRosary({ onBack }: { onBack: () => void }) {
  const { theme } = useAppTheme();
  C = buildC(theme);

  const insets = useSafeAreaInsets();
  const [selectedDecade, setSelectedDecade] = useState<RosaryDecade | null>(null);
  const [selectedSet, setSelectedSet] = useState<RosarySet | null>(null);

  const openDecade = (decade: RosaryDecade, set: RosarySet) => {
    setSelectedDecade(decade);
    setSelectedSet(set);
  };

  const goNext = () => {
    if (!selectedDecade || !selectedSet) return;
    const next = selectedSet.decades.find(d => d.number === selectedDecade.number + 1);
    if (next) setSelectedDecade(next);
  };

  const goPrev = () => {
    if (!selectedDecade || !selectedSet) return;
    const prev = selectedSet.decades.find(d => d.number === selectedDecade.number - 1);
    if (prev) setSelectedDecade(prev);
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

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[st.list, { paddingBottom: insets.bottom + 100 }]}
      >
        {/* Intro */}
        <View style={st.intro}>
          <View
            style={[
              st.introIcon,
              { backgroundColor: 'rgba(212,181,103,0.12)', borderColor: 'rgba(212,181,103,0.3)' },
            ]}
          >
            <Ionicons name="ellipse-outline" size={22} color={C.gold} />
          </View>
          <Text style={[st.introTitle, { color: C.ink }]}>Praying the Holy Rosary</Text>
          <Text style={[st.introBody, { color: C.inkMid }]}>
            The Rosary is a scriptural prayer that meditates on the life of Jesus through the
            eyes of Mary. It is divided into four sets of mysteries, each containing five decades.
            Select a set to explore its mysteries.
          </Text>
        </View>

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

        {/* Mystery sets */}
        <View style={{ paddingTop: 8 }}>
          {ROSARY_SETS.map(set => (
            <MysterySetCard
              key={set.id}
              set={set}
              onDecadePress={decade => openDecade(decade, set)}
            />
          ))}
        </View>
      </ScrollView>

      <DecadeModal
        decade={selectedDecade}
        set={selectedSet}
        onClose={() => { setSelectedDecade(null); setSelectedSet(null); }}
        onNext={selectedDecade && selectedDecade.number < 5 ? goNext : undefined}
        onPrev={selectedDecade && selectedDecade.number > 1 ? goPrev : undefined}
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
  list: {
    paddingHorizontal: 16,
    paddingTop: 4,
  },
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
  legendCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 10,
    marginBottom: 20,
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
});
