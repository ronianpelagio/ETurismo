import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, ScrollView, TouchableOpacity, Image,
  StyleSheet, Alert, RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';
import { useAppTheme } from '../../context/ThemeContext';
import { useAppContext } from '../../context/AppContext';
import { THEMES } from '../../constants/themes';
import { getVisitHistory, clearVisitHistory, VisitEntry } from '../../utils/storage';
import EmptyState from '../../components/EmptyState';
import { Enter, Reveal, RevealScrollView, HeroBackdrop, Press, Pop, Shimmer } from '../../features/motion';

function buildC(t: typeof THEMES[keyof typeof THEMES]) {
  return {
    bg: t.bg, surface: t.surface, raised: t.raised,
    ink: t.ink, inkMid: t.inkMid, inkDim: t.inkDim,
    gold: t.gold, goldSoft: t.goldSoft, borderGold: t.borderGold,
    border: t.border, crimson: t.crimson, teal: t.teal,
    deep: t.deep,
  };
}

function formatRelativeTime(ts: number): string {
  const diffMs = Date.now() - ts;
  const mins   = Math.floor(diffMs / 60000);
  const hours  = Math.floor(mins / 60);
  const days   = Math.floor(hours / 24);
  if (mins < 1)   return 'Just now';
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7)   return `${days}d ago`;
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatFullDate(ts: number): string {
  return new Date(ts).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });
}

// Group entries by calendar day
function groupByDay(entries: VisitEntry[]): { label: string; items: VisitEntry[] }[] {
  const map = new Map<string, VisitEntry[]>();
  for (const entry of entries) {
    const d = new Date(entry.visitedAt);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    let label: string;
    if (d.toDateString() === today.toDateString()) {
      label = 'Today';
    } else if (d.toDateString() === yesterday.toDateString()) {
      label = 'Yesterday';
    } else {
      label = d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    }
    if (!map.has(label)) map.set(label, []);
    map.get(label)!.push(entry);
  }
  return Array.from(map.entries()).map(([label, items]) => ({ label, items }));
}

