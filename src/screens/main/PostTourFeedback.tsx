import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  Animated,
  Dimensions,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import 'react-native-get-random-values';
import { v4 as uuidv4 } from 'uuid';

import { useAppTheme } from '../../context/ThemeContext';
import { THEMES } from '../../constants/themes';
import { saveTourFeedback, markFeedbackSubmitted, TourFeedback, VisitType } from '../../utils/storage';
import { supabase } from '../../services/supabase';
import { findBannedWord } from '../../utils/bannedWords';
import { analyzeSentiment } from '../../utils/sentiment';

const TOUR_FEEDBACK_UNLOCK_COUNT = 3;
const { height: SCREEN_HEIGHT, width: SCREEN_WIDTH } = Dimensions.get('window');
const SENTIMENT_API_URL = 'https://senlysis-production.up.railway.app/analyze';

// ─── Theme helpers ────────────────────────────────────────────────────────────
function buildC(t: typeof THEMES[keyof typeof THEMES]) {
  return {
    bg: t.bg,
    surface: t.surface,
    ink: t.ink,
    inkMid: t.inkMid,
    inkLight: t.inkDim,
    gold: t.gold,
    goldWarm: t.goldBright,
    goldSoft: t.goldSoft,
    goldGlow: t.goldGlow,
    border: t.border,
    borderGold: t.borderGold,
    success: t.teal,
    error: t.crimson,
  };
}

// ─── Data ─────────────────────────────────────────────────────────────────────
const VISIT_TYPES: { key: VisitType; label: string; icon: string }[] = [
  { key: 'solo',   label: 'Solo',    icon: 'person-outline' },
  { key: 'couple', label: 'Couple',  icon: 'heart-outline' },
  { key: 'family', label: 'Family',  icon: 'home-outline' },
  { key: 'group',  label: 'Group',   icon: 'people-outline' },
  { key: 'school', label: 'School',  icon: 'school-outline' },
];

const HEARD_FROM_OPTIONS: { key: string; label: string; icon: string }[] = [
  { key: 'social_media', label: 'Social Media',  icon: 'logo-instagram' },
  { key: 'friend',       label: 'Friend / Family', icon: 'chatbubble-outline' },
  { key: 'flyer',        label: 'Flyer / Poster', icon: 'newspaper-outline' },
  { key: 'hotel',        label: 'Hotel / Tourism', icon: 'bed-outline' },
  { key: 'search',       label: 'Online Search',  icon: 'search-outline' },
  { key: 'other',        label: 'Other',          icon: 'ellipsis-horizontal-outline' },
];

// ─── Star Rating ──────────────────────────────────────────────────────────────
function StarRating({
  value,
  onChange,
  C,
}: {
  value: number;
  onChange: (v: number) => void;
  C: ReturnType<typeof buildC>;
}) {
  const scales = [1, 2, 3, 4, 5].map(() => useRef(new Animated.Value(1)).current);

  const tap = (star: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onChange(star);
    Animated.sequence([
      Animated.timing(scales[star - 1], { toValue: 1.35, duration: 100, useNativeDriver: true }),
      Animated.spring(scales[star - 1], { toValue: 1, useNativeDriver: true, friction: 4 }),
    ]).start();
  };

  const LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'];

  return (
    <View style={{ alignItems: 'center', gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[1, 2, 3, 4, 5].map(star => (
          <TouchableOpacity key={star} onPress={() => tap(star)} activeOpacity={0.7}>
            <Animated.View style={{ transform: [{ scale: scales[star - 1] }] }}>
              <Ionicons
                name={star <= value ? 'star' : 'star-outline'}
                size={38}
                color={star <= value ? C.gold : C.border}
              />
            </Animated.View>
          </TouchableOpacity>
        ))}
      </View>
      {value > 0 && (
        <Text style={{ fontSize: 13, fontWeight: '700', color: C.gold, letterSpacing: 1 }}>
          {LABELS[value].toUpperCase()}
        </Text>
      )}
    </View>
  );
}

// ─── Section Header ───────────────────────────────────────────────────────────
function SectionHeader({ icon, label, C }: { icon: string; label: string; C: ReturnType<typeof buildC> }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7, marginBottom: 14 }}>
      <Ionicons name={icon as any} size={14} color={C.gold} />
      <Text style={{ fontSize: 9.5, fontWeight: '800', color: C.gold, letterSpacing: 3 }}>{label}</Text>
    </View>
  );
}

