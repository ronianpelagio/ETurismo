export const ARTIFACT_CATEGORIES = [
  "Sacred Vessels",
  "Vestments",
  "Altar Furnishings",
  "Devotional Objects",
  "Sacramentals",
] as const;

export const ARTIFACT_LANGUAGES = [
  { code: "en", label: "English", flag: "🇺🇸", mmLang: "en-US" },
  { code: "fil", label: "Filipino", flag: "🇵🇭", mmLang: "tl-PH" },
  { code: "ceb", label: "Bisaya", flag: "🇵🇭", mmLang: "ceb-PH" },
  { code: "ilo", label: "Ilocano", flag: "🇵🇭", mmLang: "ilo-PH" },
  { code: "hil", label: "Hiligaynon", flag: "🇵🇭", mmLang: "hil-PH" },
  { code: "ja", label: "Japanese", flag: "🇯🇵", mmLang: "ja-JP" },
  { code: "es", label: "Spanish", flag: "🇪🇸", mmLang: "es-ES" },
  { code: "ko", label: "Korean", flag: "🇰🇷", mmLang: "ko-KR" },
] as const;

export type ArtifactLanguageCode = (typeof ARTIFACT_LANGUAGES)[number]["code"];

export const FISH_AUDIO_LANGUAGES = ["ceb", "ilo", "hil"] as const;
