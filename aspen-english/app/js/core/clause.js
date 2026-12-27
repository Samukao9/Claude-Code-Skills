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
const ADJECTIVE = /(?:ible|(?<!en|dis)able|ful|less|ous)$/;
/** These say how somebody is, like "red", unless a thing comes after them: "she tired" has no verb, and "he married it" and "I used to ski" do. */
const NOT_DONE = words('tired excited interested bored scared worried married surprised annoyed disappointed embarrassed confused used crowded limited'), THING = words('it me you him her us them the a an my your his its our their this that these those everybody somebody nobody');
const isPast = (w, next) => fromPast(w).length > 0 && (!NOT_DONE.has(w) || THING.has(next) || (w === 'used' && next === 'to'));

const PRONOUNS = words('i you he she it we they there'), ALONE = words('this that these those nobody somebody everybody anybody nothing something everything anything people children kids');
/** A noun has to come after one of these. Any other word that is no pronoun is somebody or something by itself: "cats are proud". */
const BEFORE_NOUN = words('the a an my your his her its our their some no every each all any both half mr mrs ms dr');
const LINKS = /^(?:who|whom|which|that)$/, EVER = /^(?:who|what|which)ever$/;
/** These stand by themselves too: "both are right", and "both ideas are good". */
const HOW_MANY = words('both some all half most many few several each either neither another one'), LEADS = words('even only just maybe perhaps probably sometimes');
/** What stands between the subject and its verb. */
const BETWEEN = words('not never always ever already still also just only even really probably finally definitely certainly actually almost hardly often usually sometimes rarely all both now then once soon suddenly quickly slowly');
/** After one of these comes a thing, and no verb. */
const LIKENESS = words('old new red blue black white green yellow big small little long short good bad best worst first last other same whole own next cheap expensive wet dry cold hot heavy light favorite rented broken empty full nice great young real free');
/** No verb is one of these. */
const CLOSED = words('the a an my your his her its our their this that these those some any no every each all both half me him us them i you he she it we they there here nobody somebody everybody anybody nothing something everything anything people children kids ' +
  'about above across after against along among around as at before behind below beneath beside besides between beyond by despite during except for from in including inside into like near of off on onto opposite out outside over past per since than through throughout to too toward towards under underneath until up upon versus via with within without down away back and but or so because when if while until who whom whose which what where why how today tomorrow yesterday tonight again either neither nor whether yes enough much many more most less least few several another');
const STOPS = words('and but or so because when if whether while until unless although though where wherever whenever whatever why how what'), OPENS = words('who whom whose which that i he she we they you it');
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
const goes = (who, verb, bare, next) => (HELPERS.has(verb) && (HELPED[verb]?.(who) ?? true)) || isPast(verb, next) || (third(who) ? WITH_S.has(verb) || /[^su]s$/.test(verb) && !CLOSED.has(verb) && !ALONE.has(verb) : isBase(verb) || who !== 'you' && !CLOSED.has(verb) && !ADVERBS.has(verb) && !COMPARED.has(verb) && !FEELS.has(verb) && !ADJECTIVE.test(verb) && !/(?:ing|ly|[^s]s)$/.test(verb) && !NOT_DONE.has(verb) && !LIKENESS.has(verb)) || (bare && (verb === 'be' || isBase(verb)));

/** No subject is one of these, nor begins with it: "that to have", "that who had". */
const NO_SUBJECT = words('to than of and or but me him us them who whom which enough'), MANY = words('many much few little');
/** What comes after these is a noun or what it is like, and no verb: "the united states", "my lost keys". */
const DETERMINERS = words('the a an my your his her its our their');

/**
 * Whether a clause with its own subject and verb begins at that word of the list. `mark(a, b, c)`: the mark between the first two of these words. The clause does not go over a full stop, and no comma parts who does it from the verb.
 * `reported`: somebody tells what he saw or heard, "I heard that you work here". Without it, "you cry" in "I have never seen you cry" is no clause.
 */
