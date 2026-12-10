/**
 * Local rule-based sentiment classifier for the mobile app.
 *
 * - Works fully offline (no external API needed).
 * - Any banned/profane word found in the text forces a "negative" result,
 *   no matter how many positive words surround it.
 * - Falls back to a scored keyword list (English + PH languages) similar to
 *   the admin classifier.
 */

import { findBannedWord } from './bannedWords';

export type Sentiment = 'positive' | 'neutral' | 'negative';

export interface SentimentResult {
  sentiment: Sentiment;
  score: number;
  positiveHits: number;
  negativeHits: number;
  /** True when profanity was detected — sentiment is always "negative". */
  profane: boolean;
  /** The normalized banned word that matched, if any. */
  matchedProfanity: string | null;
}

// ─── Keyword lists ───────────────────────────────────────────────────────────

const POSITIVE_WORDS: Record<string, number> = {
  excellent: 3, outstanding: 3, amazing: 3, incredible: 3, fantastic: 3,
  superb: 3, wonderful: 3, exceptional: 3, brilliant: 3,
  great: 2, good: 2, awesome: 2, love: 2, loved: 2, beautiful: 2,
  perfect: 2, enjoy: 2, enjoyed: 2, happy: 2, delighted: 2, satisfied: 2,
  recommend: 2, helpful: 2, informative: 2, educational: 2, interesting: 2,
  fascinating: 2, engaging: 2, welcoming: 2, friendly: 2, clean: 2,
  organized: 2, peaceful: 2, sacred: 1, blessed: 2, inspiring: 2,
  nice: 1, okay: 1, fine: 1, decent: 1, liked: 1, fun: 1, cool: 1,
  pleasant: 1, worth: 1, learned: 1, appreciate: 1, convenient: 1,
  accessible: 1, accommodating: 1, 'well-maintained': 2,
  // Filipino / Taglish
  maganda: 2, ganda: 2, magaling: 2, astig: 2, galing: 2, masaya: 2,
  sulit: 2, ayos: 1, okey: 1, natutuwa: 2, natuwa: 2, 'gustong-gusto': 3,
  gusto: 1, napakaganda: 3, malinis: 2, kaaya: 2, 'kaaya-aya': 2,
  // Cebuano / Ilocano
  nindot: 2, maayo: 2, kuyaw: 2, bongga: 2, naragsak: 2, naimbag: 2,
};

const NEGATIVE_WORDS: Record<string, number> = {
  terrible: -3, horrible: -3, awful: -3, dreadful: -3, disgusting: -3,
  appalling: -3, atrocious: -3, trash: -3, garbage: -3, useless: -3,
  bad: -2, poor: -2, disappointing: -2, disappointed: -2, worst: -2,
  broken: -2, rude: -2, dirty: -2, crowded: -2, boring: -2,
  unhelpful: -2, disorganized: -2, overpriced: -2, expensive: -2,
  slow: -2, outdated: -2, uncomfortable: -2, misleading: -2, hate: -3,
  ugly: -2, unsafe: -2, disrespectful: -3, unruly: -2, 'waste of time': -3,
  mediocre: -1, average: -1, lacking: -1, missing: -1, confusing: -1,
  unclear: -1, difficult: -1, messy: -1, noisy: -1,
  // Filipino / Taglish
  pangit: -2, masama: -2, mahal: -1, malungkot: -2, 'walang kwenta': -3,
  nakakabigo: -2, nakakairita: -2, 'hindi sulit': -2, madumi: -2,
  // Cebuano / Ilocano
  daotan: -2, 'dili maayo': -2, makalagot: -2, narigat: -2, dakes: -2,
};

const NEGATORS = new Set([
  'not', 'dont', 'doesnt', 'didnt', 'cant', 'cannot', 'wont', 'isnt',
  'arent', 'werent', 'never', 'hardly', 'barely', 'scarcely', 'without',
  'hindi', 'wala', 'dili', 'saan', 'diay',
]);

const THRESHOLD = 1;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function tokenize(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/\b(don't|doesn't|didn't|can't|won't|isn't|aren't|weren't)\b/g, (c) =>
      c.replace(/['’]/g, ''),
    )
    // collapse leetspeak used to evade filters
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e')
    .replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't')
    .replace(/@/g, 'a').replace(/\$/g, 's')
    .replace(/[^a-z0-9\- ]/g, ' ');
  return normalized.split(/[\s-]+/).filter(Boolean);
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function analyzeSentiment(text: string): SentimentResult {
  if (!text || !text.trim()) {
    return {
      sentiment: 'neutral', score: 0,
      positiveHits: 0, negativeHits: 0,
      profane: false, matchedProfanity: null,
    };
  }

  // ── 1. Profanity check — ALWAYS negative, overrides everything ──
  const matchedProfanity = findBannedWord(text);

  if (matchedProfanity) {
    return {
      sentiment: 'negative',
      score: -5,
      positiveHits: 0,
      negativeHits: 1,
      profane: true,
      matchedProfanity,
    };
  }

  // ── 2. Keyword scoring with a 3-token negation window ──
  const tokens = tokenize(text);
  let score = 0;
  let positiveHits = 0;
  let negativeHits = 0;
  let negationTokensLeft = 0;

  for (const token of tokens) {
    if (NEGATORS.has(token)) {
      negationTokensLeft = 3; // negation carries across up to 3 tokens
      continue;
    }

    const posScore = POSITIVE_WORDS[token];
    const negScore = NEGATIVE_WORDS[token];

    if (posScore !== undefined) {
      const applied = negationTokensLeft > 0 ? -posScore : posScore;
      score += applied;
      if (applied > 0) positiveHits++;
      else negativeHits++;
      negationTokensLeft = 0;
      continue;
    }

    if (negScore !== undefined && negScore !== 0) {
      // A negator before a negative word softens it ("not bad" → mildly positive)
      const applied = negationTokensLeft > 0 ? Math.min(-negScore, 1) : negScore;
      score += applied;
      if (applied < 0) negativeHits++;
      else positiveHits++;
      negationTokensLeft = 0;
      continue;
    }

    if (negationTokensLeft > 0) negationTokensLeft--;
  }

  const sentiment: Sentiment =
    score > THRESHOLD ? 'positive' : score < -THRESHOLD ? 'negative' : 'neutral';

  return { sentiment, score, positiveHits, negativeHits, profane: false, matchedProfanity: null };
}

/** Convenience: return only the label. */
export function getSentiment(text: string): Sentiment {
  return analyzeSentiment(text).sentiment;
}
