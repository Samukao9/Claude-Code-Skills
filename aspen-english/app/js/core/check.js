// Compares a typed answer with the accepted answers. Pure functions, no DOM.

const PARTICIPLES = new Set(('been gone done had got gotten made seen taken given come become begun broken brought built bought caught chosen cut driven eaten ' +
  'fallen felt found flown forgotten heard held hidden hit hurt kept known left lent let lost meant met paid put read ridden rung risen run said sold sent ' +
  'shown shut sung sat slept spoken spent stolen stood swum taught told thought thrown understood woken worn won written grown drawn drunk led set').split(' '));
const NOT_PARTICIPLE = new Set(('tired red bed excited interested bored scared worried married surprised annoyed disappointed embarrassed confused ' +
  'need feed speed breed bleed heed weed seed succeed proceed exceed').split(' '));
/** One form for the base and the participle: "I'd put" is "I would put" or "I had put". */
const ONE_FORM = new Set('put let cut hit hurt shut set read run come become overcome cost bet quit split beat spread bid burst cast upset'.split(' '));
const ADVERBS = new Set('not never always already just ever also probably really still only often usually recently finally'.split(' '));

const IRREGULAR_NEGATIVES = { "can't": 'can not', cannot: 'can not', "won't": 'will not', "shan't": 'shall not' };
/** British word, American word. The endings -our, -ise and -ll- come in many words, so these go by family and with their other forms. */
const BRITISH = Object.fromEntries([
  ...'color favor flavor harbor honor humor labor neighbor rumor'.split(' ').flatMap(w => ['', 's', 'ed', 'ing', 'hood', 'hoods', 'ful'].map(end => [w.replace(/or$/, 'our') + end, w + end])),
  ...'apologize criticize emphasize memorize organize prioritize realize recognize specialize summarize'.split(' ').flatMap(w => ['e', 'es', 'ed', 'ing', 'er', 'ers', 'ation', 'ations'].map(end => [w.replace(/ze$/, 's') + end, w.replace(/e$/, '') + end])),
  ...'cancel label level model signal travel'.split(' ').flatMap(w => ['ed', 'ing', 'er', 'ers'].map(end => [`${w}l${end}`, w + end])),
  ...('behaviour>behavior favourite>favorite favourites>favorites centre>center centres>centers theatre>theater theatres>theaters metre>meter metres>meters litre>liter litres>liters ' +
    'grey>gray practise>practice practised>practiced practising>practicing licence>license offence>offense defence>defense programme>program programmes>programs cheque>check cheques>checks ' +
    'tyre>tire tyres>tires mum>mom kerb>curb cosy>cozy storey>story storeys>stories plough>plow snowplough>snowplow snowploughs>snowplows mould>mold moustache>mustache yoghurt>yogurt ' +
    'pyjamas>pajamas jewellery>jewelry jeweller>jeweler marvellous>marvelous woollen>woolen skilful>skillful analyse>analyze analysed>analyzed maths>math ' +
    'learnt>learned burnt>burned dreamt>dreamed spelt>spelled spoilt>spoiled leapt>leaped leant>leaned smelt>smelled ' +
    'towards>toward afterwards>afterward backwards>backward forwards>forward upwards>upward downwards>downward whilst>while amongst>among till>until okay>ok').split(' ').map(p => p.split('>')),
]);
const MONTHS = 'january february march april may june july august september october november december'.split(' ');
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const ORDINALS = 'zeroth first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth'.split(' ');
const NUMBERS = new Map([...ONES.map((w, i) => [w, i]), ...TENS.map((w, i) => [w, i * 10]).slice(2)]);
const SCALES = { hundred: 100, thousand: 1000, million: 1e6, billion: 1e9 };