export function begins(list, i, mark = () => '', reported = true) {
  const who = list[i], opener = /^(?:that|who|whom|which)$/.test(list[i - 1] ?? '') ? list[i - 2] ?? '' : '', bare = BARE.test(opener);
  const over = (...three) => /[.!?;:]/.test(mark(...three));
  // "Only she knows", "even he does not know".
  if (LEADS.has(who) && PRONOUNS.has(list[i + 1])) return begins(list, i + 1, mark, reported);
  let at = i + 1, commas = 0;
  if (who === undefined || NO_SUBJECT.has(who) || (who === 'so' && !MANY.has(list[at]))) return false;
  // "You didn't tell anybody, did you?": a comma parts them.
  if (at < list.length && (over(who, list[at], list[at + 1]) || (HELPERS.has(list[at]) && mark(who, list[at], list[at + 1])))) return false;
  while (BETWEEN.has(list[at])) at++;
  if (PRONOUNS.has(who)) return at < list.length && (reported || !MADE.has(opener) || !isBase(list[at])) && goes(who === 'there' ? 'it' : who, list[at], bare, list[at + 1]);
  if (HOW_MANY.has(who) && HELPERS.has(list[at]) && ['they', 'it'].some(x => goes(x, list[at], bare, list[at + 1]))) return true;
  const alone = !BEFORE_NOUN.has(who);
  if (alone && !EVER.test(who) && at < list.length && goes(who, list[at], bare, list[at + 1])) return true;
  // The noun and what belongs to it come first: "the man who lives here is nice", "everybody I know likes it".
  // "What he wants" is a clause that opens another one: "what he wants is money".
  let head = alone ? who : list[i + 1], main = head, whole = true, inside = +(STOPS.has(who) || EVER.test(who)), led = false, told = false;
  for (let k = i + (alone ? 1 : 2); k < list.length; k++) {
    const w = list[k], before = list[k - 1], sign = mark(before, w, list[k + 1]), joined = sign !== ',' || commas > 0;
    // What comes after "who" may have a clause of its own: "people who know what they want are happy".
    const deeper = told && inside === 0 && STOPS.has(w) && !/^(?:and|but|or|so)$/.test(w);
    if ((STOPS.has(w) && !deeper) || /[.!?;:]/.test(sign)) return false;
    commas += sign === ',';
    if (BETWEEN.has(w)) continue;
    // "People who do not like dogs": the verb belongs to the helper before it.
    if (led && (isBase(w) || isPast(w) || /ing$/.test(w))) { led = HELPERS.has(w); head = main; continue; }
    led = false;
    // "The food that you made": "that" and "you" open one clause.
    if (OPENS.has(w) || deeper) { inside += !(PRONOUNS.has(w) && (LINKS.test(before) || STOPS.has(before) || EVER.test(before))); head = w; whole = false; continue; }
    const subjects = inside ? [LINKS.test(head) ? main : head] : [head, main], one = subjects.some(x => third(x) || x === 'who'), several = subjects.some(x => !third(x) && x !== 'who');
    if (!LIKENESS.has(before) && !DETERMINERS.has(before) && before !== 'to' && (HELPERS.has(w) || isPast(w, list[k + 1]) || (one && WITH_S.has(w)) || (isBase(w) && (!CLOSED.has(before) || ALONE.has(before) || OPENS.has(before)) && (bare || (several && !MADE.has(opener)))))) {
      if (!inside) return joined;
      inside--; head = main; led = HELPERS.has(w); told = true;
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
  'presume recall reckon recognize regret report reveal sense shout stress teach tell text trust vow warn whisper scream seem appear happen matter care mind hate love like order rule sign thank');
/** These name first who hears it: "she told Dev that he was late". */
export const TELLS = formsOf('tell promise warn remind assure convince inform show teach text persuade notify advise bet write');
/** How somebody feels about something, how true it is, and what sets it as a condition. */
const FEELS = words('sure certain positive glad happy pleased delighted thrilled excited sorry sad afraid scared worried nervous anxious proud lucky fortunate surprised amazed shocked impressed embarrassed ashamed disappointed annoyed angry mad furious upset frustrated aware confident convinced hopeful ' +
  'grateful thankful relieved satisfied clear obvious evident true false possible impossible probable likely unlikely good great nice wonderful fantastic bad terrible awful strange weird odd funny interesting important essential vital necessary crucial imperative critical unfair fair natural normal ' +
  'incredible unbelievable amazing rather provided providing given granted assuming supposing seeing except');
const TIMES = words('second minute hour day night morning afternoon evening week weekend month year decade century summer winter spring fall monday tuesday wednesday thursday friday saturday sunday'), LATER = words('this last next');
/** Words that name nothing: no "that" comes after them. */
const ADVERBS = words('then now here there again also maybe perhaps ago later early late soon well oh yeah hey hi hello please thanks okay ok anyway instead yet once twice outside inside home upstairs downstairs downtown abroad alone together apart forever tonight noon midnight mr mrs ms dr quite rather very so someday sometime such having');
/** The name of a month takes no clause: "in March he said". With "the", it is a month like another: "the March that we met". */
const MONTHS = words('january february march april may june july august september october november december');
/** What is compared is no thing: "the older that I get", never "the older which I get". */
const COMPARED = words('older younger newer better worse bigger smaller larger longer shorter faster slower higher lower later earlier sooner richer poorer hotter colder warmer cooler closer farther further stronger weaker harder softer easier happier sadder more less');
/** "The day I left" and "the way he walks" say when and how, and take "that" or nothing. With one of these verbs the time is a thing: "the time which we spent". */
const WHEN = words('time moment instant way reason someday'), SPENT = words('spend spent need needed lose lost waste wasted save saved');
const LY = /ly$/, NAMED = words('family fly july italy belly jelly bully supply reply butterfly assembly ally');
const STANDS = words('everything something anything nothing all everybody somebody nobody anybody those people children kids');

const namesNothing = w => CLOSED.has(w) || HELPERS.has(w) || STOPS.has(w) || BETWEEN.has(w) || ADVERBS.has(w) || (LY.test(w) && !NAMED.has(w)) || happened(w);

/** After "what time" and "how short" comes who does it, and nothing between. */
const ASKED = words('what how which whose'), TURNS = words('turn turns turned turning');

/** "The week which it was made in": the preposition stays behind, and the week is a thing. */
const leaves = rest => rest.some((w, n) => /^(?:in|on|at|for|during|from|to|about|of|by|with)$/.test(w) && (n === rest.length - 1 || STOPS.has(rest[n + 1]) || acts(rest[n + 1])));

/** Whether "that", "who" or "which" may open a clause after that word of the list: "I think that", "she told Dev that", "so cold that", "the book that". */
export function governs(list, k, link) {
  const w = list[k], before = list[k - 1], near = list.slice(Math.max(0, k - 5), k);
  if (w === undefined || (MONTHS.has(w) && !DETERMINERS.has(before)) || (w === 'case' && before === 'in')) return false;
  if (link !== 'that' && NOT_DONE.has(w)) return false;
  if (link === 'that') {
    if (ASKED.has(before)) return false;
    if (SAYS.has(w) || FEELS.has(w)) return true;
    if (w === 'out') return SAYS.has(before) || TURNS.has(before);
    if (near.some((x, n) => x === 'such' || (x === 'so' && !PRONOUNS.has(near[n + 1] ?? w) && !BEFORE_NOUN.has(near[n + 1] ?? w)))) return true;
    if (near.some(x => TELLS.has(x)) && !HELPERS.has(w) && !STOPS.has(w)) return true;
    if (before === 'to' && CLOSED.has(w)) return near.some(x => SAYS.has(x));
  }
  if (link === 'which' && (near.some(x => x === 'such' || x === 'so') || COMPARED.has(w) || (/\w{2}est$/.test(w) && before === 'the') || ((TIMES.has(w) || WHEN.has(w)) && !list.slice(k + 2, k + 5).some(x => SPENT.has(x)) && !leaves(list.slice(k + 2))))) return false;
  // "Don't tell anyone I said so": what he hears, and not who he is. And a way is nobody: "there is no way that is true".
  if (link === 'who' && ((STANDS.has(w) && TELLS.has(before)) || TIMES.has(w) || WHEN.has(w))) return false;
  if (STANDS.has(w)) return link !== 'which';
  if (/ing$/.test(w) && /^(?:am|is|are|was|were|be|been)$/.test(before ?? '')) return false;
  if (/^(?:\d+|ones?|\d+th|first|last|best|worst|same|only)$/.test(w)) return w === 'ones' || BEFORE_NOUN.has(before) || LIKENESS.has(before) || /^(?:this|that)$/.test(before ?? '');
  if (namesNothing(w) || LIKENESS.has(w) || SAYS.has(w)) return false;
  if ((TIMES.has(w) && LATER.has(before) && list[k - 2] !== 'the') || (w === 'time' && before === 'this')) return false;
  // "The work" and "a phone call" are things, "I work" and "not eat" are not.
  if ((isBase(w) || WITH_S.has(w)) && !BEFORE_NOUN.has(before) && !LIKENESS.has(before) && (before === undefined || isBase(before) || namesNothing(before))) return false;
  // After "the best" and "the only", it is "that".
  return link !== 'which' || !near.slice(-3).some(x => /^(?:only|1th|last|most|least|best|worst|every|all|any|\w{2,}est)$/.test(x));
}

/** How many times somebody does something in these words: "looks like the sea" once, "he says is a lie" twice. A word that could be either counts. */
function done(list) {
  let times = 0, led = false, verb = false;
  list.filter(w => !BETWEEN.has(w)).forEach((w, k, list) => {
    const before = list[k - 1] ?? '';
    if (led && PRONOUNS.has(w)) return;
    if (led && (isBase(w) || isPast(w) || /ing$/.test(w))) { led = HELPERS.has(w); return; }
    const does = !DETERMINERS.has(before) && !LIKENESS.has(before) && before !== 'to' && !/'s$/.test(before) && (HELPERS.has(w) || isPast(w, list[k + 1]) || WITH_S.has(w) || (isBase(w) && !verb && (k === 0 || before === 'please' || !CLOSED.has(before) || PRONOUNS.has(before) || ALONE.has(before) || OPENS.has(before))));
    times += does; verb = does; led = does && HELPERS.has(w);
  });
  return times;
}
const OPENER = /^(?:that|who|whom|which)$/;
/** Whether the sentence keeps a verb for itself when a clause opens at `link`: "the food that you made is cold" does, and "one day that you'll thank me" does not. */
export function stands(before, after) {
  if (done(before) > 0) return true;
  return done(after) > 1 + after.filter((w, i) => OPENER.test(w) && (acts(after[i + 1] ?? '') || begins(after, i + 1))).length;
}

/** Whether another sentence begins in the middle of these words: "was not my fault the door was open". What a question word or "that" opens belongs to them. */
export const crosses = stretch => {
  const list = stretch.trim().split(' ');
  return list.some((w, i) => (PRONOUNS.has(w) || ALONE.has(w) || BEFORE_NOUN.has(w)) && !STOPS.has(list[i - 1]) && !/^(?:that|who|whom|which|whether|than|as)$/.test(list[i - 1] ?? '') && begins(list, i));
};
