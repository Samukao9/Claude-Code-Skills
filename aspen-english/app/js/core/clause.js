// Where somebody or something that does something begins: what "that" may open, and what may go on after "and". Pure, for readings of core/check.js: small letters, no marks, contractions in full.
import { words, third, agrees } from './agree.js';
import { isIrregular, irregularVerbs, fromPast, pastOf, participleOf } from './irregular.js';
import { sOf, ingOf } from './tenses.js';

const HELPERS = words('am is are was were do does did have has had can could will would fut shall should may might must');
/** The verbs of every day that the table of the irregular ones does not have. */
const REGULAR = words('admire admit advise agree answer apologize appear argue arrive ask avoid bark beg believe belong blame boil borrow call care carry change charge check clean climb close collect complain continue cook correct count cover cross cry ' +
  'dance decide delay demand depend deserve die disappear discover discuss doubt dream drop end enjoy enter expect explain fail fill finish fit fix fold follow guess happen hate help hope hurry insist interrupt intend invent invest invite iron jump kick kill knock ' +
  'land last laugh learn lie lift like listen live loan lock look love manage matter melt mention mind miss move need notice offer open order owe own pack paint park pass pick plan plant play please postpone pour practice pray prefer press pretend promise protect ' +
  'pull push rain reach realize recognize recommend refuse regret relax remember remind rent repair repeat reply resign rest return risk ruin save scare seem serve share shout sign ski skip smell smile smoke snore snow solve sound stare start stay stop study suffer ' +
  'suggest suppose talk taste tend thank touch travel treat trust try turn use visit vote wait walk want warn wash waste watch weigh whisper whistle wish wonder work worry yawn yell');
export const isBase = w => isIrregular(w) || REGULAR.has(w);
const WITH_S = new Set([...irregularVerbs(), ...REGULAR].map(sOf));
/** These say how somebody is, like "red", unless a thing comes after them: "she tired" has no verb, and "he married it" and "I used to ski" do. */
const NOT_DONE = words('tired excited interested bored scared worried married surprised annoyed disappointed embarrassed confused used crowded limited'), THING = words('it me you him her us them the a an my your his its our their this that these those everybody somebody nobody');
const isPast = (w, next) => fromPast(w).length > 0 && (!NOT_DONE.has(w) || THING.has(next) || (w === 'used' && next === 'to'));

const PRONOUNS = words('i you he she it we they there'), ALONE = words('this that these those nobody somebody everybody anybody nothing something everything anything people children kids');
/** A noun has to come after one of these. Any other word that is no pronoun is somebody or something by itself: "cats are proud". */
const BEFORE_NOUN = words('the a an my your his her its our their some no every each all any both half mr mrs ms dr');
/** What stands between the subject and its verb. */
const BETWEEN = words('not never always ever already still also just only even really probably finally definitely certainly actually almost hardly often usually sometimes rarely all both now then once soon suddenly quickly slowly');
/** After one of these comes a thing, and no verb. */
const LIKENESS = words('old new red blue black white green yellow big small little long short good bad best worst first last other same whole own next cheap expensive wet dry cold hot heavy light favorite rented broken empty full nice great young real free');
/** No verb is one of these. */
const CLOSED = words('the a an my your his her its our their this that these those some any no every each all both half me him us them i you he she it we they there here nobody somebody everybody anybody nothing something everything anything people children kids ' +
  'about after as at before by for from in into of off on onto out over to too under up with without down away back and but or so because when if while until who whom whose which what where why how today tomorrow yesterday tonight again either neither yes enough much many more most less least few several another');
const STOPS = words('and but or so because when if while until unless although though where wherever whenever whatever why how what'), OPENS = words('who whom which that i he she we they you it');
/** After these the verb is bare whoever does it: "I suggest that he go". */
const BARE = /^(?:(?:suggest|recommend|insist|demand|ask|request|propose|require|order)(?:s|ed)?|proposes|requires|required|essential|vital|important|crucial|necessary|imperative|critical|better|best)$/;
/** These take somebody and what that person does, with no clause: "let the kids go". */
const MADE = words('let lets make makes made have has had help helps helped see saw seen hear heard watch watched feel felt notice noticed');

