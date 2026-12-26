// What a sentence put into English may say in more than one way, without a change of meaning. Pure functions, no DOM.
// The rules work on readings of core/check.js: small letters, no marks, contractions in full. They bring both sentences to one form, and that form is only for comparing.
import { ingOf } from './tenses.js';

/** Two words for one thing. */
const TWINS = Object.fromEntries(('kids>children kid>child mom>mother moms>mothers dad>father dads>fathers film>movie films>movies photo>picture photos>pictures photograph>picture photographs>pictures ' +
  'tv>television tvs>televisions perhaps>maybe ill>sick cellphone>phone cellphones>phones refrigerator>fridge refrigerators>fridges bicycle>bike bicycles>bikes gasoline>gas nearly>almost ' +
  'advertisement>ad advertisements>ads mathematics>math sofa>couch sofas>couches garbage>trash hi>hello yeah>yes beside>next-to').split(' ').map(p => p.replace('-', ' ').split('>')));
export const twin = w => TWINS[w] ?? w;

const HAS = '(?:the|my|your|his|her|its|our|their|this|that|these|those)';
const SUBJECT = 'i|you|he|she|it|we|they|there|this|these|those|the|an?|my|your|his|her|its|our|their|some|no|every|each|all|nobody|somebody|everybody|anybody|nothing|something|everything|people|children|kids|mrs?|ms|dr';
const PREPOSITION = 'about|after|as|at|before|by|for|from|in|like|of|on|than|to|with';
const BE = 'am|is|are|was|were|be|been';
/** After these, "that" is a thing somebody points at, or belongs to them ("now that"). */
const POINTS = `${BE}|${PREPOSITION}|and|or|but|now|do|does|did|done|doing`;
const PERSON = 'people|person|man|men|woman|women|guys?|girls?|boys?|kids?|child|children|friends?|neighbors?|teachers?|students?|doctors?|customers?|workers?|bankers?|investors?|everybody|somebody|nobody|anybody|those|boss|brothers?|sisters?|father|mother';
/** After these, "who" and "which" open a question inside the sentence: "I know who did it". */
const ASKS = `${BE}|${PREPOSITION}|and|or|but|than|not|knows?|knew|known|asks?|asked|wonders?|wondered|tells?|told|says?|said|me|you|him|her|us|them|remembers?|remembered|forgets?|forgot|forgotten|guess|sure|` +
  'matters?|cares?|understands?|understood|shows?|showed|finds?|found|out|sees?|saw|discovers?|discovered|decides?|decided|idea|exactly|explains?|explained|learns?|learned|chooses?|chose|mind';

const SAME = [
  [`\\b(all|both|half) of (?=${HAS}\\b)`, '$1 '], ['\\bthank you\\b', 'thanks'], ['\\blots of\\b', 'a lot of'], ['\\bone another\\b', 'each other'], ['\\b(?:scared|frightened) (?=(?:of|to)\\b)', 'afraid '],
  ['\\bhave (i|you|we|they) got\\b', 'do $1 have'], ['\\bhas (he|she|it) got\\b', 'does $1 have'], ['\\bhave not got\\b', 'do not have'], ['\\bhas not got\\b', 'does not have'], ['\\b(have|has) got\\b', '$1'],
  ['\\b(do|does|did|will|would|fut) not need to\\b', '$1 not have to'], [`\\b(help(?:s|ed|ing)? (?:me|you|him|her|it|us|them)) to (?!${HAS}\\b)`, '$1 '], ['\\bgoing to go to\\b', 'going to'], ['\\bin order to\\b', 'to'],
  ['\\bcell (?=phones?\\b)', ''], ['\\baround (?=\\d|one\\b|noon\\b|midnight\\b)', 'about '], ['(?<!\\b(?:might|may|just|could) )as well\\b(?! as\\b)', 'too'], ['\\bclose to\\b', 'near'],
  ['\\ban entire\\b', 'a whole'], ['\\bentire\\b', 'whole'], ['\\bone hour\\b', 'an hour'], ['\\ba half hour\\b', 'half an hour'], ['\\bone (second|minute|week|month|year)\\b', 'a $1'], ['\\ba (?:little )?bit\\b(?! of\\b)', 'a little'],
  ['\\bsome day\\b', 'someday'], ['\\b(talk(?:s|ed|ing)?|speak(?:s|ing)?|spoke|spoken) with\\b', '$1 to'], ['(?<!\\b(?:about|at|by|for|from|in|of|on|to|with) )whom\\b', 'who'],
].map(([x, y]) => [new RegExp(x, 'g'), y]);

/** What the expected sentence says can also be said with the second word. The other way round is not always true: "start the car". */
const ALSO = [
  ['\\bthe beginning\\b', 'the start'], ['\\bbeginning\\b', 'starting'], ['\\bbegin(s?)\\b', 'start$1'], ['\\bbeg[au]n\\b', 'started'], ['\\blend(s|ing)?\\b', 'loan$1'], ['\\blent\\b', 'loaned'], ['\\bquickly$', 'fast'],
  ['(?<!\\b(?:almost|not) )every (?!\\d|two\\b|other\\b|single\\b|now\\b|once\\b|few\\b)', 'each '], ['(?<!\\b(?:grocery|convenience|department|hardware|app) )store(s?)\\b', 'shop$1'],
].map(([x, y]) => [new RegExp(x, 'g'), y]);

/** Portuguese has one word where English has two, unless the sentence sets one thing against another. */
const ESSE = /(?<!\p{L})(?:[nd]?ess[ea]s?|[nd]?isso)(?!\p{L})/iu, OTHER = /(?<!\p{L})(?:[nd]?est[ea]s?|[nd]?isto|[nd]?aquel[ea]s?|[nd]?aquilo|àquel[ea]s?|aqui|aí|ali|lá)(?!\p{L})/iu;

