/**
 * Multilingual profanity / banned-word detector.
 *
 * Matching strategy (fixes false positives like "culture" → "cu",
 * "class" → "ass", "circumference" → "cum"):
 *   1. Short words (≤ 4 chars) must match a whole token exactly.
 *   2. Long words / multi-word phrases (≥ 5 chars) are matched as
 *      substrings of the space-flattened text, so variants and
 *      embedded uses ("putanginamo" inside a longer rant) still match.
 */

const normalizeKeepSpaces = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/0/g, 'o')
    .replace(/1/g, 'i')
    .replace(/3/g, 'e')
    .replace(/4/g, 'a')
    .replace(/5/g, 's')
    .replace(/7/g, 't')
    .replace(/@/g, 'a')
    .replace(/\$/g, 's')
    // strip censorship separators between letters ("f*ck" → "fck", "b.tch" → "btch")
    .replace(/([a-z0-9])[*~^_.](?=[a-z0-9])/g, '$1')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

// Inlined word list — no file I/O, no asset bundling required.
const RAW_WORDS: string[] = [
  // Tagalog / Filipino
  'putang ina','putangina','putang ina mo','putanginamo','putangina mo',
  'tangina','tang ina','tanga','tang ina mo','tangina mo',
  'kingina','kinginamo','inamo','ina mo',
  'potangina','potang ina','puta','putang','putcha','pucha',
  'punyeta','puñeta','leche','lintik','lintek',
  'pakshet','pakshit','pakyu','pak yu','buwisit','bwisit','bwiset',
  'hayop ka','hayup','hinayupak','animal ka',
  'gago','gaga','gagu','tarantado','tarantada',
  'ulol','ulul','bobo','bobong','tangang','engot','shunga',
  'ungas','gunggong','siraulo','sira ulo',
  'kupal','kupal ka','hudas','demonyo','demonyo ka',
  'walang kwenta','hampaslupa',
  'hindot','hindutan','kantot','kantutan','kantotin',
  'iyot','iyutan','jakol','jakolero','salsal',
  'chupa','tsupa','supsop',
  'puke','puki','pekpek','pukinangina','pukinang ina','pokpok','pokpok ka',
  'burat','etits','titi','tite','tamod','bayag','bulbol','suso',
  'malandi','higad','kerengkeng','bilat',
  'bastos','tae','tae ka',
  'ampota','amputa','amputangina','ampucha',
  'pisti','piste','pesteng yawa','pesteng','yawa','atay',
  'buang','bugok','buwang','lecheng','lechugas','susmaryosep',
  'inutil','bwakananginamo','bwakanang ina','bwakanang',
  'walanghiya','walang hiya','hayop','salot',
  'gagong','gagita','ogag','ogags','tarantadong',
  'pota','potah','shet','sheet','syet',
  'pakingshet','pakingsyet','pakingshit','pakyu ka',
  'sakit sa ulo ka','tanginamo','tangina mo',
  'kantutan tayo','hindutan tayo',
  // Cebuano / Bisaya
  'yawa ka','pisting yawa','piste yawa','buang ka','atay ka',
  'iring','bilat ka','oten','otin','bayot','lubot','buyag',
  'yawaa','giatay','gago ka',
  // Ilocano
  'ukinnam','ukininam','puki ni nanangmo',
  'ukinnam ti ina mo','kayat ko ti kantutan',
  // English
  'fuck','fucker','fucking','fucked','motherfucker','mother fucker',
  'motherfucking','fuk','fck','fuq',
  'shit','shitty','bullshit',
  'bitch','bitches','son of a bitch','bastard','asshole','arsehole',
  'ass','dick','dickhead','cock','cocksucker','prick',
  'pussy','cunt','twat','whore','slut','skank','hoe',
  'douche','douchebag','wanker','tosser','bollocks','bugger',
  'jerk off','jackass','dumbass','dumbfuck',
  'retard','retarded','moron','idiot',
  'cumshot','blowjob','handjob','dildo',
  'rape','anal','penis','vagina','boobs','tits','nipple',
  'masturbate','masturbation','orgasm',
  'porn','porno','pornography','rapist','molest',
  'boobs','titties','nipple',
  'nigger','nigga','faggot','dyke','tranny',
  'chink','gook','spic','kike','wetback','coon',
  // Spanish
  'puto','mierda','cabron','cabrón','pendejo','pendeja',
  'coño','joder','verga','chingar','chingada','chingadera',
  'chinga tu madre','hijo de puta','hijueputa',
  'culero','mamada','mamón','marica','maricón',
  'gilipollas','capullo','zorra','pinche',
  'la concha de tu madre','boludo','pelotudo','carajo',
  // French
  'merde','putain','connard','connasse','salope','enculé','encule',
  'foutre','bordel','nique ta mère','fils de pute',
  'couilles','batard','bâtard',
  // German
  'scheisse','scheiße','arschloch','fotze','wichser',
  'hurensohn','schlampe','fick dich','ficken',
  'schwuchtel','mistkerl',
  // Italian
  'cazzo','stronzo','stronza','vaffanculo',
  'puttana','troia','figlio di puttana','minchia',
  'coglione','porco dio','bastardo',
  // Portuguese
  'porra','foda-se','fodase','buceta',
  'filho da puta','fdp','vai tomar no cu','viado','cacete','arrombado',
  // Indonesian / Malay
  'anjing','anjir','bangsat','bajingan','kontol','memek',
  'ngentot','jancok','jancuk','pukimak',
  'sundal','pantat','celaka','lancau','puki mak kau',
  // Thai (romanized)
  'ai hia','ee hia','ai kwai','ai sat',
  // Vietnamese
  'dit me','dit con me','con cho','do ngu','mat day',
  // Japanese (romaji)
  'chikushou','kisama','temee',
  'chinko','manko',
  // Korean (romanized)
  'sibal','ssibal','gaesaekki','byeongsin',
  'nyeon','ssibaljomna',
  // Chinese (pinyin)
  'cnm','sha bi','shabi','ta ma de','tmd',
  'wang ba dan','ni ma si le','biao zi','hundan',
  // Hindi / Urdu (romanized)
  'madarchod','behenchod','bhenchod','bhosdike','bhosdi',
  'chutiya','chutiye','gandu','harami','haramzada',
  'randi','saala','kamina',
  // Arabic (romanized)
  'kus ummak','sharmouta','sharmuta',
  'ibn sharmouta','manyak',
  'khara','ibn kalb',
  // Russian (romanized)
  'blyat','blyad','suka blyat',
  'pizda','pizdec','yebat','ebat','mudak','govno',
  'zalupa','pidor','pidoras',
  // Turkish
  'orospu','orospu cocugu','amina koyayim',
  'yarrak','gavat','pezevenk',
  // Dutch
  'klootzak','godverdomme',
  // Leet / evasion variants
  'fuxk','phuck','sh1t','b1tch','a$$hole','d1ck',
  'c0ck','p*ssy','put@','put4ng ina',
  't4ngina','g@go','g4go','b0bo','t@nga','ul0l','p0kpok','j@kol',
];

