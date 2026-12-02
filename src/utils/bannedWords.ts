const normalize = (value: string): string =>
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
    .replace(/[^a-z0-9]/g, '');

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
  'cum','cumshot','blowjob','handjob','anal','dildo',
  'porn','porno','pornography','rape','rapist','molest',
  'masturbate','masturbation','orgasm',
  'boobs','tits','titties','nipple','penis','vagina',
  'nigger','nigga','faggot','fag','dyke','tranny',
  'chink','gook','spic','kike','wetback','paki','coon','cracker',
  // Spanish
  'puto','mierda','cabron','cabrón','pendejo','pendeja',
  'coño','joder','verga','chingar','chingada','chingadera',
  'chinga tu madre','hijo de puta','hijueputa',
  'culero','culo','mamada','mamón','marica','maricón',
  'gilipollas','capullo','zorra','pinche','concha',
  'la concha de tu madre','boludo','pelotudo','carajo',
  // French
  'merde','putain','connard','connasse','salope','enculé','encule',
  'foutre','bordel','nique ta mère','ntm','fils de pute','bite',
  'couilles','con','conne','batard','bâtard',
  // German
  'scheisse','scheiße','arschloch','fotze','wichser',
  'hurensohn','hure','schlampe','fick dich','ficken',
  'verdammt','schwuchtel','mistkerl','depp',
  // Italian
  'cazzo','merda','stronzo','stronza','vaffanculo',
  'puttana','troia','figlio di puttana','minchia',
  'coglione','porco dio','bastardo',
  // Portuguese
  'caralho','porra','foda-se','fodase','buceta','cu',
  'filho da puta','fdp','vai tomar no cu','viado','cacete','arrombado',
  // Indonesian / Malay
  'anjing','anjir','babi','bangsat','bajingan','kontol','memek',
  'ngentot','jancok','jancuk','asu','tai','kimak','pukimak',
  'sial','bodoh','sundal','pantat','celaka','lancau','puki mak kau',
  // Thai (romanized)
  'hia','ai hia','ee hia','kwai','ai kwai','satta','mueng','ai sat',
  // Vietnamese
  'dit me','dit con me','dm','dcm','cac','lon','con cho','do ngu','mat day',
  // Japanese (romaji)
  'kuso','chikushou','baka','aho','kisama','temee',
  'yarimasu','chinko','manko',
  // Korean (romanized)
  'sibal','ssibal','gaesaekki','gae saekki','byeongsin',
  'jiral','jot','nyeon','ssibaljomna',
  // Chinese (pinyin)
  'cao ni ma','cnm','sha bi','shabi','ta ma de','tmd',
  'wo cao','gun dan','wang ba dan','ni ma si le','biao zi','hundan',
  // Hindi / Urdu (romanized)
  'madarchod','behenchod','bhenchod','bhosdike','bhosdi',
  'chutiya','chutiye','gandu','gaand','harami','haramzada',
  'randi','lund','lauda','kutta','kutti','saala','kamina',
  // Arabic (romanized)
  'kus','kuss','kus ummak','sharmouta','sharmuta',
  'ibn sharmouta','ibn el sharmouta','manyak',
  'ayri','ayre','zebi','zeb','khara','kalb','ibn kalb',
  // Russian (romanized)
  'blyat','blyad','suka','suka blyat','huy','hui',
  'pizda','pizdec','yebat','ebat','mudak','govno',
  'zalupa','pidor','pidoras',
  // Turkish
  'siktir','orospu','orospu cocugu','amk','amina koyayim',
  'yarrak','pic','göt','got','ibne','gavat','pezevenk',
  // Dutch
  'kut','kanker','tering','klootzak','hoer','lul',
  'godverdomme','verdomme','flikker','trut',
  // Leet / evasion variants
  'fuxk','phuck','sh1t','b1tch','a$$hole','d1ck',
  'c0ck','p*ssy','pvta','put@','put4ng ina',
  't4ngina','g@go','g4go','b0bo','t@nga','ul0l','p0kpok','j@kol',
];

const BANNED_WORDS: string[] = RAW_WORDS.map(normalize).filter((w) => w.length >= 2);

/** Returns the matched banned word (normalized) or null if the text is clean. */
export const findBannedWord = (comment: string): string | null => {
  const normalized = normalize(comment);
  if (!normalized) return null;
  return BANNED_WORDS.find((word) => normalized.includes(word)) ?? null;
};
