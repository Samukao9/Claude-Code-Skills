// Pronunciations for the build: course overrides, then CMUdict, then regular endings and compounds.
import { toEntry, CLASS } from '../app/js/core/phonetics.js';

const VOICELESS = new Set(['P', 'T', 'K', 'F', 'TH']);
const HISSING = new Set(['S', 'Z', 'SH', 'ZH', 'CH', 'JH']);
const last = a => a.split(' ').at(-1);
const plural = a => `${a} ${HISSING.has(last(a)) ? 'IH0 Z' : VOICELESS.has(last(a)) ? 'S' : 'Z'}`;
const past = a => `${a} ${/^[TD]$/.test(last(a)) ? 'IH0 D' : VOICELESS.has(last(a)) || ['S', 'SH', 'CH'].includes(last(a)) ? 'T' : 'D'}`;

/** Possible base spellings of a word with a regular ending removed. */
const bases = stem => [stem, `${stem}e`, stem.replace(/i$/, 'y'), stem.replace(/(.)\1$/, '$1')];
const ENDINGS = [
  [/'s$/, plural], [/s'$/, plural], [/es$/, plural], [/s$/, plural], [/ed$/, past], [/ing$/, a => `${a} IH0 NG`], [/ly$/, a => `${a.replace(/ L$/, '')} L IY0`],
  [/er$/, a => `${a} ER0`], [/est$/, a => `${a} IH0 S T`], [/ness$/, a => `${a} N AH0 S`], [/less$/, a => `${a} L AH0 S`], [/ful$/, a => `${a} F AH0 L`],
];
const PREFIXES = [[/^un/, 'AH2 N'], [/^re/, 'R IY2'], [/^non/, 'N AA2 N'], [/^over/, 'OW2 V ER0'], [/^mis/, 'M IH2 S'], [/^pre/, 'P R IY2']];