/** What somebody did: "taught", "came". "Put" may be an order. */
export const happened = w => isPast(w) && !isBase(w);
/** What somebody does or did, in a form that only a subject has: "is", "taught", "costs", "wasn't". */
export const acts = w => HELPERS.has(w.replace(/n't$/, '')) || /^(?:can't|won't|cannot)$/.test(w) || happened(w) || WITH_S.has(w);

/** The helpers that change with who does it. */
const HELPED = { am: who => who === 'i', is: who => who !== 'i' && agrees('is', who), are: who => who !== 'i' && agrees('are', who), was: who => who === 'i' || agrees('is', who), does: third, has: third, do: who => !third(who) || agrees('are', who), have: who => !third(who) || agrees('are', who) };
/** Does the verb in that form go with `who`? `bare`: the clause takes the bare verb, whoever does it. */
const goes = (who, verb, bare, next) => (HELPERS.has(verb) && (HELPED[verb]?.(who) ?? true)) || isPast(verb, next) || (third(who) ? WITH_S.has(verb) || /[^su]s$/.test(verb) && !CLOSED.has(verb) && !ALONE.has(verb) : isBase(verb) || who !== 'you' && !CLOSED.has(verb) && !/(?:ing|ly|[^s]s)$/.test(verb) && !NOT_DONE.has(verb) && !LIKENESS.has(verb)) || (bare && (verb === 'be' || isBase(verb)));

/** Whether a clause with its own subject and verb begins at that word of the list. */
export function begins(list, i) {
  const who = list[i], opener = /^(?:that|who|whom|which)$/.test(list[i - 1] ?? '') ? list[i - 2] ?? '' : '', bare = BARE.test(opener);
  let at = i + 1;
  if (who === undefined) return false;
  while (BETWEEN.has(list[at])) at++;
  if (PRONOUNS.has(who)) return at < list.length && goes(who === 'there' ? 'it' : who, list[at], bare, list[at + 1]);
  const alone = !BEFORE_NOUN.has(who);
  if (alone && at < list.length && goes(who, list[at], bare, list[at + 1])) return true;
  // The noun and what belongs to it come first: "the man who lives here is nice", "everybody I know likes it".
  let head = alone ? who : list[i + 1], main = head, whole = true, inside = 0;
  for (let k = i + (alone ? 1 : 2); k < list.length; k++) {
    const w = list[k], before = list[k - 1];
    if (STOPS.has(w)) return false;
    if (BETWEEN.has(w)) continue;
    if (OPENS.has(w)) { inside++; head = w; whole = false; continue; }
    const subjects = inside ? [head] : [head, main], one = subjects.some(x => third(x) || x === 'who'), several = subjects.some(x => !third(x) && x !== 'who');
    if (!LIKENESS.has(before) && (HELPERS.has(w) || isPast(w, list[k + 1]) || (one && WITH_S.has(w)) || (isBase(w) && (!CLOSED.has(before) || ALONE.has(before) || OPENS.has(before)) && (bare || (several && !MADE.has(opener)))))) {
      if (!inside) return true;
      inside--; head = main;
      continue;
    }
    if (CLOSED.has(w)) whole = false;
    head = w;
    if (whole) main = w;
  }
  return false;
}

const formsOf = list => new Set(list.split(' ').flatMap(v => [v, sOf(v), ingOf(v), pastOf(v), participleOf(v)]));
/** What somebody says, thinks, sees or wants, and what seems or happens to be so. */
const SAYS = formsOf('say think know hope believe guess suppose wish feel see hear find discover realize notice remember forget swear promise bet dream mean show prove pretend admit agree argue claim decide doubt explain expect fear imagine insist learn mention read understand ' +
  'worry write announce assume answer reply repeat state suspect suggest recommend request demand propose require conclude confess confirm complain concede consider declare deny determine ensure estimate figure foresee gather guarantee hint imply indicate joke judge note observe point pray predict ' +
  'presume recall reckon recognize regret report reveal sense shout stress teach tell text trust vow warn whisper scream seem appear happen turn matter care mind hate love like order rule sign thank');
/** These name first who hears it: "she told Dev that he was late". */
const TELLS = formsOf('tell promise warn remind assure convince inform show teach text persuade notify advise bet write');
/** How somebody feels about something, how true it is, and what sets it as a condition. */
const FEELS = words('sure certain positive glad happy pleased delighted thrilled excited sorry sad afraid scared worried nervous anxious proud lucky fortunate surprised amazed shocked impressed embarrassed ashamed disappointed annoyed angry mad furious upset frustrated aware confident convinced hopeful ' +
  'grateful thankful relieved satisfied clear obvious evident true false possible impossible probable likely unlikely good great nice wonderful fantastic bad terrible awful strange weird odd funny interesting important essential vital necessary crucial imperative critical unfair fair natural normal ' +
  'incredible unbelievable amazing rather provided providing given granted assuming supposing seeing except');
const TIMES = words('second minute hour day night morning afternoon evening week weekend month year decade century summer winter spring fall monday tuesday wednesday thursday friday saturday sunday'), LATER = words('this last next');
/** Words that name nothing: no "that" comes after them. */
const ADVERBS = words('then now here there again also maybe perhaps ago later early late soon well oh yeah hey hi hello please thanks okay ok anyway instead yet once twice outside inside home upstairs downstairs downtown abroad alone together apart forever tonight noon midnight mr mrs ms dr');
const LY = /ly$/, NAMED = words('family fly july italy belly jelly bully supply reply butterfly assembly ally');
const STANDS = words('everything something anything nothing all everybody somebody nobody anybody those people children kids');

const namesNothing = w => CLOSED.has(w) || HELPERS.has(w) || STOPS.has(w) || BETWEEN.has(w) || ADVERBS.has(w) || (LY.test(w) && !NAMED.has(w)) || happened(w);

/** Whether "that", "who" or "which" may open a clause after that word of the list: "I think that", "she told Dev that", "so cold that", "the book that". */
export function governs(list, k, link) {
  const w = list[k], before = list[k - 1], near = list.slice(Math.max(0, k - 5), k);
  if (w === undefined) return false;
  if (link === 'that') {
    if (SAYS.has(w) || FEELS.has(w)) return true;
    if (w === 'out') return SAYS.has(before);
    if (near.some((x, n) => x === 'such' || (x === 'so' && !PRONOUNS.has(near[n + 1] ?? w) && !BEFORE_NOUN.has(near[n + 1] ?? w)))) return true;
    if (near.some(x => TELLS.has(x)) && !HELPERS.has(w) && !STOPS.has(w)) return true;
    if (before === 'to' && CLOSED.has(w)) return near.some(x => SAYS.has(x));
  }
  if (link === 'which' && near.some(x => x === 'such' || x === 'so')) return false;
  if (STANDS.has(w)) return link !== 'which';
  if (/^(?:\d+|ones?|\d+th|first|last|best|worst|same|only)$/.test(w)) return w === 'ones' || BEFORE_NOUN.has(before) || LIKENESS.has(before) || /^(?:this|that)$/.test(before ?? '');
  if (namesNothing(w) || LIKENESS.has(w) || SAYS.has(w)) return false;
  if (TIMES.has(w) && LATER.has(before) && list[k - 2] !== 'the') return false;
  // "The work" and "a phone call" are things, "I work" and "not eat" are not.
  if ((isBase(w) || WITH_S.has(w)) && !BEFORE_NOUN.has(before) && !LIKENESS.has(before) && (before === undefined || isBase(before) || namesNothing(before))) return false;
  // After "the best" and "the only", it is "that".
  return link !== 'which' || !near.slice(-3).some(x => /^(?:only|first|last|most|least|best|worst|every|all|any|\w{2,}est)$/.test(x));
}

/** Whether another sentence begins in the middle of these words: "was not my fault the door was open". What a question word or "that" opens belongs to them. */
export const crosses = stretch => {
  const list = stretch.trim().split(' ');
  return list.some((w, i) => (PRONOUNS.has(w) || ALONE.has(w) || BEFORE_NOUN.has(w)) && !STOPS.has(list[i - 1]) && !/^(?:that|who|whom|which|whether|than|as)$/.test(list[i - 1] ?? '') && begins(list, i));
};