// ─── Success Screen ───────────────────────────────────────────────────────────
function SuccessView({ onClose, C }: { onClose: () => void; C: ReturnType<typeof buildC> }) {
  const scale = useRef(new Animated.Value(0.7)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, useNativeDriver: true, friction: 5 }),
      Animated.timing(opacity, { toValue: 1, duration: 350, useNativeDriver: true }),
    ]).start();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  return (
    <Animated.View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, opacity }}>
      <Animated.View style={{ transform: [{ scale }], alignItems: 'center' }}>
        {/* Badge */}
        <View
          style={{
            width: 100, height: 100, borderRadius: 50,
            backgroundColor: C.goldSoft,
            borderWidth: 2, borderColor: C.borderGold,
            alignItems: 'center', justifyContent: 'center',
            marginBottom: 28,
            shadowColor: C.gold, shadowOpacity: 0.2, shadowRadius: 20, elevation: 6,
          }}
        >
          <Ionicons name="checkmark-circle" size={52} color={C.gold} />
        </View>

        <Text style={{ fontSize: 9, fontWeight: '800', color: C.gold, letterSpacing: 3.5, marginBottom: 10 }}>
          TOUR COMPLETE
        </Text>
        <Text style={{ fontSize: 28, fontWeight: '900', color: C.ink, letterSpacing: -0.6, textAlign: 'center', lineHeight: 34 }}>
          Thank You for{'\n'}Your Feedback!
        </Text>

        <View style={{ width: 44, height: 3, backgroundColor: C.gold, borderRadius: 2, marginTop: 18, marginBottom: 20 }} />

        <Text style={{ fontSize: 14, color: C.inkMid, textAlign: 'center', lineHeight: 22, maxWidth: 280 }}>
          Your insights help us preserve and improve the Sacred Heritage experience for future visitors.
        </Text>

        {/* Decorative row */}
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 28, marginBottom: 40, alignItems: 'center' }}>
          <View style={{ flex: 1, height: 1, backgroundColor: C.borderGold, opacity: 0.4 }} />
          <Ionicons name="diamond-outline" size={12} color={C.borderGold} />
          <View style={{ flex: 1, height: 1, backgroundColor: C.borderGold, opacity: 0.4 }} />
        </View>

        <TouchableOpacity
          onPress={onClose}
          activeOpacity={0.85}
          style={{
            backgroundColor: C.ink,
            paddingHorizontal: 52, paddingVertical: 16,
            borderRadius: 50,
            shadowColor: C.ink, shadowOpacity: 0.15,
            shadowOffset: { width: 0, height: 4 }, shadowRadius: 10, elevation: 4,
          }}
        >
          <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 15, letterSpacing: 0.3 }}>
            Continue Exploring
          </Text>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
interface Props {
  visible: boolean;
  totalArtifacts: number;
  userId?: string;
  onClose: () => void;
  onDismissWithoutSubmit: () => void;
}