export default function VisitHistory({ navigation }: any) {
  const { theme } = useAppTheme();
  const C = buildC(theme);
  const { fontScale } = useAppContext();

  const [history, setHistory] = useState<VisitEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    const entries = await getVisitHistory();
    setHistory(entries);
    setLoading(false);
    setRefreshing(false);
  };

  // Reload every time screen is focused
  useFocusEffect(useCallback(() => { load(); }, []));

  const handleRefresh = async () => {
    setRefreshing(true);
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await load(true);
  };

  const handleClear = () => {
    Alert.alert(
      'Clear Visit History',
      'This will permanently remove all your visit records. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            await clearVisitHistory();
            setHistory([]);
          },
        },
      ]
    );
  };

  const handleBack = () => {
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
      return;
    }
    navigation?.navigate?.('ProfileRoot');
  };

  const s = StyleSheet.create({
    safe:      { flex: 1, backgroundColor: C.bg },
    header:    { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
    backBtn:   { width: 40, height: 40, borderRadius: 20, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, justifyContent: 'center', alignItems: 'center' },
    pageTitle: { fontSize: 17, fontWeight: '800', color: C.ink, letterSpacing: -0.3 },
    heroContent:    { paddingHorizontal: 24, paddingTop: 4, paddingBottom: 28 },
    heroEyebrow:    { fontSize: 9, letterSpacing: 4, color: C.gold, fontWeight: '700', marginBottom: 8 },
    heroTitle:      { fontSize: 32, fontWeight: '900', color: C.ink, letterSpacing: -1.2, lineHeight: 36 },
    statsRow:       { flexDirection: 'row', gap: 10, marginTop: 14 },
    statPill:       { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: C.goldSoft, borderWidth: 1, borderColor: C.borderGold, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 50 },
    statPillText:   { fontSize: 11, fontWeight: '700', color: C.gold },
    dayLabel:       { fontSize: 10, fontWeight: '800', color: C.gold, letterSpacing: 2, marginTop: 22, marginBottom: 10, paddingHorizontal: 20 },
    card:           { marginHorizontal: 20, marginBottom: 10, borderRadius: 16, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, overflow: 'hidden', flexDirection: 'row' },
    cardImage:      { width: 80, height: 80 },
    cardImagePlaceholder: { width: 80, height: 80, backgroundColor: C.deep, alignItems: 'center', justifyContent: 'center' },
    cardBody:       { flex: 1, padding: 12, gap: 3 },
    cardCatPill:    { alignSelf: 'flex-start', backgroundColor: C.goldSoft, borderWidth: 1, borderColor: C.borderGold, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
    cardCatText:    { fontSize: 8, fontWeight: '800', color: C.gold, letterSpacing: 1 },
    cardName:       { fontSize: 13, fontWeight: '700', color: C.ink, lineHeight: 18 },
    cardTime:       { fontSize: 10, color: C.inkDim, marginTop: 2 },
    cardTimeIcon:   { flexDirection: 'row', alignItems: 'center', gap: 4 },
    emptyWrap:      { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 40, paddingTop: 60, gap: 12 },
    emptyIcon:      { width: 72, height: 72, borderRadius: 36, backgroundColor: C.goldSoft, borderWidth: 1, borderColor: C.borderGold, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
    emptyTitle:     { fontSize: 18, fontWeight: '800', color: C.ink, textAlign: 'center' },
    emptySub:       { fontSize: 13, color: C.inkDim, textAlign: 'center', lineHeight: 20 },
    clearBtn:       { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(231,76,60,0.08)', borderWidth: 1, borderColor: 'rgba(231,76,60,0.25)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 50 },
    clearBtnText:   { fontSize: 12, fontWeight: '700', color: C.crimson },
    skelCard:       { marginHorizontal: 20, marginBottom: 10, borderRadius: 16, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border, overflow: 'hidden', flexDirection: 'row' },
    skelImg:        { width: 80, height: 80, backgroundColor: C.deep },
    skelBody:       { flex: 1, padding: 12, gap: 8, justifyContent: 'center' },
    skelLine:       { height: 10, borderRadius: 5, backgroundColor: C.deep },
  });

  const groups = groupByDay(history);
  let entryCounter = 0;

  const uniqueCategories = new Set(history.map(e => e.category)).size;

  return (
    <SafeAreaView style={s.safe} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <RevealScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 50 }} refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor={C.gold}
          colors={[C.gold]}
        />
      }>

        {/* ── Hero header ── */}
        <HeroBackdrop source={require('../../assets/Signin.jpg')} style={{ paddingBottom: 8 }} imageOpacity={0.1}>
          <LinearGradient
            colors={['rgba(255,252,248,0.95)', 'rgba(255,252,248,0.85)']}
            style={StyleSheet.absoluteFill}
          />
          <Enter from="top" distance={14} delay={80} style={s.header}>
            <Press onPress={handleBack} style={s.backBtn} activeOpacity={0.7}>
              <Ionicons name="arrow-back" size={20} color={C.ink} />
            </Press>
            <Text style={s.pageTitle}>Visit History</Text>
            {history.length > 0 ? (
              <Press onPress={handleClear} style={s.clearBtn} activeOpacity={0.7}>
                <Ionicons name="trash-outline" size={14} color={C.crimson} />
                <Text style={s.clearBtnText}>Clear</Text>
              </Press>
            ) : (
              <View style={{ width: 60 }} />
            )}
          </Enter>
          <Enter from="left" delay={220} style={s.heroContent}>
            <Text style={s.heroEyebrow}>ACTIVITY</Text>
            <Text style={[s.heroTitle, { fontSize: 32 * fontScale }]}>Your{'\n'}Visits</Text>
            {history.length > 0 && (
              <View style={s.statsRow}>
                <Pop delay={600} style={s.statPill}>
                  <Ionicons name="footsteps-outline" size={12} color={C.gold} />
                  <Text style={s.statPillText}>{history.length} artifact{history.length !== 1 ? 's' : ''} visited</Text>
                </Pop>
                <Pop delay={720} style={s.statPill}>
                  <Ionicons name="grid-outline" size={12} color={C.gold} />
                  <Text style={s.statPillText}>{uniqueCategories} categor{uniqueCategories !== 1 ? 'ies' : 'y'}</Text>
                </Pop>
              </View>
            )}
          </Enter>
        </HeroBackdrop>

        {/* ── Content ── */}
        {loading ? (
          <View style={{ paddingTop: 24 }}>
            {[0, 1, 2, 3].map(i => (
              <Shimmer key={i} style={s.skelCard}>
                <View style={s.skelImg} />
                <View style={s.skelBody}>
                  <View style={[s.skelLine, { width: 60 }]} />
                  <View style={[s.skelLine, { width: '80%' }]} />
                  <View style={[s.skelLine, { width: '50%' }]} />
                </View>
              </Shimmer>
            ))}
          </View>
        ) : history.length === 0 ? (
          <Enter from="zoom" delay={150}>
            <EmptyState
              icon="time-outline"
              title="No visits yet"
              description="Open any artifact from the Home screen or QR Scanner — your visits will appear here."
            />
          </Enter>
        ) : (
          groups.map(group => (
            <View key={group.label}>
              <Reveal from="left" distance={18}>
                <Text style={s.dayLabel}>{group.label.toUpperCase()}</Text>
              </Reveal>
              {group.items.map((entry, idx) => (
                <Reveal key={`${entry.artifactId}-${idx}`} index={entryCounter++} from="right" distance={26}>
                <View style={s.card}>
                  {entry.image_url ? (
                    <Image source={{ uri: entry.image_url }} style={s.cardImage} resizeMode="cover" />
                  ) : (
                    <View style={s.cardImagePlaceholder}>
                      <Ionicons name="image-outline" size={24} color={C.inkDim} />
                    </View>
                  )}
                  <View style={s.cardBody}>
                    <View style={s.cardCatPill}>
                      <Text style={s.cardCatText}>{entry.category.split(' ')[0].toUpperCase()}</Text>
                    </View>
                    <Text style={[s.cardName, { fontSize: 13 * fontScale }]} numberOfLines={2}>
                      {entry.artifactName}
                    </Text>
                    <View style={s.cardTimeIcon}>
                      <Ionicons name="time-outline" size={11} color={C.inkDim} />
                      <Text style={s.cardTime}>{formatRelativeTime(entry.visitedAt)}</Text>
                      <Text style={{ fontSize: 10, color: C.inkDim, opacity: 0.5 }}>·</Text>
                      <Text style={s.cardTime}>{formatFullDate(entry.visitedAt)}</Text>
                    </View>
                  </View>
                </View>
                </Reveal>
              ))}
            </View>
          ))
        )}
      </RevealScrollView>
    </SafeAreaView>
  );
}
