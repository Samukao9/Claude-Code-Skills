import test from 'node:test';
import assert from 'node:assert/strict';
import { pronounce, tidy, oneStress, parsePronunciation, parseJoins, joined, unsettled, parseSounds, unheard, alike } from '../tools/pron.mjs';

const dict = { boot: 'B UW1 T', watch: 'W AA1 CH', rent: 'R EH1 N T', snow: 'S N OW1', pants: 'P AE1 N T S', board: 'B AO1 R D', live: 'L AY1 V', call: 'K AO1 L', walk: 'W AO1 K', make: 'M EY1 K', stop: 'S T AA1 P', happy: 'HH AE1 P IY0', slow: 'S L OW1' };

test('uses the course override before the dictionary', () => {
  assert.equal(pronounce('live', dict, { live: { arpa: 'L IH1 V' } }), 'L IH1 V');
  assert.equal(pronounce('boot', dict, {}), 'B UW1 T');
});

test('derives regular endings with the right final sound', () => {
  assert.equal(pronounce('boots', dict, {}), 'B UW1 T S');
  assert.equal(pronounce('calls', dict, {}), 'K AO1 L Z');
  assert.equal(pronounce('watches', dict, {}), 'W AA1 CH IH0 Z');
  assert.equal(pronounce("boot's", dict, {}), 'B UW1 T S');
  assert.equal(pronounce('rented', dict, {}), 'R EH1 N T IH0 D');
  assert.equal(pronounce('walked', dict, {}), 'W AO1 K T');
  assert.equal(pronounce('called', dict, {}), 'K AO1 L D');
  assert.equal(pronounce('making', dict, {}), 'M EY1 K IH0 NG');
  assert.equal(pronounce('stopping', dict, {}), 'S T AA1 P IH0 NG');
  assert.equal(pronounce('slowly', dict, {}), 'S L OW1 L IY0');
});

test('builds a compound from two known words, with the first one stronger', () => {
  assert.equal(pronounce('snowpants', dict, {}), 'S N OW1 P AE2 N T S');
});

test('admits when it does not know', () => {
  assert.equal(pronounce('zzyzx', dict, {}), null);
});

test('a word with two main stresses teaches the wrong rhythm, so it has to be settled by hand', () => {
  assert.ok(!oneStress('N IH1 R B AY1'));
  assert.ok(oneStress('N IH2 R B AY1'));
  assert.ok(oneStress('DH AH0'));
});

test('reads the override file', () => {
  assert.deepEqual(parsePronunciation('// note\nlive | L IH1 V | L AY1 V | verbo; "live music" é adjetivo\nrecife | R EH0 S IY1 F IY0\n'), {
    live: { arpa: 'L IH1 V', other: 'L AY1 V', note: 'verbo; "live music" é adjetivo' }, recife: { arpa: 'R EH0 S IY1 F IY0' },
  });
});

test('a card whose class none of the two readings explains stops the build', () => {
  const excuse = ['A', 'B', 'substantivo: desculpa', 'verbo: desculpar'], upset = ['A', 'B', 'substantivo: surpresa', 'verbo e adjetivo: chatear'], data = ['A', 'B', 'as duas são comuns'];
  assert.deepEqual(['noun', 'verb', 'adjective', 'phrase'].map(p => unsettled(excuse, p)), [false, false, true, false]);
  assert.equal(unsettled(upset, 'adjective'), false);
  assert.equal(unsettled(data, 'noun'), false);
  assert.equal(unsettled('B UW1 T', 'noun'), false);
});

