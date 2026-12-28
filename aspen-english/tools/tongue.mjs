// The English inside an explanation in Portuguese, put between asterisks for the page to set it apart.
// Most words belong to one language only. "Do", "a", "no" and a few more are words of both, and what is around them decides.
// content/tongues.txt has the lists. What no rule can see is marked by hand in the text, and a mark written there always wins.

const list = s => new Set(s.trim().split(/\s+/));
const LISTS = { pt: 'pt', en: 'en', encostada: 'beside', cercada: 'inside', listada: 'listed' };

/** @returns {{pt: Set, en: Set, beside: Set, inside: Set, listed: Set, stretches: string[], errors: string[]}} */
export function parseTongues(text) {
  const out = { pt: new Set(), en: new Set(), beside: new Set(), inside: new Set(), listed: new Set(), stretches: [], errors: [] }, seen = new Set();
  text.split('\n').forEach((line, n) => {
    if (!line.trim() || line.startsWith('#')) return;
    const [, name, words] = line.match(/^(\S+?):\s*(.*)$/) ?? [, line.trim(), ''];
    if (name !== 'trecho' && !LISTS[name]) { out.errors.push(`tongues.txt:${n + 1}: unknown list "${name}"`); return; }
    const found = name === 'trecho' ? words.split('|').map(x => x.trim()) : [...list(words)], known = name === 'trecho' ? new Set(out.stretches) : seen;
    for (const w of found) { if (known.has(w)) out.errors.push(`tongues.txt:${n + 1}: "${w}" is already in the list`); known.add(w); }
    if (name === 'trecho') out.stretches.push(...found); else for (const w of found) out[LISTS[name]].add(w);
  });
  return out;
}

