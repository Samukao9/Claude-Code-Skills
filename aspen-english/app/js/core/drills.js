// Practice that crosses units: verbs, words, lists, sounds, tenses and reasons. It asks first for what is weak or was never seen.
import { fromItem, loose, shuffle, causesOf } from './steps.js';
import { bare, gapsIn, unclued, cluesIn } from './markup.js';
import { checkAnswer } from './check.js';
import { conjugate } from './tenses.js';

/** Where the answers of what belongs to no unit are counted. */
export const GUIDE = 'guia';

/** `list` in the order to practise it. `keyOf` names what the memory keeps about an item. */
const byNeed = (list, keyOf, mem, round) => shuffle(list, `drill${round}`).map(x => [mem[keyOf(x)]?.s ?? 0, x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);

/** Two forms of the same tense count as one answer: was, were or both. */
const forms = (text, both) => { const all = text.split('/'); return all.length > 1 && both ? [...all, text, all.join(', ')] : all; };

/** @param {{name: string, why: string, verbs: {b: string, p: string, pp: string, pt: string}[]}[]} groups */
export function verbDrill(groups, mem, round, n = 10) {
  const all = groups.flatMap(g => g.verbs.map(v => ({ ...v, group: g })));
  return byNeed(all, v => `verb:${v.b}`, mem, round).slice(0, n).map(v => loose(`verb${round}:${v.b}`,
    { k: 'gap', stem: [`${v.b}, `, forms(v.p, v.b === 'be'), ', ', forms(v.pp)], hint: `Família: ${v.group.name}. ${v.group.verbs.length > 1 ? `Mesma ideia de ${v.group.verbs.filter(x => x !== v).slice(0, 2).map(x => `*${x.b}*`).join(' e ')}.` : ''}`.trim(), why: v.group.why },
    { label: `Passado e particípio de *${v.b}*: ${v.pt}`, unit: GUIDE, step: 'grammar', mem: `verb:${v.b}`, say: `${v.b}, ${v.p.replace('/', ' ')}, ${v.pp.split('/')[0]}` }));
}

/** Whether the clue after a hole is the long form of what goes in it, so that writing it again is no answer. */
const shortens = stem => stem.some((p, i) => {
  if (!Array.isArray(p) || typeof stem[i + 1] !== 'string') return false;
  const after = unclued(stem[i + 1]), same = (clue, strictContractions) => checkAnswer(clue, p, { after, strictContractions }).verdict === 'right';
  return cluesIn(stem[i + 1]).some(c => Array.isArray(c) && same(c[0], false) && !same(c[0], true));
});

/** What an item asks: to choose how its sentence is written, when it brings the wrong ways, or to complete what is marked. Several words can fit a hole, so what the sentence means is there from the start. In an `exact` list the matter is the spelling. */
function asked(x, exact) {
  const { why, name } = x.group;
  if (x.not) return { q: { k: 'pick', stem: x.tr, options: [bare(x.ex), ...x.not], hint: `${name}.`, why }, label: 'Qual frase está escrita do jeito certo?', stemLang: 'pt' };
  const strict = shortens(x.stem);
  return { q: { k: 'gap', stem: x.stem, why, ...(/\([^)]*\d/.test(x.ex) && { inWords: true }), ...(strict && { strict }), ...(exact && { spell: true }) }, label: strict ? 'Complete com a forma curta' : exact ? 'Complete com a grafia certa' : 'Complete', ctx: { pt: x.tr ?? x.pt } };
}

/** The items of these groups that have something marked to complete: in their sentence, or in themselves. */
export function listDrill(list, groups, mem, round, n = 10) {
  const all = groups.flatMap(group => group.items.map(x => ({ ...x, group, name: bare(x.en), stem: gapsIn(x.ex ?? x.en) }))).filter(x => x.stem.some(Array.isArray));
  return byNeed(all, x => `list:${list.key}:${x.name}`, mem, round).slice(0, n).map(x => {
    const { q, ctx, ...about } = asked(x, list.exact);
    return loose(`list${round}:${x.name}`, q, { ...about, unit: GUIDE, step: 'grammar', ctx: { ...ctx, item: { en: x.name, pt: x.pt } }, ...(list.clue && { clueLang: list.clue }), mem: `list:${list.key}:${x.name}`, say: bare(unclued(x.ex ?? x.en)) });
  });
}

/** The questions of the pages about be, do, have, to and the modals. */
export function helperDrill(words, mem, round, n = 10) {
  const all = words.flatMap(w => w.quiz.map((q, i) => ({ q, id: `${w.key}:${i}` })));
  return byNeed(all, x => `aux:${x.id}`, mem, round).slice(0, n).map(({ q, id }) => loose(`aux${round}:${id}`, q, { unit: GUIDE, step: 'grammar', mem: `aux:${id}` }));
}

export function wordDrill(units, mem, round, n = 10) {
  const all = units.flatMap(u => u.words.map(w => ({ u, item: `w:${w.w}` })));
  return byNeed(all, x => `${x.u.id}:${x.item}`, mem, round).slice(0, n).map((x, i) => ({ ...fromItem(x.u, x.item, round + i), unit: x.u.id, step: 'vocab' })).map((a, i) => ({ ...a, id: `word${round}.${i}:${a.id}` }));
}

export function causeDrill(units, mem, round, n = 8) {
  const all = units.flatMap(u => causesOf(u).map(i => ({ u, item: `c${i}` })));
  return byNeed(all, x => `${x.u.id}:${x.item}`, mem, round).slice(0, n).map((x, i) => ({ ...fromItem(x.u, x.item, round + i), unit: x.u.id, step: 'grammar' }));
}

export function soundDrill(sounds, round, n = 8) {
  const all = sounds.flatMap(s => (s.pairs ?? []).map(pair => ({ s, pair })));
  return shuffle(all, `sound${round}`).slice(0, n).map(({ s, pair }, i) => ({ id: `sound${round}.${i}`, unit: GUIDE, step: 'pron', kind: 'pair', origin: 'aspen', label: `Qual das duas você ouviu? ${s.name}`, pair, answer: (round * 7 + i * 5 + pair[0].length) % 2, ctx: {} }));
}

/** Things people do, so that any tense of them makes sense. */
const DEEDS = [['go', 'home'], ['write', 'an email'], ['drive', 'to work'], ['take', 'the bus'], ['close', 'the shop'], ['study', 'at night'], ['work', 'late'], ['stop', 'at the gate'], ['carry', 'the boots'], ['plan', 'a trip']];
const FORMS = [['+', 'afirmativa'], ['-', 'negativa'], ['?', 'pergunta']];

/** @param {string[]} keys tenses to practise @param {Record<string, {pt: string}>} about their names in Portuguese */
export function tenseDrill(keys, about, irregular, round, n = 8) {
  const all = keys.flatMap(tense => FORMS.flatMap(([form, name]) => DEEDS.map(([verb, rest], i) => ({ tense, form, name, verb, rest, subject: ['I', 'She', 'They', 'We', 'He'][(i + tense.length + round) % 5] }))));
  const taken = [];
  for (const x of shuffle(all, `tense${round}`)) {
    if (taken.length >= n) break;
    // each tense takes its turn, and no action comes twice while there are others
    const least = Math.min(...keys.map(k => taken.filter(y => y.tense === k).length));
    if (taken.filter(y => y.tense === x.tense).length === least && (taken.length >= DEEDS.length || !taken.some(y => y.verb === x.verb))) taken.push(x);
  }
  return taken.map((x, i) => {
    const said = conjugate({ ...x, irregular }).map(p => p.text).join(' ').replace(/ \?$/, '?'), full = x.form === '?' ? said : `${said}.`, name = about[x.tense]?.pt ?? x.tense;
    return loose(`tense${round}.${i}`, { k: 'full', stem: `${x.subject} / ${x.verb} ${x.rest}`, answers: [full], hint: about[x.tense]?.when ? `Pense no momento: ${about[x.tense].when}.` : undefined, why: about[x.tense]?.why },
      { label: `Monte a frase: ${name}, ${x.name}`, unit: GUIDE, step: 'grammar', mem: `tense:${x.tense}`, say: full });
  });
}