test('one line settles a word and its regular forms', () => {
  assert.deepEqual(parsePronunciation('skier, skiers | S K IY1 ER0\ndecide, decided, deciding | D IH0 S AY1 D\nrecord, records | R EH1 K ER0 D | R IH0 K AO1 R D | verbo: gravar | substantivo: disco\n'), {
    skier: { arpa: 'S K IY1 ER0' }, skiers: { arpa: 'S K IY1 ER0 Z' },
    decide: { arpa: 'D IH0 S AY1 D' }, decided: { arpa: 'D IH0 S AY1 D IH0 D' }, deciding: { arpa: 'D IH0 S AY1 D IH0 NG' },
    record: { arpa: 'R EH1 K ER0 D', other: 'R IH0 K AO1 R D', note: 'verbo: gravar', own: 'substantivo: disco' }, records: { arpa: 'R EH1 K ER0 D Z', other: 'R IH0 K AO1 R D Z', note: 'verbo: gravar', own: 'substantivo: disco' },
  });
  assert.throws(() => parsePronunciation('skier, houses | S K IY1 ER0\n'), /houses/);
  // The last line of two used to win in silence, and whoever read the first one was deceived.
  assert.throws(() => parsePronunciation('ok | OW1 K EY1\nwelp | W EH1 L P\nok | OW2 K EY1\n'), /"ok" is given twice/);
  assert.throws(() => parsePronunciation('ski, skis | S K IY1\nskis | S K IY1 Z\n'), /"skis" is given twice/);
});

test('the dictionary writes the same sound in several ways, and the learner reads only one', () => {
  const same = (word, arpa) => assert.equal(tidy(word, arpa), arpa);
  // A weak first syllable carries no stress mark of its own.
  assert.equal(tidy('important', 'IH2 M P AO1 R T AH0 N T'), 'IH0 M P AO1 R T AH0 N T');
  assert.equal(tidy('imagination', 'IH2 M AE2 JH AH0 N EY1 SH AH0 N'), 'IH0 M AE2 JH AH0 N EY1 SH AH0 N');
  assert.equal(tidy('enjoy', 'EH2 N JH OY1'), 'IH0 N JH OY1');
  assert.equal(tidy('extreme', 'EH0 K S T R IY1 M'), 'IH0 K S T R IY1 M');
  same('implementation', 'IH2 M P L AH0 M EH0 N T EY1 SH AH0 N');
  same('entry', 'EH1 N T R IY0');
  // The prefix un- keeps the vowel of "cup", and so does up-.
  assert.equal(tidy('unhappy', 'AH0 N HH AE1 P IY0'), 'AH2 N HH AE1 P IY0');
  assert.equal(tidy('upset', 'AH0 P S EH1 T'), 'AH2 P S EH1 T');
  same('until', 'AH0 N T IH1 L');
  same('unless', 'AH0 N L EH1 S');
  same('upon', 'AH0 P AA1 N');
  // The end of "library" and of "radio" is weak.
  assert.equal(tidy('library', 'L AY1 B R EH2 R IY2'), 'L AY1 B R EH2 R IY0');
  assert.equal(tidy('companies', 'K AH1 M P AH0 N IY2 Z'), 'K AH1 M P AH0 N IY0 Z');
  assert.equal(tidy('borrowed', 'B AA1 R OW2 D'), 'B AA1 R OW0 D');
  assert.equal(tidy('tomato', 'T AH0 M EY1 T OW2'), 'T AH0 M EY1 T OW0');
  same('hypotheses', 'HH AY0 P AA1 TH AH0 S IY2 Z');
  same('increase', 'IH1 N K R IY2 S');
  same('truckload', 'T R AH1 K L OW2 D');
  assert.equal(tidy('fridays', 'F R AY1 D IY0 Z'), 'F R AY1 D EY2 Z');
  assert.equal(tidy('retired', 'R IH0 T AY1 R D'), 'R IH0 T AY1 ER0 D');
  assert.equal(tidy('hourly', 'AW1 R L IY0'), 'AW1 ER0 L IY0');
  same('tiring', 'T AY1 R IH0 NG');
  // The endings that the lesson on sounds teaches: -ed and -es with their own syllable, and the weak -age and -ness.
  assert.equal(tidy('needed', 'N IY1 D AH0 D'), 'N IY1 D IH0 D');
  same('hundred', 'HH AH1 N D R AH0 D');
  assert.equal(tidy('watches', 'W AA1 CH AH0 Z'), 'W AA1 CH IH0 Z');
  same('sofas', 'S OW1 F AH0 Z');
  assert.equal(tidy('message', 'M EH1 S AH0 JH'), 'M EH1 S IH0 JH');
  assert.equal(tidy('managers', 'M AE1 N AH0 JH ER0 Z'), 'M AE1 N IH0 JH ER0 Z');
  same('teenager', 'T IY1 N EY2 JH ER0');
  assert.equal(tidy('longest', 'L AO1 NG G AH0 S T'), 'L AO1 NG G IH0 S T');
  same('forest', 'F AO1 R AH0 S T');
  assert.equal(tidy('tiredness', 'T AY1 ER0 D N IH0 S'), 'T AY1 ER0 D N AH0 S');
  assert.equal(tidy('refuse', 'R AH0 F Y UW1 Z'), 'R IH0 F Y UW1 Z');
  assert.equal(tidy('prescription', 'P R AH0 S K R IH1 P SH AH0 N'), 'P R IH0 S K R IH1 P SH AH0 N');
  assert.equal(tidy('casual', 'K AE1 ZH AH0 W AH0 L'), 'K AE1 ZH UW0 AH0 L');
  same('runaway', 'R AH1 N AH0 W EY2');
  same('iowa', 'AY1 AH0 W AH0');
  assert.equal(tidy('carry', 'K AE1 R IY0'), 'K EH1 R IY0');
  assert.equal(pronounce('unhappy', { unhappy: 'AH0 N HH AE1 P IY0' }, {}), 'AH2 N HH AE1 P IY0');
  assert.equal(pronounce('until', {}, { until: { arpa: 'AH0 N T IH1 L' } }), 'AH0 N T IH1 L');
});

