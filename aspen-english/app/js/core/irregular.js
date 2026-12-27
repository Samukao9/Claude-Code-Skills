// The irregular verbs that a sentence to translate may have, from one form to another. Pure, for readings of core/check.js: small letters, no marks.
import { ingOf, edOf } from './tenses.js';

/** verb, past, participle */
const TABLE = new Map(('arise arose arisen|bear bore borne|beat beat beaten|become became become|begin began begun|bend bent bent|bet bet bet|bite bit bitten|blow blew blown|break broke broken|bring brought brought|build built built|burst burst burst|' +
  'buy bought bought|catch caught caught|choose chose chosen|cling clung clung|come came come|cost cost cost|creep crept crept|cut cut cut|deal dealt dealt|dig dug dug|do did done|draw drew drawn|drink drank drunk|drive drove driven|eat ate eaten|' +
  'fall fell fallen|feed fed fed|feel felt felt|fight fought fought|find found found|fly flew flown|forbid forbade forbidden|forget forgot forgotten|forgive forgave forgiven|freeze froze frozen|get got gotten|give gave given|go went gone|grow grew grown|' +
  'hang hung hung|have had had|hear heard heard|hide hid hidden|hit hit hit|hold held held|hurt hurt hurt|keep kept kept|know knew known|lay laid laid|lead led led|leave left left|lend lent lent|let let let|light lit lit|lose lost lost|make made made|' +
  'mean meant meant|meet met met|mistake mistook mistaken|overcome overcame overcome|pay paid paid|prove proved proven|put put put|quit quit quit|read read read|ride rode ridden|ring rang rung|rise rose risen|run ran run|say said said|see saw seen|' +
  'seek sought sought|sell sold sold|send sent sent|set set set|shake shook shaken|shoot shot shot|show showed shown|shut shut shut|sing sang sung|sink sank sunk|sit sat sat|sleep slept slept|slide slid slid|speak spoke spoken|spend spent spent|' +
  'split split split|spread spread spread|stand stood stood|steal stole stolen|stick stuck stuck|strike struck struck|swear swore sworn|sweep swept swept|swim swam swum|take took taken|teach taught taught|tear tore torn|tell told told|' +
  'think thought thought|throw threw thrown|understand understood understood|undertake undertook undertaken|undo undid undone|wake woke woken|wear wore worn|weep wept wept|win won won|withdraw withdrew withdrawn|write wrote written')
  .split('|').map(v => v.split(' ')).map(([base, ...forms]) => [base, forms]));

export const isIrregular = base => TABLE.has(base), irregularVerbs = () => [...TABLE.keys()];
export const pastOf = base => TABLE.get(base)?.[0] ?? edOf(base);
export const participleOf = base => TABLE.get(base)?.[1] ?? edOf(base);

const BEHIND = [new Map(), new Map()];
for (const [base, forms] of TABLE) forms.forEach((form, n) => BEHIND[n].set(form, [...(BEHIND[n].get(form) ?? []), base]));
const NOT_PAST = new Set('need feed speed breed bleed heed weed seed exceed succeed proceed bed red shed hundred indeed'.split(' '));
const cuts = (w, end) => (w.endsWith(end) ? [w.slice(0, -end.length), `${w.slice(0, -end.length)}e`, w.slice(0, -end.length - 1)] : []);
/** The verbs behind a form. "Called" gives "call", "calle" and "cal": one of them is English, and the others harm nobody in a sentence that is only for comparing. */
const behind = (n, w) => BEHIND[n].get(w) ?? (NOT_PAST.has(w) ? [] : [...cuts(w, 'ed'), ...(w.endsWith('ied') ? [`${w.slice(0, -3)}y`] : [])].filter(b => b.length > 1 && !TABLE.has(b) && edOf(b) === w));
export const fromPast = w => behind(0, w), fromParticiple = w => behind(1, w);
export const fromIng = w => (/^(?:thing|king|ring|sing|bring|string|spring|wing|morning|evening|nothing|something|anything|everything|during|being)$/.test(w) ? [] : [...cuts(w, 'ing'), ...(w.endsWith('ying') ? [`${w.slice(0, -4)}ie`] : [])].filter(b => b.length > 1 && ingOf(b) === w));