/** Words of both languages with a rule of their own, below in RULES. */
const GLUE = list('a as do no me for some use come');
/** Endings written alone, "-ing", are English but for these. After an apostrophe they are the short forms. */
const ENDINGS = list('-ria -mente -ndo -ava -ar -ir -ei -se -me -lhe -nos -la -lo -ado -ido'), SHORT = /^['’](?:s|d|ll|re|ve|m|t|n|em|til|cause)$/i;
const ABBREVIATED = list('eg ie aka');
/** A word written the way it sounds, with the strong part in capitals: AL-ter-nate, A-pron. */
const SOUNDED = /^(?=.*[a-z])(?:.*-)?(?:[A-Z]{2,}(?:-|$)|(?<=^)[A-Z]-[a-z])/;

/** Letters cited two by two. One alone is a letter too, but for "a", "e" and "o", which are words of Portuguese: those are marked by hand. */
const LETTERS = list('ch sh th gh ph ck ng tch dj sc ci dd ll rr ss tt ii ie ee oo ea');
/** Phonetic signs that no alphabet of the two languages has. */
const SIGN = /[ɪɛæʊʌɑɔəɚɝʃʒŋθðɡ]/;
/** Portuguese hours and ordinals: 10h, 16h30, 1ª, 2º. */
const FIGURE = /^\d+(?:h\d*|[ªº].*)$/;
/** What opens a question in English: the mark at its end is English too, unless the Portuguese sentence around it is what asks. */
const QUESTION = /^(?:Who|What|Where|Why|How|Which|Whose|Do|Does|Did|Is|Are|Am|Was|Were|Can|Could|Will|Would|Shall|Should|Have|Has|Had|May|Might|Must)(?:['’](?:s|re|d|ll|ve))?$/;
const PERGUNTA = /^(?:E |Mas |Então )?(?:(?:De|Para|Com|Por|Em) )?(?:[Pp]or qu[eê]|[Qq]ue|[Qq]u[eê]|[Oo] que|[Qq]uem|[Qq]uando|[Qq]uais|[Qq]ual|[Oo]nde|[Cc]omo|[Qq]uant[oa]s?|[Pp]oss[oa]|[Pp]ode|[Pp]odem|[Dd]evo|[Pp]reciso|[Dd]á|[Hh]á|[Tt]em|[Ee]xistem?|[Ss]e|[EeÉé]|[Ss]ão)(?= )/;

const PREPOSITION_BEFORE = list('igual iguais responde responder responda corresponde pertence obedece relação presa presas ligado junto quanto');
const ARTICLE_AFTER = list('o no um dois é com sem pede nem leva aceita do de ou e usa ponha artigo entre depois lugar');
const NO_ARTICLE_TO = list(`
  am is are was were be been being do does did have has had having will would can could may might must shall should ought i you he she it we they me him her us them my your his its our their this that these those
  who what when where which how why whose whom the an and or but if so not no in on at to of for from by with about up down off out over under after before since until during here there now then
  someone somebody something everyone everybody everything anyone anything nothing nobody none stop hope wood get got give go went come came mr mrs ms like said say tell told make made take took both all each every most some any much many more`);
const DO_WITH = list('the not something anything nothing your my as a'), CHORES = list('yoga karate homework laundry dishes exercise exercises business research');
const NO_WITH = list('reason point money use time friends friend such longer explanation way matter one more idea problem doubt music good news help fewer better bigger less later sooner');
const PERSON = list('you they we i'), WANTED = list('buy want like have need get take got');
const FOR_AFTER = list('com sem pede o um esse do no de ou leva usa usar use'), IF = list('se quando qual quem onde como enquanto seja');
const SOME_AFTER = list('pede use usa com sem nem diz leva');
/** A verb or a link right after the word: a Portuguese "do" or "as" would need a noun there. */
const THEN = {
  a: list('e ou é vira some fica tem vem vai faz diz entra pede cai sai'),
  as: list('e ou é faz vira compara levanta pede liga entra traz'),
  no: list('e ou é nega vira vem vai pede para com sem quando'),
  some: list('serve fala tem trabalha afirma soa aqui é ou na anda'),
  use: list('perde fica é já'),
  do: list(`e ou é não são foi vai faz tem some fica entra segura carrega saltou só serve ajuda acrescenta aparece dispensa ocupa nega vale olha seguiu mostra pede vem traz leva passa
    pergunta na no nas nos em com sem para por quando se antes depois aqui`),
};

/** What each shared word is, from its neighbors: `left` and `right` say that an English word is right beside it. */
const RULES = {
  a: ({ left, right, next, since, then, before, after, shut, quoted }) => {
    if (left && right) return true;
    if (right) return !NO_ARTICLE_TO.has(next.k) && !/^['’*-]/.test(next.w) && !PREPOSITION_BEFORE.has(since) && next.kind !== 'beside';
    if (quoted || then === 'para' || /^, para/.test(after) || before.includes('...')) return false;
    if (after.includes('...')) return left && next?.en;
    return (shut || THEN.a.has(then) || (then === 'não' && before === ' ')) && (before !== ' ' || left || ARTICLE_AFTER.has(since));
  },
  as: ({ left, right, next, then, before, shut, quoted }) => !quoted && (left || (right && next.k !== 'tags') || shut || THEN.as.has(then) || /\.\.\. ?$/.test(before)),
  do: ({ w, left, right, prev, next, second, since, then, shut }) => {
    if (left && prev.kind !== 'letter' && (PERSON.has(prev.k) || prev.k === 'rather')) return true;
    if (right && next.w[0] === '-') return false;
    if (right) return left || w === 'Do' || PERSON.has(next.k) || CHORES.has(next.k) || (DO_WITH.has(next.k) && (second || next.k === 'something'));
    return shut || (THEN.do.has(then) && since !== 'depois' && since !== 'antes');
  },
  no: ({ left, right, next, then, shut, before }) => {
    if (NO_WITH.has(then)) return true;
    if (left && right) return next.w[0] !== '-' && !['if', 'simple', 'present', 'past', 'to'].includes(next.k);
    return (shut && !before.includes('...')) || THEN.no.has(then);
  },
  me: ({ left, right, shut, quoted }) => !quoted && (left || right || shut),
  come: () => true,
  use: ({ left, since, then }) => left || since === 'de' || THEN.use.has(then) || (then === 'to' && (since === 'escreve' || since === 'existe')),
  some: ({ w, left, right, prev, next, second, since, then, before, after, shut }) => {
    if (right || (left && WANTED.has(prev.k)) || (after === ', ' && next?.en) || (before === ', ' && prev?.en && shut) || ((then === 'e' || then === 'ou') && second)) return true;
    if (before === ' ') return SOME_AFTER.has(since) || then === 'anda' || after[0] === '-';
    return (w === 'some' && /^$|; $|: $/.test(before)) || /^[:.-]/.test(after) || (!/, $/.test(before) && THEN.some.has(then));
  },
  for: ({ left, right, since, words, i }) => {
    if (left || right || FOR_AFTER.has(since)) return true;
    for (let j = i - 1; j >= 0 && i - j < 6 && words[j + 1].gap === ' ' && !words[j].en; j--) if (IF.has(words[j].k)) return false;
    return true;
  },
  beside: ({ left, right, listed }) => left || right || listed,
  inside: ({ left, right, listed }) => (left && right) || listed,
  listed: ({ left, right, listed, prev, next, before, after, shut }) => (left && right) || listed || (before === ', ' && prev?.en && shut) || (after === ', ' && next?.en && before !== ' '),
  number: ({ left, right }) => left || right,
  letter: ({ quoted }) => !quoted,
};

const TOKEN = /\*[^*]+\*|(?<![\p{L}\d])\/[^\s/*]{1,12}\/(?![\p{L}\d])|\b(?:[ap]\.m|[Ii]\.e|[Ee]\.g|Mrs?|Ms)\.(?![\p{L}\d])|(?<![\p{L}\d])[-'’]?[\p{L}\d]+(?:['’.:-][\p{L}\d]+)*(?:['’](?!\p{L})|-(?![\p{L}\d-]))?/gu;
const key = w => w.toLowerCase().replace(/’/g, "'").replace(/[^\p{L}\d'-]/gu, '').replace(/^['-]+|['-]+$/g, '');
const TOGETHER = /^(?: |, |; | ?\/ ?| ?\.\.\. ?|‿)$/;

/**
 * A word is English when the course says it in English, or when only the English dictionary has it and no translation of the course uses it.
 * One that the course says in the two languages would pass for English in every explanation, so it is kept in `undecided` until content/tongues.txt has it.
 * @param {{course: (word: string) => boolean, english: (word: string) => boolean, portuguese: Set<string>}} words
 */
export function dictionaryOf({ course, english, portuguese }) {
  const undecided = new Set();
  const isEnglish = w => {
    if (!course(w)) return english(w) && !portuguese.has(w);
    if (portuguese.has(w) && w.length > 1) undecided.add(w);
    return true;
  };
  return { isEnglish, undecided };
}

/** @param {{isEnglish: (word: string) => boolean}} dictionary whether a word, in lower case, is English; the rest comes from parseTongues */
export function marker({ isEnglish, pt, en, beside, inside, listed, stretches = [] }) {
  // One word alone is a stretch only when it is the whole text. Anywhere else it would be a word of the lists.
  const whole = new Set(stretches), longer = new Set(stretches.filter(s => /[^\p{L}]/u.test(s))), escaped = s => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
  const token = longer.size ? new RegExp(`(?<![\\p{L}\\d*])(?:${[...longer].map(escaped).join('|')})(?![\\p{L}\\d])|${TOKEN.source}`, 'gu') : TOKEN;
  const kindOf = w => {
    const k = key(w);
    if (longer.has(w)) return 'pt';
    if (w[0] === '*' || w[0] === '/' || w.at(-1) === '-' || w.at(-1) === '.') return 'en';
    if (/^\d/.test(w)) return /\p{L}/u.test(w) && !FIGURE.test(w) ? 'en' : 'number';
    if (w[0] === '-') return ENDINGS.has(w.toLowerCase()) ? 'pt' : 'en';
    if (/^['’]/.test(w)) return SHORT.test(w) || isEnglish(k) ? 'en' : 'pt';
    if (w === 'I' || /s['’]$/.test(w) || (ABBREVIATED.has(k) && w.includes('.'))) return 'en';
    if (GLUE.has(k)) return k;
    if (SIGN.test(w) || LETTERS.has(k) || (/^[a-z]$/.test(k) && !pt.has(k))) return 'letter';
    if (w === 'Tom' || beside.has(k)) return 'beside';
    if (pt.has(k)) return 'pt';
    if (en.has(k) || (w.includes('-') && SOUNDED.test(w))) return 'en';
    if (inside.has(k)) return 'inside';
    if (listed.has(k)) return 'listed';
    if (k.includes("'")) return 'en';
    if (k.includes('-')) return isEnglish(k) || k.split('-').every(p => !pt.has(p) && (GLUE.has(p) || beside.has(p) || en.has(p) || isEnglish(p))) ? 'en' : 'pt';
    return isEnglish(k) ? 'en' : 'pt';
  };

  const isIn = (words, i) => {
    const x = words[i], prev = words[i - 1], next = words[i + 1], before = x.gap, after = next ? next.gap : x.tail;
    const near = y => y?.en && y.kind !== 'letter';
    if (GLUE.has(x.kind) && x.kind !== 'do' && before === ' ' && prev?.k === 'o') return true; // no Portuguese article stands before another word of these
    return Boolean(RULES[x.kind]({
      ...x, words, i, prev, next, before, after,
      left: before === ' ' && near(prev), right: after === ' ' && near(next), listed: before === ', ' && prev?.en && after === ', ' && next?.en,
      second: words[i + 2]?.gap === ' ' && words[i + 2].en, since: before === ' ' ? prev?.k : null, then: after === ' ' ? next?.k : null,
      shut: !next || /^(?:\s*[.,;:?!)+=/]|["-])/.test(after), quoted: /"$/.test(before) && /^"/.test(after),
    }));
  };

  /** A sentence that begins in English and has nothing that is only Portuguese is English to its end: "This coffee tastes like a tire." */
  const wholeSentences = words => {
    for (let i = 0; i < words.length; i++) {
      if (words[i].kind !== 'en' || !(i === 0 || /[.?!:;]\s+$/.test(words[i].gap))) continue;
      let j = i, english = 1;
      while (words[j + 1] && /^,? $/.test(words[j + 1].gap) && words[j + 1].kind !== 'pt' && words[j + 1].kind !== 'inside') { j++; english += words[j].kind === 'en'; }
      if (english >= 3 && /^\s*[.?!:;]|^$/.test(words[j + 1]?.gap ?? words[j].tail)) for (let n = i; n <= j; n++) words[n].en = words[n].sure = true;
    }
  };

  return text => {
    if (!text || whole.has(text)) return text;
    const words = [];
    let at = 0;
    for (const m of text.matchAll(token)) { const w = m[0]; words.push({ w, k: key(w), kind: kindOf(w), gap: text.slice(at, m.index), at: m.index, end: m.index + w.length, tail: '' }); at = m.index + w.length; }
    if (!words.length) return text;
    words.at(-1).tail = text.slice(at);
    for (const x of words) x.en = x.kind === 'en';
    wholeSentences(words);
    // From the end to the beginning, because most rules look at what comes next. Then again, for the words whose neighbors changed.
    for (let turn = 0, moved = true; moved && turn < 4; turn++) {
      moved = false;
      for (let i = words.length - 1; i >= 0; i--) if (RULES[words[i].kind] && !words[i].sure) { const en = isIn(words, i); moved ||= en !== words[i].en; words[i].en = en; }
    }
    let out = '';
    at = 0;
    for (let i = 0; i < words.length; i++) {
      if (!words[i].en) continue;
      const from = words[i].at, first = i;
      while (words[i + 1]?.en && TOGETHER.test(words[i + 1].gap)) i++;
      let end = words[i].end;
      const rest = text.slice(end), begins = from === 0 || /(?:[.?!:;]\s+|["(])$/.test(text.slice(0, from));
      if (begins && from === 0 && /^[.?!]+$/.test(rest)) end = text.length;
      else if (/^[?!]/.test(rest) && (begins || (i > first && /^[?!](?:,| \p{Ll})/u.test(rest)) || (i - first > 1 && QUESTION.test(words[first].w) && !PERGUNTA.test(text.slice(0, from).split(/[.?!:;] +/).at(-1))))) end++;
      out += `${text.slice(at, from)}*${text.slice(from, end).replace(/\*/g, '')}*`;
      at = end;
    }
    return out + text.slice(at);
  };
}

/** What the pages explain in Portuguese, marked. What is said, typed, compared or translated stays as it is. */
export function setApart(mark) {
  const some = (list, f) => list && list.map(f);
  const only = (x, keys) => ({ ...x, ...Object.fromEntries(keys.filter(k => x[k]).map(k => [k, mark(x[k])])) });
  const questions = qs => some(qs, q => only(q, ['instr', 'hint', 'why']));
  const drawn = d => only(d, ['cap']);
  const reasons = w => w && { ...w, core: w.core.map(mark), uses: w.uses.map(u => only(u, ['when', 'why'])), asks: w.asks.map(a => only(a, ['q', 'a'])), ...(w.draw && { draw: some(w.draw, drawn) }), tip: mark(w.tip) };
  const whys = (list, ...keys) => some(list, x => only(x, ['why', ...keys]));
  return {
    unit: u => ({
      ...only(u, ['pt']), why: reasons(u.why), teach: u.teach.map(t => ({ ...only(t, ['pt']), qs: questions(t.qs) })), watch: whys(u.watch),
      words: u.words.map(w => only(w, ['more'])), covers: some(u.covers, c => only(c, ['pt'])),
      ...Object.fromEntries(['talk', 'read', 'test'].filter(k => u[k]).map(k => [k, { ...u[k], qs: questions(u[k].qs) }])),
    }),
    /** The door or the page of a helper. */
    helper: x => ({
      ...only(x, ['title', 'about', 'job', 'pt', 'usuk']), why: reasons(x.why), ...(x.pairs && { pairs: whys(x.pairs) }), ...(x.watch && { watch: whys(x.watch) }),
      ...(x.weak && { weak: x.weak.map(w => only(w, ['when'])) }), ...(x.quiz && { quiz: questions(x.quiz) }),
    }),
    tense: t => ({ ...only(t, ['pt', 'when', 'why']), draw: drawn(t.draw) }),
    family: g => ({ ...only(g, ['name', 'why']), verbs: g.verbs.map(v => only(v, ['pt'])) }),
    place: p => only(p, ['pt']),
    list: l => ({ ...only(l, ['name', 'lead', 'also']), groups: l.groups.map(g => ({ ...only(g, ['name', 'why']), items: some(g.items, x => only(x, ['pt'])) })) }),
    sound: s => only(s, ['name', 'mouth', 'trap', 'also']),
    topic: t => only(t, ['pt', 'about', 'also']),
    segment: x => only(x, ['pt']),
  };
}