test('a regular form says its word the way the word is said alone', () => {
  const book = { jacket: 'JH AE1 K AH0 T', jackets: 'JH AE1 K IH0 T S', office: 'AO1 F IH0 S', offices: 'AO1 F AH0 S AH0 Z', officer: 'AO1 F AH0 S ER0', officers: 'AO1 F AH0 S ER0 Z', microphone: 'M AY1 K R AH0 F OW2 N', microphones: 'M AY1 K R OW0 F OW2 N Z', big: 'B IH1 G', biggest: 'B IH1 G AH0 S T', house: 'HH AW1 S', houses: 'HH AW1 Z IH0 Z', hat: 'HH AE1 T', hated: 'HH EY1 T AH0 D', long: 'L AO1 NG', longer: 'L AO1 NG G ER0' };
  const says = w => pronounce(w, book, {});
  assert.equal(says('jackets'), 'JH AE1 K AH0 T S');
  assert.equal(says('offices'), 'AO1 F IH0 S IH0 Z');
  assert.equal(says('biggest'), 'B IH1 G IH0 S T');
  assert.deepEqual([says('officer'), says('officers')], ['AO1 F IH0 S ER0', 'AO1 F IH0 S ER0 Z']);
  assert.equal(says('microphones'), 'M AY1 K R AH0 F OW2 N Z');
  // Another sound is another word, or a form with a sound of its own.
  assert.equal(says('houses'), 'HH AW1 Z IH0 Z');
  assert.equal(says('hated'), 'HH EY1 T IH0 D');
  assert.equal(says('longer'), 'L AO1 NG G ER0');
});

test('the course says where a word made of two is joined', () => {
  const joins = parseJoins('// note\nbuffet | B AH0 F EY1\n+ week|end, week|ends\n+ head|ache\n');
  assert.deepEqual(joins, { weekend: 'week', weekends: 'week', headache: 'head' });
  assert.deepEqual(Object.keys(parsePronunciation('buffet | B AH0 F EY1\n+ week|end\n')), ['buffet']);
  const say = { week: 'W IY1 K', head: 'HH EH1 D' };
  assert.equal(joined('weekend', 'W IY1 K EH2 N D', joins, w => say[w]), 'W IY1 K . EH2 N D');
  assert.equal(joined('window', 'W IH1 N D OW0', joins, w => say[w]), 'W IH1 N D OW0');
  assert.throws(() => joined('headache', 'HH AE1 D EY2 K', joins, w => say[w]), /headache/);
});