const straight = s => s.replace(/[\u2018\u2019\u02BC`\u00B4]/g, "'").replace(/[\u201C\u201D]/g, '"');

/** Words as the learner typed them, without surrounding punctuation. */
export function tokens(s) {
  return straight(String(s ?? ''))
    .replace(/\$\s?(\d[\d,.]*\d|\d)(\s(?:thousand|million|billion|trillion)\b)?/gi, '$1$2 dollars').replace(/(\d)\s?%/g, '$1 percent').replace(/(\d),(\d{3})/g, '$1$2')
    .split(/[\s\u2014\u2013/-]+/)
    .map(w => w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '').replace(/^'+(?!\p{L})|(?<!s)'+$/giu, ''))
    .filter(w => /[\p{L}\p{N}]/u.test(w));
}

const isParticiple = w => w && !NOT_PARTICIPLE.has(w) && (PARTICIPLES.has(w) || /[^aeiou]ed$|[aeiou]yed$|[ei]ed$/.test(w));

function nextMeaningful(list, i) {
  let j = i + 1;
  while (j < list.length && ADVERBS.has(list[j])) j++;
  return list[j];
}

/** The number that starts at `i`, in words or digits, and where it ends: "two hundred and eleven" -> [211, i + 4]. */
function numberAt(list, i) {
  if (/^\d+$/.test(list[i]) && !SCALES[list[i + 1]]) return [list[i], i + 1];
  let sum = 0, part = null, j = i;
  for (; j < list.length; j++) {
    const w = list[j], n = /^\d+$/.test(w) ? (part === null ? +w : undefined) : NUMBERS.get(w);
    if (n !== undefined) {
      const fits = part === null || (part >= 100 && part % 100 === 0) || (part % 100 >= 20 && part % 10 === 0 && n > 0 && n < 10);
      if (!fits) break;
      part = (part ?? 0) + n;
    } else if (SCALES[w] && part !== null) {
      if (w === 'hundred') part *= 100; else { sum += part * SCALES[w]; part = null; }
    } else if (w === 'a' && part === null && !sum && SCALES[list[j + 1]]) part = 1;
    else if (!(w === 'and' && (part === null ? sum > 0 : part >= 100 && part % 100 === 0) && NUMBERS.has(list[j + 1]))) break;
  }
  return part === null && !sum ? null : [String(sum + (part ?? 0)), j];
}

/** One spelling for what can be written in more than one: numbers, years, times, dates, British words. */
function canonical(words) {
  const out = [];
  let digits = false;
  for (let i = 0; i < words.length;) {
    const w = words[i], found = numberAt(words, i);
    if (found) {
      // "nineteen ninety-five" and "seven ten" are said in pieces and written together.
      if (digits) out.push(out.pop() + found[0]); else out.push(found[0]);
      digits = true;
      i = found[1];
      continue;
    }
    if (digits && /^oh?$/.test(w) && NUMBERS.has(words[i + 1])) { out.push(`${out.pop()}0`); i++; continue; }
    if (digits && w === "o'clock") { i++; continue; }
    let next = BRITISH[w] ?? w;
    const nth = ORDINALS.indexOf(w), written = /^(\d+)(?:st|nd|rd|th)$/.exec(w)?.[1];
    if (nth > 0 || written) {
      const tens = digits && nth < 10 && +out.at(-1) % 10 === 0 ? +out.pop() : 0;
      next = MONTHS.includes(out.at(-1)) ? String(tens + (written ? +written : nth)) : `${tens + (written ? +written : nth)}th`;
    }
    out.push(next);
    digits = false;
    i++;
  }
  return out.map(w => (w === '1' ? 'one' : w));
}

/** Times, abbreviations and decimals as they are said, and one form for "someone" and "somebody". */
const spelled = s => straight(String(s ?? ''))
  .replace(/\bno[ -]one\b/gi, 'nobody').replace(/\b(some|any|every)one\b/gi, '$1body')
  .replace(/\b(\p{L})((?:\.\p{L})+)\b\.?/gu, (_, a, rest) => a + rest.replaceAll('.', ''))
  .replace(/\b(\d{1,2}):00\b/g, '$1').replace(/\b(\d{1,2}):(\d\d)\b/g, '$1 $2')
  .replace(/(\d)([ap]m)\b/gi, '$1 $2').replace(/(\d)\.(\d)/g, '$1 point $2');
const lowered = s => canonical(tokens(spelled(s)).map(w => w.toLowerCase()));

/** "What's he done?": after a question word, the participle comes behind the subject. */
const QUESTION = new Set('what where who how why when'.split(' '));
const behindSubject = (list, i) => nextMeaningful(list, /^(the|an?|my|your|his|her|our|their)$/.test(list[i + 1]) ? i + 2 : i + 1);

/** Every full form a sentence can stand for: "he's gone" -> "he is gone", "he has gone". A piece of a sentence may start with
 *  its contraction ("'ll go") and be read together with the words `after` it. */
function readings(s, after = '') {
  const merged = lowered(s), ahead = merged.concat(lowered(after).slice(0, 4));
  let out = [[]];
  const add = options => { out = out.flatMap(r => options.map(o => r.concat(o.split(' ')))).slice(0, 64); };
  merged.forEach((w, i) => {
    const m = /^(.*)'(s|d|m|re|ve|ll)$/.exec(w);
    const next = nextMeaningful(ahead, i), full = verb => `${m[1]} ${verb}`.trim();
    if (IRREGULAR_NEGATIVES[w]) add([IRREGULAR_NEGATIVES[w]]);
    else if (/n't$/.test(w)) add([`${w.slice(0, -3)} not`]);
    else if (w === "let's") add(['let us']);
    else if (!m || i === ahead.length - 1) add([w]);
    else if (m[2] === 'm') add([full('am')]);
    else if (m[2] === 're') add([full('are')]);
    else if (m[2] === 've') add([full('have')]);
    else if (m[2] === 'll') add([full('will')]);
    else if (m[2] === 'd') add(ONE_FORM.has(next) ? [full('had'), full('would')] : [full(next === 'better' || isParticiple(next) ? 'had' : 'would')]);
    else add(isParticiple(next) || (QUESTION.has(m[1]) && isParticiple(behindSubject(ahead, i))) ? [full('is'), full('has'), w] : [full('is'), w]);
  });
  return out.map(r => r.join(' '));
}

const plain = s => lowered(s).join(' ');

const PART = '(?:morning|afternoon|evening|night)', DAY = '(?:mon|tues|wednes|thurs|fri|satur|sun)day', SEASON = '(?:summer|winter|spring|fall)';
const COUNT = `(?:an?(?: few| couple of| long)?|several|many|\\d+|${[...ONES, ...TENS.slice(2)].join('|')})(?:[ -](?:hundred|thousand|${ONES.slice(1, 10).join('|')}))?`;
const TIME = `(?:${[
  `(?:yesterday|tomorrow)(?: ${PART})?`, 'today', 'tonight', 'right now', 'these days', 'at (?:night|noon|midnight)', `all (?:day|week|${PART})`,
  `(?:last|next|this|every|each) (?:${DAY}|${PART}|${SEASON}|day|week|weekend|month|year|semester)(?: ${PART})?`, `on ${DAY}s?(?: ${PART}s?)?`,
  `${COUNT} (?:second|minute|hour|day|night|week|month|year|time)s? ago`, `in (?:${MONTHS.join('|')}|\\d{4}|the (?:${PART}|${SEASON}))`,
].join('|')})`;
const LINK = '(?:as soon as|as long as|even though|even if|every time|by the time|in case|in spite of|despite|whenever|when|while|unless|if|because|' +
  'although|though|since|before|after|until|once|without)';
const FIRST_LAST = [`(?:${LINK}|as|during|besides|the first time) [^,]+(?=, )`, `${TIME}(?=,? )`].map(x => new RegExp(`^(${x}),? ([^,]+)$`, 'i'));
const LAST_FIRST = [`${LINK} [^,]+`, TIME].map(x => new RegExp(`^([^,]+?)(?<!\\b(?:as|and|or|but|than|that|of|to|from|for|by|since|until|before|after|only)),? (${x})$`, 'i'));
/** First words that lose the capital when the sentence no longer starts with them. Names, "I" and nationalities keep it. */
const OPENERS = new Set(('we you he she it they the a an my your his her our their this that these those there no some any every each all both most many much few ' +
  'somebody someone anybody anyone nobody everybody everyone people children kids women men two three what where who why how which let do does did is are was were ' +
  'has have had can could would should will must might may not maybe perhaps please call take bring leave help give put get go come wait stop keep turn look tell ' +
  'ask write read send buy try make let').split(' '));
const upper = s => s[0].toUpperCase() + s.slice(1), down = s => s[0].toLowerCase() + s.slice(1);
const lower = s => (OPENERS.has(/^[a-z]+/i.exec(s)?.[0].toLowerCase()) ? down(s) : s);

/** The same sentence in the other order English allows: the time expression, or the clause with when, if, because..., comes first or last. */
function wordings(s) {
  const [, body, end] = /^([^.!?"]+)([.!?]+)$/.exec(s.trim()) ?? [];
  if (!body) return [s];
  const last = FIRST_LAST.map(x => x.exec(body)).filter(Boolean).map(([, piece, rest]) => `${upper(rest)} ${down(piece)}${end}`);
  const first = LAST_FIRST.map(x => x.exec(body)).filter(Boolean).map(([, rest, piece]) => `${upper(piece)}${new RegExp(`^${TIME}$`, 'i').test(piece) ? '' : ','} ${lower(rest)}${end}`);
  return [s, ...last, ...first];
}

const PLEASE = /^please,? |,? please(?=[.!?]*$)|(?<=\b(?:you|we|i)) please(?= )/gi;
const polite = s => /\bplease\b/i.test(s), unpleased = s => s.trim().replace(PLEASE, '');
/** An extra "please" is courtesy, wherever English lets it stand; one that the answer needs has to be there. */
const courteous = (answer, target) => (!polite(answer) ? [answer, target] : [unpleased(answer), polite(target) ? unpleased(target) : target]);

function editDistance(a, b) {
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  let prevPrev = null;
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], prevPrev[j - 2] + 1);
    }
    prevPrev = prev; prev = row;
  }
  return prev[b.length];
}

/** Two lists of words side by side. "changed" pairs one wrong word with the word expected there. */
function aligned(a, b, eq) {
  const cost = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length; i >= 0; i--) for (let j = b.length; j >= 0; j--) {
    if (i === a.length) cost[i][j] = (b.length - j) * 2;
    else if (j === b.length) cost[i][j] = (a.length - i) * 2;
    else cost[i][j] = eq(a[i], b[j]) ? cost[i + 1][j + 1] : Math.min(cost[i + 1][j + 1] + 3, cost[i + 1][j] + 2, cost[i][j + 1] + 2);
  }
  const out = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && eq(a[i], b[j])) out.push({ op: 'same', a: a[i++], b: b[j++] });
    else if (i < a.length && j < b.length && cost[i][j] === cost[i + 1][j + 1] + 3) out.push({ op: 'changed', a: a[i++], b: b[j++] });
    else if (j < b.length && cost[i][j] === cost[i][j + 1] + 2) out.push({ op: 'missing', b: b[j++] });
    else out.push({ op: 'extra', a: a[i++] });
  }
  return out;
}
/** Word by word, whatever the marks and the capitals. */
export const diffWords = (answer, target) => aligned(tokens(answer), tokens(target), (x, y) => x.toLowerCase() === y.toLowerCase());

/** A sentence with wrong marks or capitals, in pieces: [text, whether the right one has it in another way]. */
export function diffMarks(wrong, right) {
  const out = [];
  for (const { op, a } of aligned(wrong.split(' '), right.split(' '), (x, y) => x === y)) {
    if (op === 'missing') continue;
    const off = op !== 'same';
    if (out.at(-1)?.[1] === off) out.at(-1)[0] += ` ${a}`; else out.push([a, off]);
  }
  return out;
}

const wrongCount = d => d.filter(x => x.op !== 'same').length;

function nearest(answer, accepted) {
  return accepted.map(target => ({ target, diff: diffWords(answer, target) })).sort((x, y) => wrongCount(x.diff) - wrongCount(y.diff))[0];
}

const stem = w => w.replace(/(ing|ed|es|s|d)$/, '');
const sameVerb = (a, b) => a !== b && (stem(a) === stem(b) || stem(a) === b || a === stem(b));

/** Contractions that become another word without the apostrophe. "its" and "were" are left out: those two people do mix up with "it's" and "we're". */
const UNMARKED = { im: "i'm", ill: "i'll", id: "i'd", well: "we'll", shell: "she'll", hell: "he'll", shed: "she'd", wed: "we'd", lets: "let's" };

/** The words that differ, stretch by stretch: "a wipe out here" -> [{ got: ['wipe', 'out'], want: ['wipeout'] }] */
function stretches(diff) {
  const out = [];
  let open = null;
  for (const { op, a, b } of diff) {
    if (op === 'same') { open = null; continue; }
    if (!open) out.push(open = { got: [], want: [] });
    if (a) open.got.push(a);
    if (b) open.want.push(b);
  }
  return out;
}

const asWritten = (words, text) => new RegExp(words.map(w => w.replace(/[^\p{L}\p{N}]/gu, '\\$&')).join('[ -]+'), 'i').exec(straight(text))?.[0] ?? words.join(' ');

/** When spelling is all that is wrong: a missing apostrophe, a word written apart or together, a letter or two. Otherwise null. */
function slipsOnly(diff, target, isWord) {
  const slips = [];
  let typos = 0;
  for (const { got, want } of stretches(diff)) {
    const [a, b] = [got, want].map(list => list.map(w => w.toLowerCase()));
    if (a.length !== b.length) {
      if (a.map(w => UNMARKED[w] ?? w).join('') !== b.join('')) return null;
      slips.push({ got: got.join(' '), want: asWritten(want, target) });
      continue;
    }
    for (const [i, w] of b.entries()) {
      const unmarked = UNMARKED[a[i]] === w || (w.includes("'") && w.replace("'", '') === a[i] && !isWord(a[i]));
      if (!unmarked && (w.length < 4 || /\d/.test(a[i] + w) || isWord(a[i]) || sameVerb(a[i], w) || editDistance(a[i], w) > (w.length > 7 ? 2 : 1) || ++typos > 2)) return null;
      slips.push({ got: got[i], want: want[i] });
    }
  }
  return slips.length ? slips : null;
}

/** The capital that only opens a sentence or a quotation goes away: Portuguese writes that one too, so it teaches nothing. `inside`: the text starts in the middle of a sentence. */
const settled = (s, inside) => s.replace(/(^\P{L}*|(?<!\b(?:Mrs?|Ms|Dr))[.!?:]["')]*\s+|["(])(\p{Lu})/gu, (all, before, c, at) => (inside && !at ? all : before + c.toLowerCase()));

/** The words that English writes with a capital letter and the learner did not: { caps: ['I', 'English'] }, or nothing. */
function capitals(answer, target, inside) {
  const found = new Set(), small = w => w[0] !== w[0].toUpperCase();
  for (const { op, a, b } of diffWords(answer, settled(target, inside))) {
    if (!a || !small(a)) continue;
    if (/^i(?:'|$)/.test(a)) found.add(upper(a));
    else if (op === 'same' && b[0] !== b[0].toLowerCase() && !/^(?:Mrs?|Ms|Dr)$/.test(b)) found.add(b);
  }
  return found.size > 0 && { caps: [...found] };
}

/**
 * @param {string} answer what the learner typed
 * @param {string[]} accepted accepted answers, best one first. One that begins with "~" is right English and is not what is asked
 * @param {{strictContractions?: boolean, exactSpelling?: boolean, isWord?: (w: string) => boolean, after?: string, inside?: boolean}} [opts] `after`: the words that follow, when the answer is a piece of a sentence. `inside`: that piece does not open it
 * @returns {{verdict: 'right'|'typo'|'aside'|'wrong'|'empty', target: string, diff: object[], typos?: object[], caps?: string[], close?: boolean}}
 */
export function checkAnswer(answer, accepted, opts = {}) {
  const { strictContractions = false, exactSpelling = false, isWord = () => true, after = '', inside = false } = opts;
  if (!tokens(answer).length) return { verdict: 'empty', target: accepted[0], diff: [] };
  const read = s => (strictContractions ? [plain(s)] : readings(s, after));
  const targets = accepted.filter(a => a[0] !== '~').flatMap(wordings), besides = accepted.filter(a => a[0] === '~').map(a => a.slice(1));
  for (const target of targets) {
    const [mine, theirs] = courteous(answer, target).map(read);
    if (mine.some(r => theirs.includes(r))) return { verdict: 'right', target, diff: diffWords(answer, target), ...capitals(answer, target, inside) };
  }
  if (besides.length && checkAnswer(answer, besides, opts).verdict === 'right') return { verdict: 'aside', target: accepted[0], diff: [] };
  const { target, diff } = nearest(answer, targets);
  const typos = exactSpelling ? null : slipsOnly(diff, target, isWord);
  if (typos) return { verdict: 'typo', target, diff, typos, ...capitals(answer, target, inside) };
  return { verdict: 'wrong', target, diff, close: wrongCount(diff) === 1 && diff.length > 1 };
}

const mask = w => { let first = true; return w.replace(/[\p{L}\p{N}]/gu, c => (first ? (first = false, c) : '_')); };

/** Second hint: the learner's right words stay, the others show only their first letter. */
export function maskHint(answer, target) {
  return diffWords(answer, target).filter(d => d.op !== 'extra').map(d => (d.op === 'same' ? d.b : mask(d.b))).join(' ');
}