const WEAK_START = '(?= (?:[A-Z]+ )*[A-Z]{2}[12])', VOWEL_NEXT = '(?= [A-Z]{2}\\d)';
/** Habits of the dictionary that would teach a wrong rhythm or two symbols for one sound: [reading, written instead, only for words like this]. */
const HABITS = [
  [`^IH2${WEAK_START}`, 'IH0'], [`^EH[02](?= (?:N|M|K S)${WEAK_START.slice(3)}`, 'IH0', /^(?:en|ex|em[bp])/],
  ['^AH0(?= N )', 'AH2', /^un(?!til$|less$)/], ['^AH0(?= P )', 'AH2', /^up(?!on$)/],
  ['IY2(?=(?: [ZD])?$)', 'IY0', /(?:y|y'|ie|ied|ies)(?:'?s'?)?$/], ['OW2(?=(?: [ZD])?$)', 'OW0', /(?:o|ow|owed)(?:e?'?s)?$/],
  ['D IY0(?=(?: Z)?$)', 'D EY2', /day(?:'?s)?$/], ['(A[YW]\\d) R(?! [A-Z]{2}\\d)', '$1 ER0'],
  ['AH0 W(?= (?:AH0|EH2) )', 'UW0', /u[aei]/], [`AE([12]) R${VOWEL_NEXT}`, 'EH$1 R'],
  ['(?<=[TD] )AH0 D$', 'IH0 D', /ed$/], ['(?<=(?:[SZ]|SH|ZH|CH|JH) )AH0 Z$', 'IH0 Z', /s'?$/], ['N IH0 S$', 'N AH0 S', /ness$/], ['AH0 S T$', 'IH0 S T', /(?:ng|[bpgdt]l)est$/],
  ['AH0 JH', 'IH0 JH', /[aei]d?g(?:e|er|es|ed|ing)(?:'?s'?)?$/], ['^(P R|R|D|B) AH0 (?![LR] )', '$1 IH0 ', /^(?:pre|re|de|be)/],
].map(([from, to, words]) => [new RegExp(from), to, words]);

/** One way of writing for each sound of a reading that comes from the dictionary. What the course settles by hand stays as it is. */
export const tidy = (word, arpa) => HABITS.reduce((a, [from, to, words]) => (!words || words.test(word) ? a.replace(from, to) : a), arpa);

/** Two readings of the same sounds, written with different signs where the voice is weak. */
const sameSounds = (a, b) => { const [x, y] = [a, b].map(s => s.replace(/2/g, '0').replace(/(?:AH|IH|EH|UH|UW|OW)0/g, '@')); return x === y; };

/** What a regular form would be, from each word that it can come from. */
const grown = (word, known) => ENDINGS.flatMap(([ending, build]) => {
  const stem = ending.test(word) ? word.replace(ending, '') : '';
  return stem.length > 1 ? bases(stem).map(known).filter(Boolean).map(build) : [];
});

/** The course first, then the dictionary. A regular form follows its word: "jackets" and "jacket" do not change their vowels. */
export function pronounce(word, dict, overrides) {
  const known = w => {
    const alone = overrides[w]?.arpa ?? (dict[w] && tidy(w, dict[w]));
    return !alone || overrides[w] ? alone : grown(w, known).find(f => sameSounds(f, alone)) ?? alone;
  };
  if (known(word)) return known(word);
  const [form] = grown(word, known);
  if (form) return form;
  for (const [prefix, sound] of PREFIXES) if (prefix.test(word) && known(word.replace(prefix, ''))) return `${sound} ${known(word.replace(prefix, ''))}`;
  for (let i = 3; i <= word.length - 3; i++) {
    const a = known(word.slice(0, i)), b = known(word.slice(i));
    if (a && b) return `${a} ${b.replace(/1/g, '2')}`;
  }
  return null;
}

/** CMUdict often gives a compound two main stresses. A learner needs to know which one is the strong one. */
export const oneStress = arpa => (arpa.match(/1/g) ?? []).length <= 1;

const lines = text => text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('//'));

/** "+ week|end, head|ache": words made of two, by the first of them. */
export const parseJoins = text => Object.fromEntries(lines(text).filter(l => l.startsWith('+ ')).flatMap(l => l.slice(2).split(',').map(w => { const [a, b] = w.trim().split('|'); return [a + b, a]; })));

/** The reading of a word made of two, with a point where the second one begins. @param {(word: string) => string} say */
export function joined(word, arpa, joins, say) {
  if (!joins[word]) return arpa;
  const plain = a => a.replace(/\d/g, ''), first = say(joins[word]), all = arpa.split(' '), n = first.split(' ').length;
  if (plain(all.slice(0, n).join(' ')) !== plain(first)) throw new Error(`pronunciation.txt: "${word}" does not begin like "${joins[word]}"`);
  return [...all.slice(0, n), '.', ...all.slice(n)].join(' ');
}

/** Two readings that the class of the word tells apart, and none of them said to be the one of this class. */
export const unsettled = (raw, pos) => Array.isArray(raw) && !!CLASS[pos] && Object.values(CLASS).some(c => raw.slice(2).join(' ').includes(c)) && !raw.slice(2).join(' ').includes(CLASS[pos]);

/** "record, records | first reading | other reading | when the other | when the first": the forms after the first word take their endings from it. */
export function parsePronunciation(text) {
  const given = lines(text).filter(l => !l.startsWith('+ ')).flatMap(l => {
    const [words, arpa, other, note, own] = l.split('|').map(s => s.trim());
    const [word, ...forms] = words.split(',').map(s => s.trim());
    const of = (form, reading) => {
      const said = pronounce(form, {}, { [word]: { arpa: reading } });
      if (!said) throw new Error(`pronunciation.txt: "${form}" is not a regular form of "${word}"`);
      return said;
    };
    const entry = (a, o) => ({ arpa: a, ...(o && { other: o }), ...(note && { note }), ...(own && { own }) });
    return [[word, entry(arpa, other)], ...forms.map(f => [f, entry(of(f, arpa), other && of(f, other))])];
  });
  const seen = new Set();
  for (const [word] of given) if (seen.has(word)) throw new Error(`pronunciation.txt: "${word}" is given twice`); else seen.add(word);
  return Object.fromEntries(given);
}

export function parseSounds(text) {
  const out = {};
  let s;
  for (const l of lines(text)) {
    if (l.startsWith('# ')) {
      const [id, ipa, name] = l.slice(2).split(' | ').map(x => x.trim());
      s = out[id] = { id, ipa, name };
      continue;
    }
    const [, key, value] = /^(\w+): (.+)$/.exec(l) ?? [];
    if (!key) throw new Error(`sounds.txt: unreadable line "${l}"`);
    s[key] = key === 'words' ? value.split(',').map(x => x.trim()) : key === 'pairs' ? value.split(',').map(p => p.trim().split('/')) : value;
  }
  return out;
}

/** Pairs that teach nothing: they sound the same or, in a lesson about stress, they are strong in the same place. */
export function alike({ ipa, pairs = [] }, arpaOf) {
  const said = w => w.split(' ').map(x => toEntry(arpaOf(x.toLowerCase())));
  const plain = es => es.map(e => e.ipa.replace(/[ˈˌ]/g, '')).join(' ');
  return pairs.filter(p => {
    const [a, b] = p.map(said), long = [a, b].every(es => es.length === 1 && es[0].syl > 1);
    return ipa === 'ˈ' && long ? a[0].strong === b[0].strong : plain(a) === plain(b);
  });
}

const V = '(?:AA|AE|AH|AO|AW|AY|EH|ER|EY|IH|IY|OW|OY|UH|UW)[012]', END = '(?= #| [B-DF-HJ-NP-TV-Z]|$)';
/** What the ear must find for a topic of sounds.txt to make sense. "#" separates words. Rhythm and intonation work with any sentence. */
const HEARD = {
  'th-voiced': 'DH', 'th-voiceless': 'TH', 'r-initial': `R ${V}`, 'r-final': `(?:ER[012]|${V} R)${END}`, h: 'HH', schwa: 'AH0', w: 'W', y: 'Y', er: 'ER[12]',
  'flap-t': `${V} (?:R )?[TD] (?:# ${V}|\\w\\w0)`, 'dark-l': `${V} L${END}`, 's-cluster': '# S [PTKMNLWF]', 't-d-i': '[TD] I[HY][012]', palatal: '[TD] # Y', 'glottal-t': 'T (?:AH0 N|#)', 'teen-ty': 'T IY[012] (?:N )?#',
  'ship-sheep': 'I[HY][12]', 'bed-bad': '(?:EH|AE)[12]', 'full-fool': 'U[HW][12]', 'cut-cot': '(?:AH|AA)[12]', 'law-low': '(?:AO|OW)[12]', 'sh-ch': '[SC]H', 'j-zh': '(?:JH|ZH)', tion: '(?:SH|ZH|CH) AH0 N',
  'final-nasals': '(?:M|N|NG) #', 's-endings': '[SZ] #', 'ed-endings': '[TD] #', 'final-consonants': '[B-DF-HJ-NP-TV-Z]H?G? #', 'can-cant': 'K AE1 N',
};
/** The same, for what the spelling shows better. */
const SEEN = { 'phrasal-stress': /\w (?:(?:it|me|him|her|us|them) )?(?:up|on|off|out|down|away|back|in|over|around|along|through)\b/i, contractions: /\w'(?:m|re|s|ve|ll|d|t)\b/i };

/** Topics that a unit announces and that neither its words nor its line carry. */
export function unheard({ use = [], words = [], line = '' }, arpaOf) {
  const texts = [...words, line];
  const phones = texts.map(t => `# ${(t.toLowerCase().match(/[a-z']+/g) ?? []).map(w => arpaOf(w) ?? '').join(' # ')} #`);
  return use.filter(k => (HEARD[k] && !phones.some(p => new RegExp(`(?<![A-Z])${HEARD[k]}(?![A-Z])`).test(p))) || (SEEN[k] && !texts.some(t => SEEN[k].test(t))));
}
