// Compares a typed answer with the accepted answers. Pure functions, no DOM.
import { alike, thatless, headsFor, wordsFor } from './alike.js';
import { acts, begins, isBase } from './clause.js';
import { between, isOrHas, isParticiple } from './contracted.js';

/** One form for the base and the participle: "I'd put" is "I would put" or "I had put". */
const ONE_FORM = new Set('put let cut hit hurt shut set read run come become overcome cost bet quit split beat spread bid burst cast upset'.split(' '));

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

export const straight = s => s.replace(/[\u2018\u2019\u02BC`\u00B4]/g, "'").replace(/[\u201C\u201D]/g, '"');

/** Words as the learner typed them, without surrounding punctuation. */
export function tokens(s) {
  return straight(String(s ?? ''))
    .replace(/\$\s?(\d[\d,.]*\d|\d)(\s(?:thousand|million|billion|trillion)\b)?/gi, '$1$2 dollars').replace(/(\d)\s?%/g, '$1 percent').replace(/(\d),(\d{3})/g, '$1$2')
    .split(/[\s\u2014\u2013/-]+/)
    .map(w => w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '').replace(/^'+(?!\p{L})|(?<!s)'+$/giu, ''))
    .filter(w => /[\p{L}\p{N}]/u.test(w));
}

function nextMeaningful(list, i) {
  let j = i + 1;
  while (j < list.length && (between(list[j]) || list[j] === 'only')) j++;
  return list[j];
}

/** The number that starts at `i`, in words or digits, and where it ends: "two hundred and eleven" -> [211, i + 4]. */
export function numberAt(list, i) {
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
export function canonical(words) {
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

const ASKING = /^(?:do|does|did|can|could|will|would|shall|should|may|might|must)$/;
const BEHIND = /^(?:to|at|from|near|by|in|on|of|with|for|about|under|behind|inside|see|seeing|saw|visit|visiting|visited|leave|leaving|left)$/;
const PART_OF = /^(?:half|all|some|most|one|none|any|rest|much|many|lots?|part|both|each|several|few|\d+)$/, WITH_PARTICLE = /^(?:come|go|get|hold|hang|move|keep|carry|stop)$/;
/** Whether what is somebody's stands there, behind a preposition or "see": "at the dentist's". In "hold on, the phone's ringing" and "half of the soup's gone" it is a verb. */
function placed(list, i, who) {
  const first = list[i - 3], link = list[i - 2], the = list[i - 1];
  if (/^(?:an?|one)$/.test(the) && /^(?:second|moment|minute|hour|day|night|week|month|year|lifetime)$/.test(who) && /^(?:time|work|drive|walk|ride|trip|rest|sleep|notice|pay|wages|delay|vacation|holiday|worth|journey|wait|supply)$/.test(list[i + 1])) return true;
  if (who === 'who' || !/^(?:the|an?|my|your|his|her|our|their)$/.test(the) || !BEHIND.test(link)) return false;
  if (link === 'of') return !PART_OF.test(first);
  return !(/^(?:on|in|by|about|inside)$/.test(link) && (!first || WITH_PARTICLE.test(first)));
}

/** Nothing belongs to these with 's: "he's" is always "he is" or "he has". */
const NOBODY_S = /^(?:he|she|it|that|this|there|here|what|where|when|how|why)$/;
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
    // In "do you've a minute?" and "can I've a word?" the have is no helper, and stays whole.
    else if (m[2] === 've') add([ASKING.test(merged[i - 1]) && !isParticiple(next) ? w : full('have')]);
    else if (m[2] === 'll') add([full('will')]);
    else if (m[2] === 'd') add([...(ONE_FORM.has(next) ? [full('had'), full('would')] : [full(next === 'better' || isParticiple(next) ? 'had' : 'would')]), ...(QUESTION.has(m[1]) ? [full('did')] : [])]);
    // "At the dentist's" is his place, and "in a child's drawing" the child draws: no verb hides there.
    else if (placed(merged, i, m[1])) add([w]);
    else add([...(QUESTION.has(m[1]) && !isParticiple(next) && isParticiple(behindSubject(ahead, i)) ? ['is', 'has'] : isOrHas(m[1], ahead.slice(i + 1))).map(full), ...(NOBODY_S.test(m[1]) ? [] : [w])]);
  });
  return out.map(r => r.join(' '));
}

const plain = s => lowered(s).join(' ');

const PART = '(?:morning|afternoon|evening|night)', DAY = '(?:mon|tues|wednes|thurs|fri|satur|sun)day', SEASON = '(?:summer|winter|spring|fall)';
const FIGURE = [...ONES, ...TENS.slice(2)].join('|'), COUNT = `(?:an?(?: few| couple of| long)?|several|many|\\d+|${FIGURE})(?:[ -](?:hundred|thousand|${ONES.slice(1, 10).join('|')}))?`;
const SPAN = '(?:second|minute|hour|day|night|week|month|year|decade|centur(?:y|ie)|time)s?', PERIOD = `(?:${PART}|${SEASON}|day|week|weekend|month|year|semester|season)`;
const CLOCK = `(?:\\d{1,2}(?::\\d\\d)?|${FIGURE})(?:[ -](?:o'clock|(?:oh )?(?:${FIGURE})(?:[ -](?:${ONES.slice(1, 10).join('|')}))?))?(?: in the ${PART}| at night)?`;
const DATE = `(?:now|${DAY}|(?:${MONTHS.join('|')})(?: \\d{1,2}(?:st|nd|rd|th)?)?(?: \\d{4})?|noon|midnight|tomorrow|tonight|then|lunch|dinner|\\d{4}|${CLOCK})`;
const TIME = `(?:${[
  `(?:yesterday|tomorrow)(?: ${PART})?`, 'today', 'tonight', 'right now', 'these days', 'nowadays', 'lately', 'recently', 'overnight', `(?:once|twice|(?:\\d+|${FIGURE}|several|a few) times) (?:an?|every|each) ${SPAN}`, 'twice(?! (?:an?|the|as|every|each|my|your|his|her|its|our|their)\\b)', 'sooner or later', 'later', 'soon', 'from now on',
  `so far(?: (?:today|this ${PERIOD}))?`, `at (?:night|noon|midnight|lunch|dinner|breakfast|first|the end(?: of (?:the|this|that|my|your|his|her|our|their) \\w+)?|${CLOCK})`,
  `all (?:day|week|${PART})`, '(?:all|in) my (?:whole )?life', 'during (?:the|this|that|my|your|his|her|our|their) \\w+', `(?:last|next|this|every|each|every other) (?:${DAY}|${PERIOD})(?: ${PART})?`, '(?:last|next|this) time',
  `on (?:a )?${DAY}s?(?: ${PART}s?)?`, `${COUNT} ${SPAN} (?:ago|later|from now)`, `for (?:${COUNT} ${SPAN}|years|months|weeks|days|hours|ages)`,
  `in (?:${COUNT} ${SPAN}|seconds|minutes|hours|days|weeks|${MONTHS.join('|')}|\\d{4}|the (?:${PART}|${SEASON}|end))`, `(?:by|since|until) ${DATE}`, 'some ?day', 'one day', 'now(?! that)',
].join('|')})`;
const LINK = '(?:as soon as|as long as|even though|even if|every time|by the time|in case|in spite of|despite|whenever|when|while|unless|if|because|' +
  'although|though|since|before|after|until|once|without|whether(?=[^,]* or ))';
const FIRST_LAST = [`(?:${LINK}|as|during|besides|the first time) [^,]+(?=, )`, `${TIME}(?=,? )`].map(x => new RegExp(`^(${x}),? ([^,]+)$`, 'i'));
const LAST_FIRST = [`(?:${LINK}|during) [^,]+`, TIME].map(x => new RegExp(`^([^,]+?)(?<!\\b(?:as|and|or|but|than|of|to|from|for|by|since|until|before|after|only|am|is|are|was|were|be|been|(?:i|he|she|it|we|you|they|that|there|here|who|what|where)'(?:s|re|m))),? (${x})$`, 'i'));
/** First words that lose the capital when the sentence no longer starts with them. Names, "I" and nationalities keep it. */
const OPENERS = new Set(('we you he she it they the a an my your his her our their this that these those there no some any every each all both most many much few ' +
  'somebody someone anybody anyone nobody everybody everyone people children kids women men two three what where who why how which let do does did is are was were ' +
  'has have had can could would should will must might may not maybe perhaps please call take bring leave help give put get go come wait stop keep turn look tell ' +
  'ask write read send buy try make let').split(' '));
const upper = s => s[0].toUpperCase() + s.slice(1), down = s => s[0].toLowerCase() + s.slice(1);
const lower = s => (OPENERS.has(/^[a-z]+/i.exec(s)?.[0].toLowerCase()) ? down(s) : s);

const TITLE = '(?<=\\b(?:Mrs?|Ms|Dr|St))\\.', ONLY_TIME = new RegExp(`^${TIME}$`, 'i');
const CLAUSE = new RegExp(`^((?:and|but|or|so) )?((?:[^.!?"]|"[^".!?,]*"|${TITLE})+?)([.!?,;:]*)$`), CLAUSES = new RegExp(`(?<=[.!?])(?<!\\b(?:Mrs?|Ms|Dr|St)\\.) (?=[A-Z])|(?<=[;:]) |(?<=,) (?=(?:and|but|or|so) )`);
const SUBJECTS = /^(?:i|you|he|she|it|we|they|there|the|an?|my|your|his|her|its|our|their|this|that|these|those|\p{Lu}.*)$/u;
/** Whether what stays behind is a sentence without that piece. "Today is worse" has the day as its subject, and "is worse" has none; in a question the helper comes first. "I" and "ten" are what is left of "I once knew" and "at seven ten". */
function stands(rest, piece, asked) {
  const [first, next = ''] = rest.split(' '), word = first.toLowerCase();
  if (!next) return isBase(word) || /^(?:maybe|perhaps|probably)$/.test(word);
  if (/^once /i.test(piece) && !ONLY_TIME.test(piece) && !readings(piece).some(r => begins(r.split(' '), 1))) return false;
  return !acts(word) || (asked && SUBJECTS.test(next));
}
/** One sentence, or one clause after a colon or a semicolon or that "and", "but", "or" or "so" opens, in the other orders English allows: the time expression, or the part with when, if, because..., comes first or last. `inside`: the sentence has begun, and nothing here takes a capital. `asked`: it is a question. */
function orders(part, inside, asked) {
  const [, joint = '', body, end] = CLAUSE.exec(part) ?? [], opens = !joint && !inside, big = opens ? upper : s => s, small = opens ? lower : s => s;
  if (!body) return [part];
  const last = FIRST_LAST.map(x => x.exec(body)).filter(m => m && stands(m[2], m[1], asked)).map(([, piece, rest]) => `${joint}${big(rest)} ${down(piece)}${end}`);
  const first = LAST_FIRST.map(x => x.exec(body)).filter(m => m && stands(m[1], m[2], asked)).map(([, rest, piece]) => `${joint}${(opens ? upper : down)(piece)}${ONLY_TIME.test(piece) ? '' : ','} ${small(rest)}${end}`);
  return [part, ...last, ...first];
}
const WORDINGS = 12;
/** The same text with each of its sentences and clauses in the orders above, the one with the fewest changes first. */
function wordings(s) {
  if (!/[.!?]$/.test(s.trim())) return [s];
  const parts = s.trim().split(CLAUSES);
  let all = [{ text: '', moved: 0 }];
  for (const [n, part] of parts.entries()) {
    const asked = /\?["')]*$/.test(parts.slice(n).find(p => /[.!?]["')]*$/.test(p)));
    all = all.flatMap(a => orders(part, /[;:]$/.test(a.text), asked).map((x, i) => ({ text: a.text ? `${a.text} ${x}` : x, moved: a.moved + (i > 0) }))).slice(0, 4 * WORDINGS);
  }
  return all.sort((a, b) => a.moved - b.moved).slice(0, WORDINGS).map(a => a.text);
}

const PLEASE = /^please,? |(?<=[,.!?] )please,? |,? please(?=[.!?]*$)|(?<=\b(?:you|we|i)) please(?= )/gi;
const polite = s => /\bplease\b/i.test(s), unpleased = s => s.trim().replace(PLEASE, '');
/** An extra "please" is courtesy, wherever English lets it stand; one that the answer needs has to be there. */
const courteous = (answer, target) => (!polite(answer) || answer.toLowerCase().replace(/[^\w']+/g, ' ').trim() === target.toLowerCase().replace(/[^\w']+/g, ' ').trim() ? [answer, target] : [unpleased(answer), polite(target) ? unpleased(target) : target]);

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
export function aligned(a, b, eq) {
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
/** Word by word, whatever the marks and the capitals. `from`: the answer puts that sentence into English, and "kids" is no mistake for "children". */
export function diffWords(answer, target, { from } = {}) {
  const head = from && headsFor(target, from), one = w => (from ? head(BRITISH[w.toLowerCase()] ?? w.toLowerCase()) : w.toLowerCase());
  return aligned(tokens(answer), tokens(target), (x, y) => one(x) === one(y));
}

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

function nearest(answer, accepted, opts) {
  return accepted.map(target => ({ target, diff: diffWords(answer, target, opts) })).sort((x, y) => wrongCount(x.diff) - wrongCount(y.diff))[0];
}

const stem = w => w.replace(/(ing|ed|es|s|d)$/, '');
const plus = (word, ending) => new RegExp(`^${word.replace(/[^a-z]/g, '\\$&')}(?:${ending})$`);
/** "Studys", "studyed": the y that should have changed is one slip. */
const turned = w => w.replace(/(?<=[^aeiou])y(?=s$)/, 'ie').replace(/(?<=[^aeiou])y(?=(?:ed|er|est)$)/, 'i');
/** One word with two endings: "climbs" for "climbed", "luggages" for "luggage", "haved" for "have". That is grammar, not spelling. */
const inflected = (got, want) => got !== want && (stem(got) === stem(want) || plus(want, 'e?[sdnr]|e?st|ing|ly').test(got) || plus(got, 'e?[sd]|ing').test(want));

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

/** The spelling of fast speech and what it stands for on paper. */
const SPOKEN = { gonna: ['going to'], wanna: ['want to', 'want a'], gotta: ['got to', 'have got to', 'has got to', 'have to', 'has to'], hafta: ['have to'], hasta: ['has to'], oughta: ['ought to'], gimme: ['give me'], lemme: ['let me'],
  kinda: ['kind of'], sorta: ['sort of'], outta: ['out of'], dunno: ["don't know"], cuz: ['because'], "'cause": ['because'], "'em": ['them'], ya: ['you'], whatcha: ['what are you'], shoulda: ['should have'], coulda: ['could have'], woulda: ['would have'] };
/** "Gonna" only stands before a verb: nobody says it before a place. */
const PLACE = new Set('the a an my your his her its our their this that bed school church town college jail class'.split(' '));

/** Little words that speech lets go when a sentence begins, and what may have been there: "You better go", "Want some soup?", "Can't find my glove". */
const DROPPED = [[/^(i|you|he|she|we|they) better(?= \w)/i, "$1'd better"], [/^want(?= (?:to|an?|some|any|me|the|another|more)\b.*\?$)/i, 'Do you want'],
  [/^(?:can't|couldn't|haven't|won't|shouldn't|wouldn't)(?= \w)(?!.*\?$)/i, all => `I ${all.toLowerCase()}`, all => `It ${all.toLowerCase()}`], [/^took(?= (?:me|us|him|her|them|you)\b)/i, 'It took'], [/^hope(?= (?:to|he|she|it|they|you|the|my|your|this|that)\b)/i, 'I hope'], [/^glad(?= (?:to|he|she|it|they|you|i|we)\b)/i, "I'm glad"],
  [/^depends(?= on\b)/i, 'It depends'], [/^doesn't(?= (?:matter|make (?:any )?sense)\b)/i, "It doesn't"]];

/** The sentence as it goes on paper, in each way its spoken words can be read: { text, typos }. Nothing when it has none. */
function onPaper(answer) {
  const said = answer.trim(), [piece, ...starts] = DROPPED.find(([start]) => start.test(said)) ?? [];
  if (piece) {
    const got = piece.exec(said)[0];
    return starts.map(there => { const text = said.replace(piece, there); return { text, typos: [{ got, want: text.slice(0, text.length - said.length + got.length), spoken: true }] }; });
  }
  const words = tokens(answer), full = words.map((w, i) => (w.toLowerCase() === 'gonna' && PLACE.has(words[i + 1]?.toLowerCase()) ? null : Object.hasOwn(SPOKEN, w.toLowerCase()) && SPOKEN[w.toLowerCase()]));
  if (!full.some(Boolean)) return [];
  return words.reduce((all, got, i) => (full[i] ? all.flatMap(o => full[i].map(want => ({ text: `${o.text} ${want}`, typos: [...o.typos, { got, want, spoken: true }] }))) : all.map(o => ({ ...o, text: `${o.text} ${got}` }))), [{ text: '', typos: [] }]);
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
      if (!unmarked && (w.length < 4 || /\d/.test(a[i] + w) || isWord(a[i]) || inflected(a[i], w) || editDistance(turned(a[i]), w) > (w.length > 7 ? 2 : 1) || ++typos > 2)) return null;
      slips.push({ got: got[i], want: want[i] });
    }
  }
  return slips.length ? slips : null;
}

/** The answer with each misspelled word that some expected sentence has: { text, typos }. For a sentence that goes its own right way, where the words do not stand side by side. */
function mended(answer, targets, isWord, from) {
  const known = [...new Set(targets.flatMap(t => [...tokens(t), ...wordsFor(t, from)]))], typos = [];
  const text = tokens(answer).map(got => {
    const a = got.toLowerCase();
    if (known.some(w => w.toLowerCase() === a)) return got;
    const want = known.find(w => slipsOnly([{ op: 'changed', a: got, b: w }], w, isWord));
    if (want) typos.push({ got, want });
    return want ?? got;
  }).join(' ');
  return { text, typos };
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
 * @param {{strictContractions?: boolean, exactSpelling?: boolean, isWord?: (w: string) => boolean, after?: string, inside?: boolean, from?: string|true}} [opts] `after`: the words that follow, when the answer is a piece of a sentence. `inside`: that piece does not open it. `from`: the learner puts it into words of their own: the sentence in Portuguese, or `true` for a question about a text
 * @returns {{verdict: 'right'|'typo'|'aside'|'wrong'|'empty', target: string, diff: object[], typos?: {got: string, want: string, spoken?: boolean}[], caps?: string[], close?: boolean, alike?: boolean}} `alike`: right, in other words than `target`
 */
export function checkAnswer(answer, accepted, opts = {}) {
  const { strictContractions = false, exactSpelling = false, isWord = () => true, after = '', inside = false, from = '' } = opts;
  if (!tokens(answer).length) return { verdict: 'empty', target: accepted[0], diff: [] };
  const read = s => (strictContractions ? [plain(s)] : readings(s, after));
  const targets = accepted.filter(a => a[0] !== '~').flatMap(wordings), besides = accepted.filter(a => a[0] === '~').map(a => a.slice(1));
  const equal = targets.find(t => { const [mine, theirs] = courteous(answer, t).map(read); return mine.some(r => theirs.includes(r)); });
  const near = equal ?? (from && targets.find(t => alike(...courteous(answer, t).map(read), t, from)));
  if (near) return { verdict: 'right', target: near, diff: diffWords(answer, near, opts), ...(!equal && { alike: true }), ...capitals(answer, near, inside) };
  if (besides.length && checkAnswer(answer, besides, opts).verdict === 'right') return { verdict: 'aside', target: accepted[0], diff: [] };
  for (const { text, typos } of strictContractions || exactSpelling ? [] : onPaper(answer)) {
    const said = checkAnswer(text, accepted, opts);
    if (said.verdict === 'aside') return said;
    if (said.verdict === 'right' || said.verdict === 'typo') return { ...said, verdict: 'typo', typos: [...typos, ...(said.typos ?? [])] };
  }
  const { target, diff } = nearest(answer, from ? [...new Set(targets.flatMap(t => [t, thatless(t)]))] : targets, opts);
  const typos = exactSpelling ? null : slipsOnly(diff, target, isWord);
  if (typos) return { verdict: 'typo', target, diff, typos, ...capitals(answer, target, inside) };
  const mend = from && mended(answer, targets, isWord, from);
  if (mend && mend.typos.length && mend.typos.length < 3) {
    const right = checkAnswer(mend.text, accepted, { ...opts, isWord: () => true });
    if (right.verdict === 'right') return { ...right, verdict: 'typo', typos: mend.typos };
  }
  return { verdict: 'wrong', target, diff, close: wrongCount(diff) === 1 && diff.length > 1 };
}

const mask = w => { let first = true; return w.replace(/[\p{L}\p{N}]/gu, c => (first ? (first = false, c) : '_')); };

/** Second hint: the learner's right words stay, the others show only their first letter. */
export function maskHint(answer, target, opts) {
  return diffWords(answer, target, opts).filter(d => d.op !== 'extra').map(d => (d.op !== 'same' ? mask(d.b) : d.a.toLowerCase() === d.b.toLowerCase() ? d.b : d.a)).join(' ');
}