const normalize = (value: string): string => normalizeKeepSpaces(value).replace(/ /g, '');

const ALL_WORDS: string[] = RAW_WORDS.map(normalize).filter((w) => w.length >= 2);

// Short words need exact token matches to avoid substring false positives
// ("ass" must not match "class", "cu" must not match "culture").
const SHORT_WORDS = new Set(ALL_WORDS.filter((w) => w.length <= 4));
const LONG_WORDS = ALL_WORDS.filter((w) => w.length >= 5);

/**
 * Returns the matched banned word (normalized) or null if the text is clean.
 *
 * Two-pass detection:
 *   Pass 1 — whole-token comparison for short words.
 *   Pass 2 — substring scan (on the space-flattened text) for long words
 *            and multi-word phrases, so "putang ina mo" and "putanginamo"
 *            both match.
 */
export const findBannedWord = (comment: string): string | null => {
  const spaced = normalizeKeepSpaces(comment);
  if (!spaced) return null;

  // Pass 1: exact token match (short words)
  const tokens = spaced.split(' ');
  for (const token of tokens) {
    if (SHORT_WORDS.has(token)) return token;
  }

  // Pass 2: substring match (long words + phrases)
  const flatText = spaced.replace(/ /g, '');
  return LONG_WORDS.find((word) => flatText.includes(word)) ?? null;
};

/** Returns every distinct banned word found in the text (for UI feedback). */
export const findBannedWords = (comment: string): string[] => {
  const spaced = normalizeKeepSpaces(comment);
  if (!spaced) return [];
  const tokens = spaced.split(' ');
  const flatText = spaced.replace(/ /g, '');
  const found = new Set<string>();
  for (const token of tokens) {
    if (SHORT_WORDS.has(token)) found.add(token);
  }
  for (const word of LONG_WORDS) {
    if (flatText.includes(word)) found.add(word);
  }
  return Array.from(found);
};