test('reads the sound library', () => {
  assert.deepEqual(parseSounds('# h | h | H aspirado\nmouth: Sopro leve.\ntrap: Deixar mudo.\nwords: house, help\npairs: hat/at, hold/old\nline: Help her.\n'), {
    h: { id: 'h', ipa: 'h', name: 'H aspirado', mouth: 'Sopro leve.', trap: 'Deixar mudo.', words: ['house', 'help'], pairs: [['hat', 'at'], ['hold', 'old']], line: 'Help her.' },
  });
});

test('a unit that announces a sound has to carry it in its words or in its line', () => {
  const arpa = { usually: 'Y UW1 ZH AH0 W AH0 L IY0', nation: 'N EY1 SH AH0 N', the: 'DH AH0', other: 'AH1 DH ER0', a: 'AH0', lot: 'L AA1 T', of: 'AH1 V', it: 'IH1 T', attack: 'AH0 T AE1 K', water: 'W AO1 T ER0', did: 'D IH1 D', you: 'Y UW1', call: 'K AO1 L', like: 'L AY1 K', up: 'AH1 P', give: 'G IH1 V', best: 'B EH1 S T', street: 'S T R IY1 T' };
  const missing = (use, words, line = '') => unheard({ use, words, line }, w => arpa[w]);
  assert.deepEqual(missing(['tion', 'j-zh'], ['usually']), ['tion']);
  assert.deepEqual(missing(['tion'], ['usually'], 'The nation.'), []);
  assert.deepEqual(missing(['th-voiced', 'th-voiceless'], ['the other']), ['th-voiceless']);
  // An American T is a flap between vowels, inside a word or across two, unless the next vowel is the strong one.
  assert.deepEqual(missing(['flap-t'], ['water']), []);
  assert.deepEqual(missing(['flap-t'], ['a lot of it']), []);
  assert.deepEqual(missing(['flap-t'], ['attack']), ['flap-t']);
  assert.deepEqual(missing(['palatal'], ['did you']), []);
  assert.deepEqual(missing(['palatal'], ['did', 'you']), ['palatal']);
  assert.deepEqual(missing(['dark-l'], ['call']), []);
  assert.deepEqual(missing(['dark-l'], ['like']), ['dark-l']);
  assert.deepEqual(missing(['s-cluster'], ['best']), ['s-cluster']);
  assert.deepEqual(missing(['s-cluster'], ['best'], 'The best street.'), []);
  assert.deepEqual(missing(['phrasal-stress'], ['give it up']), []);
  assert.deepEqual(missing(['phrasal-stress'], ['the other']), ['phrasal-stress']);
  assert.deepEqual(missing(['rising', 'thought-groups'], ['the']), []);
});

test('the two words of a pair have to differ, and in a lesson about stress they differ in the strong syllable', () => {
  const says = { insight: 'IH1 N S AY2 T', incite: 'IH0 N S AY1 T', contract: 'K AA1 N T R AE2 K T', contact: 'K AA1 N T AE2 K T', sea: 'S IY1', see: 'S IY1', off: 'AO1 F', of: 'AH1 V' };
  const of = (ipa, ...pairs) => alike({ ipa, pairs }, w => says[w]);
  assert.deepEqual(of('i', ['sea', 'see']), [['sea', 'see']]);
  assert.deepEqual(of('ɪ i', ['insight', 'incite']), [['insight', 'incite']]);
  assert.deepEqual(of('ˈ', ['insight', 'incite'], ['off', 'of']), []);
  assert.deepEqual(of('ˈ', ['contract', 'contact']), [['contract', 'contact']]);
  assert.deepEqual(alike({ ipa: 'ə' }, w => says[w]), []);
});