export default function PostTourFeedback({ visible, totalArtifacts, userId, onClose, onDismissWithoutSubmit }: Props) {
  const { theme } = useAppTheme();
  const insets = useSafeAreaInsets();
  const C = buildC(theme);

  // Form state
  const [step, setStep] = useState<'form' | 'success'>('form');
  const [rating, setRating] = useState(0);
  const [visitType, setVisitType] = useState<VisitType | null>(null);
  const [heardFrom, setHeardFrom] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [commentProfanity, setCommentProfanity] = useState<string | null>(null);
  const [wouldRecommend, setWouldRecommend] = useState<boolean | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Animations
  const slideAnim = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;

  // Reset form when modal opens
  useEffect(() => {
    if (visible) {
      setStep('form');
      setRating(0);
      setVisitType(null);
      setHeardFrom([]);
      setComment('');
      setWouldRecommend(null);
      setError(null);

      Animated.parallel([
        Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 65, friction: 12 }),
        Animated.timing(fadeAnim, { toValue: 1, duration: 300, useNativeDriver: true }),
      ]).start();
    }
  }, [visible]);

  const dismiss = () => {
    Animated.parallel([
      Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 350, useNativeDriver: true }),
      Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
    ]).start(() => onDismissWithoutSubmit());
  };

  const toggleHeardFrom = (key: string) => {
    Haptics.selectionAsync();
    setHeardFrom(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const canSubmit = rating > 0 && visitType !== null && wouldRecommend !== null;

  const handleSubmit = async () => {
    if (!canSubmit) {
      setError('Please fill in all required fields (★ rating, visit type, and recommendation).');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    setError(null);
    setSubmitting(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      // ── Check if this user already submitted feedback ──────────────────────
      if (userId) {
        const { data: existing } = await supabase
          .from('tour_feedback')
          .select('id')
          .eq('user_id', userId)
          .maybeSingle();

        if (existing) {
          setError('You have already submitted feedback. Thank you!');
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          setSubmitting(false);
          return;
        }
      }

      let sentiment: TourFeedback['sentiment'];

      if (comment.trim()) {
        // Sentiment is derived ONLY from the visitor's comment text.
        // 1. Local classifier (includes the profanity → negative rule).
        const local = analyzeSentiment(comment);
        sentiment = local.sentiment;

        // 2. The remote API may only refine a neutral result — it can never
        //    override what the comment itself indicates.
        if (local.sentiment === 'neutral') {
          try {
            const sentimentResponse = await fetch(SENTIMENT_API_URL, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                id: uuidv4(),
                text: comment.trim(),
              }),
            });

            if (sentimentResponse.ok) {
              const result = await sentimentResponse.json();
              if (
                result.sentiment === 'positive' ||
                result.sentiment === 'neutral' ||
                result.sentiment === 'negative'
              ) {
                sentiment = result.sentiment;
              }
            } else {
              console.warn('Sentiment API error:', sentimentResponse.status);
            }
          } catch (sentimentError: any) {
            console.warn('Sentiment API unavailable:', sentimentError?.message);
          }
        }
      }

      const feedback: TourFeedback = {
        id:              uuidv4(),
        userId:          userId,
        overallRating:   rating,
        visitType:       visitType!,
        heardFrom,
        comment:         comment.trim(),
        sentiment,
        wouldRecommend:  wouldRecommend!,
        submittedAt:     Date.now(),
      };

      // 1. Persist locally first
      await saveTourFeedback(feedback);

      // 2. Get the REAL authenticated Supabase user
      const {
        data: { user: authUser },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError || !authUser) {
        console.warn('Feedback auth error:', authError?.message);

        setError('Your session could not be verified. Please sign in again.');

        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Error
        );

        return;
      }

      // 3. Send feedback to Supabase using auth.uid()
      const { error: insertError } = await supabase
        .from('tour_feedback')
        .insert({
          id: feedback.id,
          user_id: authUser.id,
          overall_rating: feedback.overallRating,
          visit_type: feedback.visitType,
          heard_from: feedback.heardFrom,
          highlights: feedback.comment || null,
          suggestions: null,
          sentiment: feedback.sentiment || null,
          would_recommend: feedback.wouldRecommend,
          total_artifacts: totalArtifacts,
          submitted_at: new Date(feedback.submittedAt).toISOString(),
        });
    if (insertError) {
      console.warn('Supabase insert error:', insertError.message);

      if (insertError.code === '23505') {
        setError('You have already submitted feedback. Thank you!');
      } else {
        setError(
        'Unable to submit your feedback. Please try again.'
      );
      }

      Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Error
      );

      setSubmitting(false);
      return;
    }

    } catch (err: any) {
      console.warn('Feedback submission error:', err?.message);

      setError(
        'Unable to submit feedback. Please try again.'
      );

      Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Error
      );

      return;
    } finally {
      setSubmitting(false);
    }

    // Persist the flag locally so the modal is never shown again across sessions
    await markFeedbackSubmitted();
    setStep('success');
    };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={dismiss}
      statusBarTranslucent
    >
      {/* Backdrop — no dismiss on tap, user must submit or use the X button */}
      <Animated.View
        style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(10,8,6,0.80)', opacity: fadeAnim }]}
      />

      {/* Sheet */}
      <Animated.View
        style={[
          styles(C).sheet,
          { transform: [{ translateY: slideAnim }] },
        ]}
      >
        {step === 'success' ? (
          <SuccessView onClose={() => {
              Animated.parallel([
                Animated.timing(slideAnim, { toValue: SCREEN_HEIGHT, duration: 350, useNativeDriver: true }),
                Animated.timing(fadeAnim, { toValue: 0, duration: 250, useNativeDriver: true }),
              ]).start(() => onClose());
            }} C={C} />
        ) : (
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{ flex: 1 }}
          >
            {/* Drag Handle */}
            <View style={styles(C).handle} />

            {/* Close */}
            <TouchableOpacity style={styles(C).closeBtn} onPress={dismiss} activeOpacity={0.7}>
              <Ionicons name="close" size={18} color={C.inkMid} />
            </TouchableOpacity>

            <ScrollView
              showsVerticalScrollIndicator={false}
              bounces={false}
              contentContainerStyle={{ paddingBottom: 48 + insets.bottom }}
            >
              {/* ── Hero Header ── */}
              <View style={styles(C).heroSection}>
                <View style={styles(C).trophyCircle}>
                  <Ionicons name="business-outline" size={36} color={C.gold} />
                </View>
                <Text style={styles(C).eyebrow}>TOUR COMPLETE</Text>
                <Text style={styles(C).heroTitle}>You've Explored{'\n'}{TOUR_FEEDBACK_UNLOCK_COUNT} Artifacts!</Text>
                <View style={styles(C).goldDivider} />
                <Text style={styles(C).heroSub}>
                  Share your experience to help us preserve this sacred heritage for future generations.
                </Text>
              </View>

              <View style={styles(C).formBody}>
                {/* ── Overall Rating ── */}
                <View style={styles(C).section}>
                  <SectionHeader icon="star-outline" label="OVERALL EXPERIENCE" C={C} />
                  <StarRating value={rating} onChange={setRating} C={C} />
                </View>

                {/* ── Visit Type ── */}
                <View style={styles(C).section}>
                  <SectionHeader icon="people-outline" label="HOW DID YOU VISIT?" C={C} />
                  <View style={styles(C).chipGrid}>
                    {VISIT_TYPES.map(vt => {
                      const active = visitType === vt.key;
                      return (
                        <TouchableOpacity
                          key={vt.key}
                          onPress={() => { setVisitType(vt.key); Haptics.selectionAsync(); }}
                          activeOpacity={0.75}
                          style={[styles(C).chip, active && styles(C).chipActive]}
                        >
                          <Ionicons name={vt.icon as any} size={16} color={active ? C.gold : C.inkMid} />
                          <Text style={[styles(C).chipLabel, active && styles(C).chipLabelActive]}>
                            {vt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* ── How Did You Hear ── */}
                <View style={styles(C).section}>
                  <SectionHeader icon="megaphone-outline" label="HOW DID YOU HEAR ABOUT US?" C={C} />
                  <View style={styles(C).chipGrid}>
                    {HEARD_FROM_OPTIONS.map(opt => {
                      const active = heardFrom.includes(opt.key);
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          onPress={() => toggleHeardFrom(opt.key)}
                          activeOpacity={0.75}
                          style={[styles(C).chip, active && styles(C).chipActive]}
                        >
                          <Ionicons name={opt.icon as any} size={16} color={active ? C.gold : C.inkMid} />
                          <Text style={[styles(C).chipLabel, active && styles(C).chipLabelActive]}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* ── Your Comments ── */}
                <View style={styles(C).section}>
                  <SectionHeader icon="chatbubble-ellipses-outline" label="YOUR COMMENTS" C={C} />
                  <TextInput
                    style={styles(C).textArea}
                    value={comment}
                    onChangeText={(val) => {
                      setComment(val);
                      setCommentProfanity(findBannedWord(val));
                    }}
                    placeholder="Share what you enjoyed or what could be improved…"
                    placeholderTextColor={C.inkLight}
                    multiline
                    numberOfLines={3}
                    maxLength={500}
                    textAlignVertical="top"
                  />
                  {commentProfanity ? (
                    <View style={styles(C).bannedWarningRow}>
                      <Ionicons name="warning" size={13} color={C.error} />
                      <Text style={styles(C).bannedWarningText}>
                        Inappropriate language detected. Please keep your feedback respectful —
                        it will be flagged for review.
                      </Text>
                    </View>
                  ) : (
                    <Text style={styles(C).charCount}>{comment.length}/500</Text>
                  )}
                </View>

                {/* ── Would Recommend ── */}
                <View style={styles(C).section}>
                  <SectionHeader icon="share-social-outline" label="WOULD YOU RECOMMEND THIS TOUR?" C={C} />
                  <View style={{ flexDirection: 'row', gap: 12 }}>
                    {[
                      { value: true,  label: 'Yes, definitely!', icon: 'thumbs-up' },
                      { value: false, label: 'Not really',       icon: 'thumbs-down' },
                    ].map(opt => {
                      const active = wouldRecommend === opt.value;
                      return (
                        <TouchableOpacity
                          key={String(opt.value)}
                          onPress={() => { setWouldRecommend(opt.value); Haptics.selectionAsync(); }}
                          activeOpacity={0.75}
                          style={[styles(C).recommendBtn, active && styles(C).recommendBtnActive, { flex: 1 }]}
                        >
                          <Ionicons
                            name={opt.icon as any}
                            size={20}
                            color={active ? C.gold : C.inkMid}
                          />
                          <Text style={[styles(C).recommendLabel, active && styles(C).recommendLabelActive]}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* ── Validation Error ── */}
                {error && (
                  <View style={styles(C).errorBox}>
                    <Ionicons name="alert-circle-outline" size={18} color={C.error} />
                    <Text style={styles(C).errorText}>{error}</Text>
                  </View>
                )}

                {/* ── Submit ── */}
                <TouchableOpacity
                  onPress={handleSubmit}
                  disabled={submitting}
                  activeOpacity={0.85}
                  style={[styles(C).submitBtn, (!canSubmit || submitting) && styles(C).submitBtnDisabled]}
                >
                  {submitting ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <>
                      <Ionicons name="send-outline" size={18} color="#FFF" />
                      <Text style={styles(C).submitBtnText}>Submit Feedback</Text>
                    </>
                  )}
                </TouchableOpacity>


              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        )}
      </Animated.View>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
function styles(C: ReturnType<typeof buildC>) {
  return StyleSheet.create({
    sheet: {
      position: 'absolute',
      left: 0, right: 0, bottom: 0,
      height: SCREEN_HEIGHT * 0.94,
      backgroundColor: C.bg,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      overflow: 'hidden',
      borderTopWidth: 1,
      borderColor: C.borderGold,
      shadowColor: C.ink,
      shadowOpacity: 0.28,
      shadowOffset: { width: 0, height: -8 },
      shadowRadius: 24,
      elevation: 28,
    },
    handle: {
      width: 40, height: 4, borderRadius: 2,
      backgroundColor: C.border,
      alignSelf: 'center',
      marginTop: 12, marginBottom: 6,
    },
    closeBtn: {
      position: 'absolute', top: 14, right: 16, zIndex: 10,
      width: 32, height: 32, borderRadius: 16,
      backgroundColor: C.goldGlow,
      borderWidth: 1, borderColor: C.border,
      justifyContent: 'center', alignItems: 'center',
    },

    // Hero
    heroSection: {
      alignItems: 'center',
      paddingTop: 24,
      paddingHorizontal: 28,
      paddingBottom: 28,
      borderBottomWidth: 1,
      borderBottomColor: C.border,
    },
    trophyCircle: {
      width: 80, height: 80, borderRadius: 40,
      backgroundColor: C.goldSoft,
      borderWidth: 1.5, borderColor: C.borderGold,
      alignItems: 'center', justifyContent: 'center',
      marginBottom: 16,
      shadowColor: C.gold, shadowOpacity: 0.15, shadowRadius: 12, elevation: 4,
    },
    eyebrow: {
      fontSize: 9.5, fontWeight: '800', color: C.gold,
      letterSpacing: 3.5, marginBottom: 8,
    },
    heroTitle: {
      fontSize: 26, fontWeight: '900', color: C.ink,
      letterSpacing: -0.6, textAlign: 'center', lineHeight: 33,
    },
    goldDivider: {
      width: 44, height: 3, borderRadius: 2,
      backgroundColor: C.gold, marginTop: 16, marginBottom: 14,
    },
    heroSub: {
      fontSize: 13.5, color: C.inkMid,
      textAlign: 'center', lineHeight: 21,
    },

    // Form
    formBody: { paddingHorizontal: 22, paddingTop: 24 },
    section: { marginBottom: 28 },

    // Chips
    chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
    chip: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      paddingHorizontal: 14, paddingVertical: 9,
      borderRadius: 50,
      backgroundColor: C.goldSoft,
      borderWidth: 1.5, borderColor: C.borderGold,
    },
    chipActive: {
      backgroundColor: C.goldGlow,
      borderColor: C.gold,
    },
    chipLabel: { fontSize: 12, fontWeight: '700', color: C.inkMid },
    chipLabelActive: { color: C.gold },

    // Textarea
    textArea: {
      backgroundColor: C.surface,
      borderWidth: 1.5, borderColor: C.border,
      borderRadius: 16,
      padding: 14,
      fontSize: 14, color: C.ink,
      lineHeight: 22,
      minHeight: 90,
    },
    charCount: {
      fontSize: 10, color: C.inkLight,
      textAlign: 'right', marginTop: 4,
    },
    textAreaWarning: {
      borderColor: C.error,
    },
    bannedWarningRow: {
      flexDirection: 'row', alignItems: 'center', gap: 6,
      marginTop: 6,
    },
    bannedWarningText: {
      flex: 1,
      fontSize: 11, color: C.error, lineHeight: 16,
      fontWeight: '600',
    },

    // Recommend
    recommendBtn: {
      flexDirection: 'row', alignItems: 'center',
      justifyContent: 'center', gap: 8,
      paddingVertical: 14,
      borderRadius: 16,
      backgroundColor: C.goldSoft,
      borderWidth: 1.5, borderColor: C.borderGold,
    },
    recommendBtnActive: {
      backgroundColor: C.goldGlow,
      borderColor: C.gold,
    },
    recommendLabel: { fontSize: 13, fontWeight: '700', color: C.inkMid },
    recommendLabelActive: { color: C.gold },

    // Error
    errorBox: {
      flexDirection: 'row', alignItems: 'flex-start', gap: 10,
      backgroundColor: '#FFF5F5',
      borderWidth: 1, borderColor: '#FFCDD2',
      borderRadius: 12, padding: 14, marginBottom: 16,
    },
    errorText: { flex: 1, fontSize: 13, color: C.error, lineHeight: 19 },

    // Submit
    submitBtn: {
      flexDirection: 'row', alignItems: 'center',
      justifyContent: 'center', gap: 10,
      backgroundColor: C.ink,
      paddingVertical: 17, borderRadius: 50,
      shadowColor: C.ink, shadowOpacity: 0.15,
      shadowOffset: { width: 0, height: 4 }, shadowRadius: 10, elevation: 4,
    },
    submitBtnDisabled: { opacity: 0.45 },
    submitBtnText: {
      color: '#FFF', fontSize: 15, fontWeight: '700', letterSpacing: 0.3,
    },
  });
}
