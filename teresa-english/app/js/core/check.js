// Compares a typed answer with the accepted answers. Pure functions, no DOM.

const PARTICIPLES = new Set(('been gone done had got gotten made seen taken given come become begun broken brought built bought caught chosen cut driven eaten ' +
  'fallen felt found flown forgotten heard held hidden hit hurt kept known left lent let lost meant met paid put read ridden rung risen run said sold sent ' +
  'shown shut sung sat slept spoken spent stolen stood swum taught told thought thrown understood woken worn won written grown drawn drunk led set').split(' '));
const NOT_PARTICIPLE = new Set('tired red bed need excited interested bored scared worried married surprised annoyed disappointed embarrassed confused'.split(' '));
const ADVERBS = new Set('not never always already just ever also probably really still only often usually recently finally'.split(' '));

const IRREGULAR_NEGATIVES = { "can't": 'can not', cannot: 'can not', "won't": 'will not', "shan't": 'shall not' };
const BRITISH = {
  colour: 'color', colours: 'colors', favourite: 'favorite', favourites: 'favorites', neighbour: 'neighbor', neighbours: 'neighbors',
  centre: 'center', theatre: 'theater', travelling: 'traveling', travelled: 'traveled', cancelled: 'canceled', grey: 'gray', practise: 'practice',
  organise: 'organize', organised: 'organized', realise: 'realize', realised: 'realized', apologise: 'apologize', apologised: 'apologized',
  licence: 'license', programme: 'program', cheque: 'check', tyre: 'tire', mum: 'mom', learnt: 'learned', behaviour: 'behavior',
  labour: 'labor', honour: 'honor', jewellery: 'jewelry', metre: 'meter', metres: 'meters', litre: 'liter', litres: 'liters', okay: 'ok', till: 'until',
};
const ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const NUMBERS = new Map(ONES.map((w, i) => [w, i]));
TENS.forEach((t, i) => { if (t) { NUMBERS.set(t, i * 10); for (let j = 1; j < 10; j++) NUMBERS.set(`${t} ${ONES[j]}`, i * 10 + j); } });

