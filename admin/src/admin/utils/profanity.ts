/* eslint-disable prettier/prettier */
/**
 * Multilingual profanity detector for the admin dashboard.
 *
 * Mirrors the mobile app's detector (src/utils/bannedWords.ts) so both
 * classify the same way. Matching strategy:
 *   1. Short words (≤ 4 chars) must match a whole token exactly
 *      (prevents "culture" → "cu", "class" → "ass").
 *   2. Long words / multi-word phrases (≥ 5 chars) are matched as
 *      substrings of the space-flattened text.
 */

const normalizeKeepSpaces = (value: string): string =>
  value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/0/g, "o")
    .replace(/1/g, "i")
    .replace(/3/g, "e")
    .replace(/4/g, "a")
    .replace(/5/g, "s")
    .replace(/7/g, "t")
    .replace(/@/g, "a")
    .replace(/\$/g, "s")
    // strip censorship separators between letters ("f*ck" → "fck", "b.tch" → "btch")
    .replace(/([a-z0-9])[*~^_.](?=[a-z0-9])/g, "$1")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const RAW_WORDS: string[] = [
  // Tagalog / Filipino
  "putang ina", "putangina", "putanginamo", "tangina", "tang ina",
  "kingina", "kinginamo", "inamo", "ina mo",
  "potangina", "puta", "putang", "putcha", "pucha",
  "punyeta", "leche", "lintik",
  "pakshet", "pakyu", "buwisit", "bwisit",
  "hayop ka", "hinayupak",
  "gago", "gaga", "tarantado", "tarantada",
  "ulol", "ulul", "bobo", "engot", "shunga",
  "ungas", "gunggong", "siraulo",
  "kupal", "hudas", "demonyo",
  "walang kwenta", "hampaslupa",
  "hindot", "kantot", "kantutan",
  "iyot", "jakol", "salsal",
  "chupa", "tsupa",
  "puke", "puki", "pekpek", "pukinangina", "pokpok",
  "burat", "titi", "tamod", "bayag", "bulbol", "suso",
  "malandi", "kerengkeng", "bilat",
  "bastos", "tae",
  "amputa", "amputangina",
  "pisti", "piste", "yawa", "atay",
  "buang", "bugok", "inutil",
  "bwakananginamo", "walanghiya","walangya", "walanghiya", "walanghiya ka",
  "ogag", "tanginamo",
  "pota", "potah", "shet",
  // Cebuano / Bisaya
  "giatay", "bayot", "buyag",
  // Ilocano
  "ukinnam", "ukininam",
  // English
  "fuck", "fucker", "fucking", "fucked", "motherfucker",
  "shit", "shitty", "bullshit",
  "bitch", "son of a bitch", "bastard", "asshole", "arsehole",
  "ass", "dick", "dickhead", "cock", "cocksucker", "prick",
  "pussy", "cunt", "twat", "whore", "slut", "skank",
  "douchebag", "wanker", "bollocks", "bugger",
  "jackass", "dumbass", "dumbfuck",
  "retard", "retarded", "moron", "idiot",
  "rape", "blowjob", "handjob", "dildo",
  "nigger", "nigga", "faggot", "dyke", "tranny",
  "chink", "gook", "kike", "wetback",
  // Spanish
  "puto", "mierda", "cabron", "pendejo",
  "joder", "verga", "chingada", "chinga tu madre", "hijo de puta",
  "culero", "mamada", "maricon", "gilipollas", "capullo", "zorra", "pinche",
  "boludo", "pelotudo", "carajo",
  // French
  "merde", "putain", "connard", "connasse", "salope", "encule",
  "nique ta mere", "fils de pute", "batard",
  // German
  "scheisse", "arschloch", "fotze", "wichser",
  "hurensohn", "schlampe", "fick dich",
  // Italian
  "cazzo", "stronzo", "vaffanculo", "puttana", "troia", "minchia",
  // Portuguese
  "porra", "buceta", "filho da puta", "vai tomar no cu", "viado", "arrombado",
  // Indonesian / Malay
  "anjing", "bangsat", "bajingan", "kontol", "memek",
  "ngentot", "jancok", "jancuk", "pukimak", "sundal",
  // Vietnamese
  "dit me", "dit con me", "con cho",
  // Japanese (romaji)
  "chikushou", "kisama", "temee",
  // Korean (romanized)
  "sibal", "ssibal", "gaesaekki", "byeongsin",
  // Chinese (pinyin)
  "shabi", "wang ba dan", "biao zi", "hundan",
  // Hindi / Urdu (romanized)
  "madarchod", "behenchod", "bhosdike", "chutiya", "chutiye",
  "gandu", "harami", "randi", "saala", "kamina",
  // Arabic (romanized)
  "sharmouta", "manyak", "khara",
  // Russian (romanized)
  "blyat", "blyad", "pizda", "pizdec", "mudak", "govno", "pidor",
  // Turkish
  "orospu", "yarrak", "pezevenk",
  // Dutch
  "klootzak", "godverdomme",
];

const normalize = (value: string): string =>
  normalizeKeepSpaces(value).replace(/ /g, "");

const ALL_WORDS: string[] = RAW_WORDS.map(normalize).filter((w) => w.length >= 2);

const SHORT_WORDS = new Set(ALL_WORDS.filter((w) => w.length <= 4));
const LONG_WORDS = ALL_WORDS.filter((w) => w.length >= 5);

/** Returns the matched banned word (normalized) or null if the text is clean. */
export function findProfanity(text: string): string | null {
  const spaced = normalizeKeepSpaces(text ?? "");
  if (!spaced) return null;

  const tokens = spaced.split(" ");
  for (const token of tokens) {
    if (SHORT_WORDS.has(token)) return token;
  }

  const flatText = spaced.replace(/ /g, "");
  return LONG_WORDS.find((word) => flatText.includes(word)) ?? null;
}

/** True when the text contains any banned word. */
export function isProfane(text: string): boolean {
  return findProfanity(text) !== null;
}