/** "Só" is "only" and "just", in the middle of the sentence or before a quantity. Before a subject and in "the only one" it is "only"; before an order, "just". */
const SO = /(?<!\p{L})(?:só|apenas|somente)(?!\p{L})/iu;
const ONLY = /(?<!^)(?<!\b(?:the|an|my|your|his|her|our|their|if|not) )\bonly\b(?! (?:if|when|then|after|because|until|i|you|he|she|it|we|they)\b)|^only(?= (?:\d|a (?:few|little)\b|one\b))/g;

/** "Vou fazer" and "farei": English takes "will" or "be going to". */
const FUTURE = /(?<!\p{L})(?:vou|vai|vamos|vão)(?: \p{L}+){0,3}? \p{L}*(?:[aei]r|ôr)(?!\p{L})|\p{L}{2,}(?:rá|rão|rei|remos)(?!\p{L})/iu;
const BETWEEN = "((?: (?!(?:am|is|are)\\b)[\\w']+){0,4}?)", GOING = new RegExp(`((?:[\\w']+ ){0,2})\\b(am|is|are)${BETWEEN} going to (?!(?:${HAS}|an?|bed|school|church|town|college|jail)\\b)`, 'g');
const words = s => new Set(s.split(' ')), EITHER = words('there who what which some half most all none any'), ADVERB = words('not never always probably really still also just definitely certainly finally all both');
const IS = words('he she it this that one nobody somebody everybody anybody nothing something everything'), ARE = words('you we they these those people children kids men women police');
/** Whether the subject goes with that form of "be". Of a noun, only the end is known: "prices are", "the company is". */
function agrees(be, noun, joined) {
  if (noun === 'i' || be === 'am') return noun === 'i' && be === 'am';
  if (joined && !IS.has(noun) || EITHER.has(noun)) return true;
  return be === (!IS.has(noun) && (ARE.has(noun) || /[^sui']s$/.test(noun)) ? 'are' : 'is');
}
/** One form for both: "I will call", "I am going to call" -> "I fut call". "Going to" before a place moves somebody and stays, and so does a verb that does not agree. */
const future = s => s.replace(/\bwill\b/g, 'fut').replace(GOING, (all, before, be, between) => {
  const [a, b] = before.trim().split(' ').slice(-2), last = b ?? a, inside = between.trim().split(' ').filter(Boolean), asked = inside.length > 0 && !ADVERB.has(inside[0]);
  return agrees(be, asked ? inside.filter(w => !ADVERB.has(w)).at(-1) : last ?? '', !asked && a === 'and' && !!b) ? `${before}fut${between} ` : all;
});
/** An arrangement, "I'm having dinner with her", also takes the verbs that the answer has in the future. The other way round it would happen now: "it's raining" is no "it's going to rain". */
const arranged = (theirs, mine) => (mine.includes('fut ') ? [...new Set(mine.match(/[a-z]{2,}/g))].reduce((t, v) => t.replace(new RegExp(`\\b(?:am|is|are)${BETWEEN} ${ingOf(v)}\\b`, 'g'), `fut$1 ${v}`), theirs) : theirs);

const names = text => (text.match(/(?<=[^.!?"] )\p{Lu}[\p{L}]+/gu) ?? []).map(w => w.toLowerCase());
const subjects = text => `(?:${[SUBJECT, ...names(text)].join('|')})\\b`;
const loose = text => new RegExp(`(?<=\\w)(?<!\\b(?:${POINTS})) that (?=${subjects(text)})`, 'gi');
/** "I think that he's right" -> "I think he's right". */
export const thatless = text => text.replace(loose(text), ' ');

function rulesFor(target, from) {
  const subject = subjects(target), after = `(?<=\\w)(?<!\\b(?:${ASKS}))`;
  // The expected sentence says who is a person: "the goalie who".
  const person = `\\b(?:${[PERSON, ...[...target.matchAll(/(\w+) whom? /g)].map(m => m[1].toLowerCase())].join('|')})`;
  const who = `${after}(?<=${person}) whom?`, which = `${after}(?<!${person}) which`;
  return [
    [loose(target), ' '],
    // "My brother, who lives in Recife," takes no "that".
    ...(/, (?:who|whom|which|whose)\b/.test(target) ? [] : [who, which].flatMap(w => [[new RegExp(`${w} (?=${subject})`, 'g'), ' '], [new RegExp(`${w}\\b`, 'g'), ' that']])),
    ...SAME, [/\b(?:to|at) the films\b|\w+/g, twin], [/\bchildren'(?!\w)/g, "children's"],
    ...(ESSE.test(from) && !OTHER.test(from) ? [[/\bthat\b/g, 'this'], [/\bthose\b/g, 'these']] : []),
    ...(SO.test(from) ? [[ONLY, 'just']] : []),
  ];
}

/** @param {string[]} mine readings of the answer @param {string[]} theirs readings of `target` @param {string} from what was put into English */
export function alike(mine, theirs, target, from) {
  const rules = rulesFor(target, from), later = FUTURE.test(from), one = s => rules.reduce((t, [x, y]) => t.replace(x, y), later ? future(s) : s);
  const also = t => ALSO.reduce((list, [x, y]) => list.concat(list.map(s => s.replace(x, y)).filter(s => !list.includes(s))), [t]);
  const all = theirs.flatMap(also);
  return mine.some(m => { const said = one(m); return all.some(t => said === one(t) || (later && said === one(arranged(future(t), said)))); });
}