const straight = s => s.replace(/[\u2018\u2019\u02BC`\u00B4]/g, "'").replace(/[\u201C\u201D]/g, '"');

/** Words as the learner typed them, without surrounding punctuation. */
export function tokens(s) {
  return straight(String(s ?? ''))
    .replace(/\$\s?(\d[\d,.]*\d|\d)/g, '$1 dollars').replace(/(\d)\s?%/g, '$1 percent').replace(/(\d),(\d{3})/g, '$1$2')
    .split(/[\s\u2014\u2013/-]+/)
    .map(w => w.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '').replace(/^'+(?!\p{L})|(?<!s)'+$/gu, ''))
    .filter(w => /[\p{L}\p{N}]/u.test(w));
}

const isParticiple = w => w && !NOT_PARTICIPLE.has(w) && (PARTICIPLES.has(w) || /[^aeiou]ed$|[aeiou]yed$|[ei]ed$/.test(w));

function nextMeaningful(list, i) {
  let j = i + 1;
  while (j < list.length && ADVERBS.has(list[j])) j++;
  return list[j];
}

/** Every full form a sentence can stand for: "he's gone" -> "he is gone", "he has gone". */
function readings(s) {
  const low = tokens(s).map(w => w.toLowerCase());
  const merged = [];
  for (let i = 0; i < low.length; i++) {
    const pair = `${low[i]} ${low[i + 1]}`;
    if (NUMBERS.has(pair)) { merged.push(String(NUMBERS.get(pair))); i++; }
    else merged.push(NUMBERS.has(low[i]) && low[i] !== 'one' ? String(NUMBERS.get(low[i])) : BRITISH[low[i]] ?? low[i]);
  }
  let out = [[]];
  const add = options => { out = out.flatMap(r => options.map(o => r.concat(o.split(' ')))).slice(0, 64); };
  merged.forEach((w, i) => {
    const m = /^(.+)'(s|d|m|re|ve|ll)$/.exec(w);
    const next = nextMeaningful(merged, i);
    if (IRREGULAR_NEGATIVES[w]) add([IRREGULAR_NEGATIVES[w]]);
    else if (/n't$/.test(w)) add([`${w.slice(0, -3)} not`]);
    else if (w === "let's") add(['let us']);
    else if (!m || i === merged.length - 1) add([w]);
    else if (m[2] === 'm') add([`${m[1]} am`]);
    else if (m[2] === 're') add([`${m[1]} are`]);
    else if (m[2] === 've') add([`${m[1]} have`]);
    else if (m[2] === 'll') add([`${m[1]} will`]);
    else if (m[2] === 'd') add([`${m[1]} ${next === 'better' || isParticiple(next) ? 'had' : 'would'}`]);
    else add(isParticiple(next) ? [`${m[1]} is`, `${m[1]} has`, w] : [`${m[1]} is`, w]);
  });
  return out.map(r => r.join(' '));
}

const plain = s => tokens(s).map(w => w.toLowerCase()).join(' ');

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

/** Word-by-word alignment. "changed" pairs one wrong word with the word expected there. */
export function diffWords(answer, target) {
  const a = tokens(answer), b = tokens(target);
  const eq = (x, y) => x.toLowerCase() === y.toLowerCase();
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

const wrongCount = d => d.filter(x => x.op !== 'same').length;

function nearest(answer, accepted) {
  return accepted.map(target => ({ target, diff: diffWords(answer, target) })).sort((x, y) => wrongCount(x.diff) - wrongCount(y.diff))[0];
}

const stem = w => w.replace(/(ing|ed|es|s|d)$/, '');
const sameVerb = (a, b) => a !== b && (stem(a) === stem(b) || stem(a) === b || a === stem(b));

function typosOnly(diff, isWord) {
  const typos = [];
  for (const d of diff) {
    if (d.op === 'same') continue;
    if (d.op !== 'changed') return null;
    const got = d.a.toLowerCase(), want = d.b.toLowerCase();
    if (want.length < 4 || isWord(got) || sameVerb(got, want) || editDistance(got, want) > (want.length > 7 ? 2 : 1)) return null;
    typos.push({ got: d.a, want: d.b });
  }
  return typos.length && typos.length <= 2 ? typos : null;
}

/**
 * @param {string} answer what the learner typed
 * @param {string[]} accepted accepted answers, best one first
 * @param {{strictContractions?: boolean, exactSpelling?: boolean, isWord?: (w: string) => boolean}} [opts]
 * @returns {{verdict: 'right'|'typo'|'wrong'|'empty', target: string, diff: object[], typos?: object[], close?: boolean}}
 */
export function checkAnswer(answer, accepted, { strictContractions = false, exactSpelling = false, isWord = () => true } = {}) {
  if (!tokens(answer).length) return { verdict: 'empty', target: accepted[0], diff: [] };
  const mine = strictContractions ? [plain(answer)] : readings(answer);
  for (const target of accepted) {
    const theirs = strictContractions ? [plain(target)] : readings(target);
    if (mine.some(r => theirs.includes(r))) return { verdict: 'right', target, diff: diffWords(answer, target) };
  }
  const { target, diff } = nearest(answer, accepted);
  const typos = exactSpelling ? null : typosOnly(diff, isWord);
  if (typos) return { verdict: 'typo', target, diff, typos };
  return { verdict: 'wrong', target, diff, close: wrongCount(diff) === 1 && diff.length > 1 };
}

const mask = w => { let first = true; return w.replace(/[\p{L}\p{N}]/gu, c => (first ? (first = false, c) : '_')); };

/** Second hint: the learner's right words stay, the others show only their first letter. */
export function maskHint(answer, target) {
  return diffWords(answer, target).filter(d => d.op !== 'extra').map(d => (d.op === 'same' ? d.b : mask(d.b))).join(' ');
}
