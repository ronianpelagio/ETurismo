import React, { useState } from 'react';
import { Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppTheme } from '../../../context/ThemeContext';
import SettingsPageShell, { settingsPalette } from '../../../features/settings/components/SettingsPageShell';
import { SectionLabel } from '../../../features/settings/components/PreferenceCard';
import { Enter, Press, Pop, Breathe, animateLayout } from '../../../features/motion';

const FAQS = [
  { question: 'How do I add an artifact to my favorites?', answer: 'Open an artifact and tap the heart icon. You can find it later under Favorite Artifacts on your profile.' },
  { question: 'Can I listen to guides in different languages?', answer: 'Yes. The available artifact guides can be played in English, Tagalog,Bisaya, hiligaynon,Ilocano, Japanese, Spanish, or Korean.' },
  { question: 'How do I scan a QR code?', answer: 'Tap the Scan button in the main navigation, allow camera access, and place the museum QR code within the frame.' },
];

export default function HelpSupport({ navigation }: any) {
  const { theme } = useAppTheme();
  const C = settingsPalette(theme);
  const styles = createStyles(C);
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <SettingsPageShell navigation={navigation} title="Help & Support" eyebrow="WE'RE HERE TO HELP"
      headline="Find an answer quickly" description="Browse common questions or contact the ETurismo team directly."
      icon="help-buoy-outline">
      <Enter from="left" distance={16}>
        <SectionLabel C={C}>POPULAR QUESTIONS</SectionLabel>
      </Enter>
      <View style={styles.faqList}>
        {FAQS.map((faq, index) => {
          const open = openIndex === index;
          return (
            <Enter key={faq.question} index={index} delay={120}>
            <Press style={[styles.faq, open && styles.faqOpen]} scaleTo={0.98}
              onPress={() => { animateLayout(); setOpenIndex(open ? null : index); }} activeOpacity={0.78}
              accessibilityRole="button" accessibilityState={{ expanded: open }}>
              <View style={styles.faqHeader}>
                <Pop delay={250 + index * 90} style={styles.questionIcon}><Ionicons name="help" size={14} color={C.gold} /></Pop>
                <Text style={styles.question}>{faq.question}</Text>
                <Pop trigger={open} from={0.6}>
                  <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={17} color={open ? C.gold : C.inkDim} />
                </Pop>
              </View>
              {open ? <Text style={styles.answer}>{faq.answer}</Text> : null}
            </Press>
            </Enter>
          );
        })}
      </View>

      <Enter from="left" distance={16} delay={450}>
        <SectionLabel C={C}>CONTACT SUPPORT</SectionLabel>
      </Enter>
      <Enter delay={520} from="zoom">
      <Press style={styles.contactCard} scaleTo={0.97}
        onPress={() => Linking.openURL('mailto:eturismoapp@gmail.com?subject=ETurismo%20Support')}
        activeOpacity={0.78} accessibilityRole="link" accessibilityLabel="Email ETurismo support">
        <Breathe amount={0.07} style={styles.contactIcon}><Ionicons name="mail-outline" size={20} color={C.gold} /></Breathe>
        <View style={styles.contactCopy}><Text style={styles.contactTitle}>Email support</Text><Text style={styles.contactText}>eturismoapp@gmail.com</Text></View>
        <Ionicons name="arrow-forward" size={18} color={C.gold} />
      </Press>
      </Enter>
    </SettingsPageShell>
  );
}

function createStyles(C: ReturnType<typeof settingsPalette>) {
  return StyleSheet.create({
    faqList: { gap: 9, marginBottom: 22 },
    faq: { padding: 15, borderRadius: 16, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
    faqOpen: { borderColor: C.borderGold, backgroundColor: C.raised },
    faqHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    questionIcon: { width: 28, height: 28, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: C.goldSoft },
    question: { flex: 1, color: C.ink, fontSize: 13.5, fontWeight: '700' },
    answer: { color: C.inkMid, fontSize: 12, lineHeight: 19, marginTop: 11, marginLeft: 38 },
    contactCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, borderRadius: 17, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
    contactIcon: { width: 42, height: 42, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: C.goldSoft, borderWidth: 1, borderColor: C.borderGold },
    contactCopy: { flex: 1 },
    contactTitle: { color: C.ink, fontSize: 13.5, fontWeight: '800' },
    contactText: { color: C.inkDim, fontSize: 11.5, marginTop: 2 },
  });
}
