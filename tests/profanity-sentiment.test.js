// Quick node test of the shared profanity + sentiment behavior.
// Run: node tests/profanity-sentiment.test.js

const path = require('path');
const fs = require('fs');

// The utils are TypeScript — inline-compile a tiny loader via ts-node isn't
// available, so we transpile with the project's TypeScript install.
const ts = require(path.join(__dirname, '..', 'node_modules', 'typescript'));

const modCache = {};

function loadTs(relPath) {
  const src = fs.readFileSync(path.join(__dirname, '..', relPath), 'utf8');
  const out = ts.transpileModule(src, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2019 },
  }).outputText;
  const mod = { exports: {} };
  modCache[relPath] = mod;
  const shimRequire = (id) => {
    // Resolve relative TS imports against the same directory
    const resolved = path.posix.join(path.posix.dirname(relPath), id);
    if (modCache[resolved]) return modCache[resolved].exports;
    if (modCache[resolved + '.ts']) return modCache[resolved + '.ts'].exports;
    return require(id);
  };
  new Function('module', 'exports', 'require', out)(mod, mod.exports, shimRequire);
  return mod.exports;
}

const { findBannedWord, findBannedWords } = loadTs('src/utils/bannedWords.ts');
const { analyzeSentiment } = loadTs('src/utils/sentiment.ts');
loadTs('admin/src/admin/utils/profanity.ts');
const {
  analyzeSentiment: analyzeAdminSentiment,
  getTourFeedbackSentiment,
} = loadTs('admin/src/admin/utils/sentiment.ts');

let failures = 0;
function check(name, cond) {
  console.log((cond ? '  ✓ ' : '  ✗ ') + name);
  if (!cond) failures++;
}

console.log('\nProfanity false positives (must NOT match):');
check('"The culture here is rich" is clean', findBannedWord('The culture here is rich') === null);
check('"Beautiful classical music" is clean', findBannedWord('Beautiful classical music') === null);
check('"Learned about our heritage" is clean', findBannedWord('Learned about our heritage') === null);
check('"A very peaceful and sacred visit" is clean', findBannedWord('A very peaceful and sacred visit') === null);
check('"The collection was well-maintained" is clean', findBannedWord('The collection was well-maintained') === null);

console.log('\nProfanity true positives (MUST match):');
check('"putang ina ang init" matches', findBannedWord('putang ina ang init') !== null);
check('"PUTANGINA MO" (caps) matches', findBannedWord('PUTANGINA MO') !== null);
check('"p0t4ng1n4" (leet) matches', findBannedWord('p0t4ng1n4') !== null);
check('"gago ka" matches', findBannedWord('gago ka') !== null);
check('"what the fuck" matches', findBannedWord('what the fuck') !== null);
check('"f*ck this place" matches', findBannedWord('f*ck this place') !== null);
check('"yawa" matches', findBannedWord('yawa ka') !== null);

console.log('\nSentiment with profanity (must be negative):');
check('"Fucking amazing museum" → negative (profanity overrides praise)', analyzeSentiment('Fucking amazing museum').sentiment === 'negative');
check('"ang ganda gago ng place" → negative', analyzeSentiment('ang ganda gago ng place').sentiment === 'negative');
check('profane flag set', analyzeSentiment('what the fuck').profane === true);
check('admin profanity overrides stored positive sentiment', getTourFeedbackSentiment('A great tour, what the fuck', null, 'positive') === 'negative');
check('admin detects profanity in suggestions', getTourFeedbackSentiment('A great tour', 'This was shit', 'positive') === 'negative');
check('admin retains stored sentiment for clean feedback', getTourFeedbackSentiment('A great tour', null, 'neutral') === 'neutral');
check('admin detects profanity using its classifier', analyzeAdminSentiment('Amazing tour, gago ka').sentiment === 'negative');

console.log('\nSentiment normal cases:');
check('"The tour was excellent and very informative" → positive', analyzeSentiment('The tour was excellent and very informative').sentiment === 'positive');
check('"Nag-enjoy ako, maganda ang collection" → positive', analyzeSentiment('Nag-enjoy ako, maganda ang collection').sentiment === 'positive');
check('"The place was dirty and the guide was rude" → negative', analyzeSentiment('The place was dirty and the guide was rude').sentiment === 'negative');
check('"not bad, actually pretty good" → positive/neutral (not negative)', analyzeSentiment('not bad, actually pretty good').sentiment !== 'negative');
check('"It was okay" → neutral-ish', ['neutral', 'positive'].includes(analyzeSentiment('It was okay').sentiment));
check('"hindi maganda ang display" → negative', analyzeSentiment('hindi maganda ang display').sentiment === 'negative');

console.log(`\n${failures === 0 ? 'ALL PASSED' : failures + ' FAILED'}`);
process.exit(failures === 0 ? 0 : 1);
