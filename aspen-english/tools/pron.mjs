// Pronunciations for the build: course overrides, then CMUdict, then regular endings and compounds.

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

export function pronounce(word, dict, overrides) {
  const known = w => overrides[w]?.arpa ?? dict[w];
  if (known(word)) return known(word);
  for (const [ending, build] of ENDINGS) {
    if (!ending.test(word)) continue;
    const stem = word.replace(ending, '');
    const base = stem.length > 1 && bases(stem).map(known).find(Boolean);
    if (base) return build(base);
  }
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

export function parsePronunciation(text) {
  return Object.fromEntries(lines(text).map(l => {
    const [word, arpa, other, note] = l.split('|').map(s => s.trim());
    return [word, { arpa, ...(other && { other }), ...(note && { note }) }];
  }));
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
