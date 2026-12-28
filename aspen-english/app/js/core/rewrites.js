// What else an expected sentence may be, when the Portuguese has the word that lets it: "She likes soup a lot" for "She really likes soup".
// Only the expected sentence is rewritten, never the answer, so that a rule cannot make a wrong sentence right. Works on readings of core/check.js. Pure functions, no DOM.
import { sOf, ingOf } from './tenses.js';
import { says, formsOf } from './families.js';
import { third, agrees } from './agree.js';
import { begins, crosses, happened } from './clause.js';
import { pastOf, participleOf, fromPast, fromParticiple, fromIng } from './irregular.js';

const ONE = 'i|you|he|she|it|we|they', HELPER = 'am|is|are|was|were|can|could|will|would|should|must|might|may', HAS = 'the|my|your|his|her|its|our|their|this|that|these|those';
const PLURAL = "(?!(?:news|\\w+ics)\\b)(?:[a-z']+[^sui']s|people|children|men|women|feet|teeth|mice|geese|police)\\b", GAP = "(?:(?!(?:of|for|in|on|at|to|with|from|and|or|that)\\b)[a-z']+ )?";
/** The words left in the clause. */
const SPAN = "((?:(?!(?:and|but|or|because|so|if|when|while|that|who)\\b)[\\w'-]+(?: |$))+)";
/** The words left in the clause, with no other subject in them. */
const TAIL = SPAN.replace('that|who', `that|who|what|i|he|she|we|they`);

/** Who does it, with the noun at the end: "she", "the store". */
const NOUN = '(?!(?:and|or|but|the|an?|my|your|his|her|its|our|their|this|that)\\b)', WHO = `\\b(?:${ONE}|nobody|somebody|everybody|people|children|(?:${HAS}) (?:${NOUN}\\w+ )??${NOUN}\\w+)`, AUX = 'do|does|did|am|is|are|was|were|can|could|will|would|should|have|has|had';
const last = who => who.split(' ').at(-1);
/** Does it begin with a helper? "Had lunch" does not, and "had had lunch" does. */
const helps = rest => /^(?:am|is|are|was|were) /.test(rest) || (/^(?:have|has|had) /.test(rest) && fromParticiple(rest.split(' ')[1]).length > 0);
/** "Ten minutes", "a year". */
const SPELL = '((?:(?:about|almost|exactly) )?(?:an?|one|\\d+|half an|a few|a couple of) (?:second|minute|hour|day|week|month|year|decade)s?)';
const fromNow = (all, n) => [`in ${n}`, `${n} from now`, `in ${n}${/s$/.test(n) ? "'" : "'s"} time`];
/** What "was" and "got" say alike: something happens to somebody. A house that was built did not get built. */
const GOT = 'stolen|robbed|broken|lost|hurt|injured|fired|caught|hit|arrested|killed|damaged|invited|paid|hired|promoted|canceled|delayed|burned|bitten|fixed|painted|stuck|kicked out|eaten|elected|rejected';
const PLACED = '(?=(?:at|in|on|here|there|outside|inside|home|behind|under|upstairs|downstairs|around|next|(?!interesting\\b)\\w+ing)\\b)';
const beFor = who => (who === 'i' ? 'am' : third(who) ? 'is' : 'are'), wasFor = who => (who === 'i' || third(who) ? 'was' : 'were');
const doFor = who => (third(who) ? 'does' : 'do'), withS = (who, verb) => (third(who) ? sOf(verb) : verb);
const baseOf = verb => [verb.slice(0, -1), verb.slice(0, -2), verb.replace(/ies$/, 'y')].find(b => sOf(b) === verb);
/** "Eaten" is "ate", and "ate" is "eaten". What is no verb stays. */
const toPast = pp => { const [verb] = fromParticiple(pp); return verb ? pastOf(verb) : pp; }, toParticiple = past => { const [verb] = fromPast(past); return verb ? participleOf(verb) : ''; };

/** Verbs whose piece goes before or after the object: "turn on the light", "turn the light on". */
const SEPARABLE = {
  on: 'turn switch put try', in: 'turn hand fill let plug bring trade', over: 'take hand knock', off: 'turn switch put take call cross cut drop pay send shut show wipe wash kick lay rip write finish',
  up: 'turn pick give bring clean fill hang look set tear cut use wake blow break make eat drink lock mix hold warm heat tie back sum mess light open pull roll call wrap', down: 'turn put take write tear cut shut blow knock close break let burn calm pull track slow',
  out: 'put take pick throw bring clean fill try cut cross figure hand point wear work blow knock let send sort leave kick burn carry check find rule sell spell write print', away: 'put take throw give blow wash send scare file clear', back: 'put take give bring call pay send hold win',
};
const PAIRS = new Set(Object.entries(SEPARABLE).flatMap(([piece, verbs]) => verbs.split(' ').flatMap(v => formsOf(`${v}~${pastOf(v)}~${participleOf(v)}`)).map(form => `${form} ${piece}`)));
const PIECE = `(${Object.keys(SEPARABLE).join('|')})`;
/** "The light", "his old coat", "a hat": no word that opens something else, as in "take off an hour late" and "put on my glasses to read". */
const OBJECT = `((?:${HAS}|an?|some)(?: (?!(?:${Object.keys(SEPARABLE).join('|')}|${HAS}|an?|some|to|for|of|at|with|from|by|and|or|but|as|yet|too|late|early|again|now|today|tomorrow|tonight|yesterday|before|after|who|when|lot|little|bit|(?:hour|minute|day|week|month|year)s?)\\b)[\\w'-]+){1,3})`;

/** Where that object ends: with the sentence or the clause, or before the words of place, time and company. */
const AFTER = '(?=$| (?:and|but|or|so|before|after|when|while|because|if|then|please|in|on|at|for|to|with|by|into|from|until|since|yesterday|today|tomorrow|tonight|last|next|every|again|now|early|later)\\b)';
const SPLIT = new RegExp(`\\b(\\w+) (?:${PIECE} ${OBJECT}|${OBJECT} ${PIECE})${AFTER}`, 'g');
/** The sentence with the piece of each of those verbs on either side of its object. */
function pieces(t) {
  let all = [''], at = 0;
  for (const m of t.matchAll(SPLIT)) {
    const [found, verb] = m, piece = m[2] ?? m[5], object = m[3] ?? m[4];
    // "The shop closed, the prices came down" is no "close down the prices".
    if (!PAIRS.has(`${verb} ${piece}`) || object.split(' ').slice(2).some(happened)) continue;
    all = all.flatMap(a => [`${piece} ${object}`, `${object} ${piece}`].map(rest => `${a}${t.slice(at, m.index)}${verb} ${rest}`));
    at = m.index + found.length;
  }
  return at ? all.map(a => a + t.slice(at)) : [];
}
const FIRST = 'are|were|can|could|will|would|should|must|might|may', isDone = w => /^(?:been|already|never|just|always)$/.test(w) || fromParticiple(w).length > 0;

const always = () => true, whole = (t, one) => one, simple = (t, one) => one && !/\b(?:and|but|or|because|when|if|who|that|while|before|after|until)\b/.test(t);
const STATE = 'know|want|like|need|think|believe|understand|remember|love|hate|agree|feel|live|work|see|hear|prefer|mean', FOND = 'like|love|enjoy|miss|need|want|hate';
/** What stays as it is and does not happen again and again: "he would tell stories", and never "people would trust banks". */
const STILL = `be|have|${STATE}|${FOND}|trust|doubt|own|belong|seem|appear|cost|contain|consist|depend|deserve|exist|hope|wish|matter|owe|possess|recognize|suppose|adore|dislike|detest|envy|care|respect|admire|fear|weigh|involve|include|lack|smell|taste|sound|resemble`;
const NEGATED = "((?:\\b(?:not|never|nobody)|^(?:is|are|was|were|do|does|did|have|has|can|will|would)) (?:(?!(?:and|but|or|so|because|how|too|as|very)\\b)[\\w']+ ){0,6}?)";
const NOT = /\b(?:not|never|nobody|no|without|hardly)\b/;
const ASKED = /^(?:am|is|are|was|were|do|does|did|have|has|had|can|could|will|would|should)\b/;

/** Portuguese has one form where English has "I lost" and "I have lost". With "há", "desde", "já" and "nunca", English does not choose. */
const PRETERITE = says('(?!(?:eu|meu|seu|teu|sou|vou|dou|estou|ou|sei|rei|lei|europeu|museu|judeu|ateu|pneu)(?!\\p{L}))*(?:ei|ou|eu|iu)|\\p{L}+[aeií]ram|\\p{L}+[aeií]ste|foram|(?!(?:aqui|ali|daqui|dali|esqui|táxi|abacaxi|si|ti|oi)(?!\\p{L}))*[^aeou\\P{L}]i|\\p{L}+í|disse|fiz|fez|fomos|trouxe|teve|tive|esteve|estive|veio|vim|quis|pôs|pus|soube|pôde|pude|houve|fui|foi');
const SINCE = says('há|faz|desde|nunca|jamais|já|ainda|ultimamente|(?:tenho|tem|têm|temos) \\p{L}+d[oa]s?');
const lost = from => PRETERITE.test(from) && !SINCE.test(from);
/** What used to happen: "morava", "vivia". */
const IMPERFECT = says('(?!(?:brava|lava|grava|trava|cava|escrava|estavam?)(?!\\p{L}))\\p{L}{2,}avam?|(?:com|beb|corr|dorm|viv|escrev|l|sa|ca|abr|sent|conhec|faz|diz|traz|perd|vend|receb|v|r|ment|ped|sub|ouv|cobr|part|fug|serv|bat|aprend|respond|escolh|esquec|parec|cresc|desc|mex|entend|depend|exist)iam?|iam?(?! \\p{L}+r(?!\\p{L}))');
const TIME = /\b(?:yesterday|last|ago|once|today|tonight|when|while|if|before|after|until|(?:one|that|this) (?:day|night|morning|time|year)|\d{4})\b/;
const MODAL = '\\b(?!(?:will|would|could|should|might|may|must|to|can|not|did|do|does|what|where|when|why|how|and|but|or)\\b)';
const HOW = '(?:just|also|really|finally|always|only|both|all|probably|never|even) ';
const REPORTS = /\b(?:said|told|knew|thought|promised|heard|swore|hoped|believed|warned|announced|decided|explained)\b/;
/** "Have you seen her?" -> "did you see her". */
const askedPast = t => {
  const [, wh = '', have, rest = ''] = /^((?:(?:what|which|who|where|when|why|how)\b(?: \w+){0,3}? )?)(have|has) (.+)$/.exec(t) ?? [], list = rest.split(' ');
  const at = list.findIndex((w, i) => i > 0 && i < 5 && (w === 'been' || fromParticiple(w).length)), who = list.slice(0, at).filter(w => !/^(?:ever|already|just)$/.test(w)).join(' '), end = list.slice(at + 1);
  if (at < 1 || /^not\b/.test(rest)) return [];
  const was = have === 'has' || who === 'i' ? 'was' : 'were';
  return (list[at] !== 'been' ? fromParticiple(list[at]).map(v => ['did', who, v]) : /ing$/.test(end[0]) ? [] : end[0] === 'to' ? [['did', who, 'go']] : [[was, who]]).map(piece => wh + piece.concat(end).join(' '));
};
/** "She worked at a bank" -> "she used to work at a bank". */
const usedTo = t => {
  const list = t.split(' '), at = list.findIndex((w, i) => i > 0 && i < 4 && fromPast(w).length);
  return at < 0 || /^(?:not|did|had|was|were|been)$/.test(list[at - 1]) || /^(?:had|did|heard|met|died)$/.test(list[at]) ? [] : fromPast(list[at]).map(v => [...list.slice(0, at), 'used to', v, ...list.slice(at + 1)].join(' '));
};
const LONG = '(?:(?:about|almost|over|more than|less than|at least) )?(?:\\d+|an?|half an|many|several|a few) (?:\\w+ )?(?:seconds?|minutes?|hours?|days?|nights?|weeks?|months?|years?|decades?|while|time)\\b';
const LASTS = 'wait|waited|waiting|sleep|slept|sleeping|work|worked|working|stay|stayed|staying|last|lasted|lasts|walk|walked|walking|talk|talked|talking|ski|skied|drive|drove|rest|rested|stood|sat|lived|studied|practiced|gone|home|here|there';
const EASY = 'easy|easier|hard|harder|difficult|nice|good|great|fun|impossible|dangerous|important|better|boring|expensive|cheap|lovely|wonderful';
/** The verb behind any form: "goes" and "went" are "go". */
const verbsOf = form => { const past = [...new Set([...fromPast(form), ...fromParticiple(form)])]; return past.length ? past : [(/s$/.test(form) && baseOf(form)) || form]; };
/** The person of the main clause: "after eating, she left" is about her, and an order about you. */
const doer = t => new RegExp(`\\b(${ONE})\\b`).exec(t)?.[1] ?? (new RegExp(`^(?:(?:please|always|never|do not) )?(?!(?:${HAS}|an?|no|some|every|there|nobody|everybody|somebody|people|children|before|after|while|i|what|who|where|when|why|how|which|is|are|was|were|do|does|did|have|has|can|could|will|would)\\b)\\w+`).test(t) ? 'you' : undefined);
const past = t => /\b(?:was|were|did|had|could|would)\b/.test(t) || t.split(' ').some(w => fromPast(w).length && !fromPast(w).includes(w));
/** "After eating, she left" -> "after she ate, she left". `made`: what goes after the link word. */
const clause = (links, made) => t => { const m = new RegExp(`\\b(${links}) (\\w+ing)\\b`).exec(t); if (!m) return []; const rest = t.slice(0, m.index) + t.slice(m.index + m[0].length).trimStart(), who = doer(rest); return who ? made(who, m[2], past(rest)).map(x => `${t.slice(0, m.index)}${m[1]} ${x}${t.slice(m.index + m[0].length)}`) : []; };
const POSSESSIVE = says('própri[oa]s?|meus?|minhas?|teus?|tuas?|seus?|suas?|nossos?|nossas?|del[ea]s?|vocês?');
const THINGS = 'keys?|phone|car|coat|bag|suitcase|house|dog|cat|money|tickets?|umbrella|boots?|skis?|jacket|hat|wallet|purse|plants?|lawyer|boss|results?|computer|door|window|passport|glasses|gloves?|helmet|bike|coffee|soup|homework|order|bill|change|medicine|luggage|baggage';
/** What goes without an article: more than one, or what nobody counts. */
const BARE = `${GAP}(?:${PLURAL}|(?:money|time|luck|hope|work|sugar|water|milk|bread|food|snow|power|experience|proof|permission|trust|confidence|energy|space|room|traffic|internet|electricity|gas|homework|advice|information|news|furniture|luggage|baggage|help|patience|shame|fear|faith|love|care|doubt)\\b)`;
const HE_SHE = says('[nd]?el[ea]s?');
const MYSELF = { i: 'myself', you: 'yourself', he: 'himself', she: 'herself', it: 'itself', we: 'ourselves', they: 'themselves' };
const REPLY = { answer: '', answers: 's', answered: 'ed', answering: 'ing' };
const replied = (verb, end) => ({ '': verb, s: sOf(verb), ed: pastOf(verb), ing: ingOf(verb) })[end];
const FUTURE = /\b(?:will|going to|can|could|would|want|wants|hope|hopes|may|might|should)\b/, WHOLE = `(?:${ONE}|${HAS}|an?|there|nobody|everybody|somebody|people|everything|nothing)\\b`;

/** A change as a function of the sentence. What it puts in the place of the piece it found may be a list: each one makes a sentence. */
const changed = (x, y) => { const found = new RegExp(x); return t => { if (typeof y === 'string') return [t.replace(found, y)]; const m = found.exec(t); return m ? [y(...m, m.index, t)].flat().map(piece => t.slice(0, m.index) + piece + t.slice(m.index + m[0].length)) : []; }; };

/** "It looks like it's going to rain" and "it seems that it's going to rain". Before a thing alone, "a good idea", there is no "that". */
const SEEMS = new RegExp(`\\bit (?:looks|seems|sounds) (?:like|that|as if|as though) (?=${WHOLE})`);
const seeming = t => {
  const m = SEEMS.exec(t);
  if (!m) return [];
  const rest = t.slice(m.index + m[0].length), ways = begins(rest.split(' '), 0) ? ['looks like', 'seems like', 'seems that', 'seems', 'looks as if', 'looks as though'] : /like $/.test(m[0]) ? ['looks like', 'seems like', 'seems'] : [];
  return ways.map(way => `${t.slice(0, m.index)}it ${way} ${rest}`);
};

/** "All I did was sneeze" is the only thing I did. "All he says is a lie" and "all she said was true" are everything. */
const NO_MORE = '.*? (?:is|was) (?!(?:not )?(?:true|false|wrong|right|new|old|here|there|fine|good|great|bad|gone|broken|expensive|cheap|mine|yours|hers|ours|theirs|important|interesting|funny|boring|delicious|beautiful|free|wet|cold|hot|ready|worth|lost|stolen|made|sold|bought|somewhere|about|in|on|at|for|from|a (?:lie|joke|mess|mystery|secret|surprise)|\\w+ed)\\b)';

/** What the Portuguese has; in which sentences ("whole": the expected answer is one sentence, "simple": of one clause); what is said, and what else it may be. */
const ROWS = [
  ['também', simple,
    ['^(.*) also (.+)$', '$1 $2 too'],
    ['^(.+) too$', '$1 also'], [`^(${ONE}) (?:(${HELPER}) )?(.+) too$`, (all, who, helper, rest) => (helper ? `${who} ${helper} also ${rest}` : /^(?:have|has|had|do|does|did) (?:not|been|\w+e[dn])\b/.test(rest) ? all : `${who} also ${rest}`)]],
  ['não', whole,
    [`\\b(do|does) not (\\w+)(?: ${SPAN}| )anymore$`, (all, helper, verb, rest = '') => `no longer ${helper === 'does' ? sOf(verb) : verb} ${rest}`.trim()],
    [`\\b(am|is|are|was|were|can|could|will) not ${SPAN}anymore$`, (all, helper, rest) => `${helper} no longer ${rest.trim()}`],
    [`\\b(am|is|are|was|were|can|could|will) no longer ${SPAN}$`, '$1 not $2 anymore'],
    [`(?<!\\b(?:am|is|are|was|were|can|could|will) )\\b(?!(?:am|is|are|was|were|can|could|will)\\b)(\\w+) no longer (\\w+)( ${SPAN})?$`, (all, who, verb, rest = '') => { const base = third(who) ? baseOf(verb) : verb; return base ? `${who} ${doFor(who)} not ${base}${rest} anymore` : all; }],
    [`^(\\w+(?: \\w+)?) (have|has|am|is|are) not ${SPAN}yet$`, (all, who, helper, rest) => `${who} still ${helper} not ${rest.trim()}`],
    [`^(\\w+(?: \\w+)?) still (have|has|am|is|are) not ${SPAN}$`, '$1 $2 not $3 yet'], // An order keeps its "yet" at the end: "don't thank me yet".
    [`(?<!(?<!\\b(?:i|you|we|they|these|those|people|children|kids|\\w+s) )\\bdo )\\bnot (?!yet\\b)${SPAN}yet$`, (all, rest) => (crosses(rest) ? all : `not yet ${rest.trim()}`)], [`\\bnot yet ${SPAN}$`, 'not $1 yet'],
    ['\\b(do|does|did) not have an? (?!(?:lot|few|little|bit)\\b)(?=\\w)', (all, helper) => `${{ do: 'have', does: 'has', did: 'had' }[helper]} no `]],
  ['talvez|quem sabe', always,
    [`^maybe (${WHO}) will (?!have\\b)(.+)$`, '$1 might $2'], [`^(${WHO}) (?:might|may) (?!(?:not )?have\\b)(.+)$`, 'maybe $1 will $2'],
    [`^maybe (${WHO}) (?:am|is|are) (?!not\\b)(.+)$`, '$1 might be $2'], [`^maybe (${WHO}) (?:am|is|are) not (.+)$`, '$1 might not be $2'],
    [`^maybe (${WHO}) (?:do|does) not (.+)$`, '$1 might not $2'],
    [`^(${WHO}) (?:might|may) (${STATE})\\b(.*)$`, (all, who, verb, rest) => `maybe ${who} ${withS(last(who), verb)}${rest}`],
    [`^(${WHO}) (?:might|may) not (${STATE}|have)\\b(?: (\\w+)(.*))?$`, (all, who, verb, next = '', rest = '') => (verb === 'have' && fromParticiple(next).length ? all : `maybe ${who} ${doFor(last(who))} not ${verb} ${next}${rest}`.trim())]],
  // "Talvez ela esteja doente" is now. "Talvez você se surpreenda", with no "estar" or "ser", is later.
  ['(?:talvez|quem sabe)(?= .+(?<!\\p{L})(?:est[eá]*|sej*|é|são)(?!\\p{L}))', always, [`^(${ONE}) (?:might|may) be (.+)$`, (all, who, rest) => `maybe ${who} ${beFor(who)} ${rest}`]],
  ['às vezes', simple,
    ['^(?!sometimes )(.+) sometimes(?= |$)(.*)$', 'sometimes $1$2'], ['^sometimes (.+)$', '$1 sometimes'],
    [`^sometimes (${ONE}) (?!(?:${HELPER})\\b)(.+)$`, '$1 sometimes $2'], [`^sometimes (${ONE}) (${HELPER}) (.+)$`, '$1 $2 sometimes $3']],
  ['geralmente|normalmente|costum*', always, [`^(${ONE})( am| is| are)? usually (.+)$`, 'usually $1$2 $3'], [`^usually (${ONE})( am| is| are)? (.+)$`, '$1$2 usually $3']],
  // "Sabe nadar" is to know how. "Saber se", to know whether, opens nothing.
  ['(?:sab*|sei) \\p{L}+(?:[aei]r|ôr)', always,
    [`(?<!\\b(?:so|not|nor|neither|who|what|how|to) )\\b(?!(?:so|not|nor|neither|who|what|how|to)\\b)(\\w+) can (?!(?:${ONE}|not|be|have)\\b)(?=\\w)`, (all, who) => `${who} ${withS(who, 'know')} how to `],
    [`^can (${ONE}) (?=\\w)`, (all, who) => `${doFor(who)} ${who} know how to `], [`^(?:do|does) (${ONE}) know how to (?=\\w)`, 'can $1 '],
    ['\\b(?:do|does) not know how to (?=\\w)', 'can not '], ['\\b(?!(?:to|not|even|never|and|you)\\b)(\\w+) knows? how to (?=\\w)', '$1 can ']],
  ['consig*|consegu*', always,
    ['(\\w+) can not (?!(?:be|have|help|very|even|possibly)\\b)(?=\\w)', (all, who) => `${who} ${beFor(who)} not able to `], ['(\\w+) could not (?!(?:be|have|help|very|even|possibly)\\b)(?=\\w)', (all, who) => `${who} ${wasFor(who)} not able to `],
    ['\\b(?:am|is|are) (not )?able to (?=\\w)', 'can $1'], ['\\b(?:was|were) not able to (?=\\w)', 'could not '], ['\\bcould not (?!(?:be|have|help|very|even|possibly)\\b)(?=\\w)', 'did not manage to '],
    ['\\b(?:was|were) able to (?=\\w)', 'managed to '], ['(\\w+) managed to (?=\\w)', (all, who) => `${who} ${wasFor(who)} able to `]],
  // "Anyone may vote" and "you may go" give permission, and "to whom it may concern" does not change.
  ['pod*|poss*|talvez', t => !/\b(?:whom it|(?:any|every)(?:\w+| \w+)) may\b|\byou may (?!be\b|have\b)/.test(t), ['\\bmight (?!as well\\b|not\\b)', 'could '], ['(?<=\\w )may (?!as well\\b|not\\b)', 'could '], ['(?<=\\w )may (?!as well\\b)', 'might ']],
  ['pod*|poss*|talvez', t => !/\bif\b.*\bhave\b/.test(t), ['\\bmight (?!as well\\b)', 'may ']],
  ['quer*|gostaria*', always, ['^would you like\\b', 'do you want'], ['^do you want\\b', 'would you like']],
  ['quer*', always, ['(\\w+) would like\\b', (all, who) => `${who} ${withS(who, 'want')}`]],
  ['queria*', always, ['\\b(i|we) want\\b', '$1 would like']],
  ['precis*|(?:ter|tenho|tem|têm|temos) (?:que|de)', t => !ASKED.test(t) && !/\b(?:do|does|did|will|would) (?:\w+ )?have to\b|\bnobody\b/.test(t),
    ['(\\w+) must (?!not\\b|have\\b|be \\w+ing\\b)(?=\\w)', (all, who) => `${who} ${withS(who, 'have')} to `], ['(?<!\\b(?:might|may|could|should|to) )(?:has|have) to (?=\\w)', 'must ']],
  // "Já" is "already" for what is done and "before" for what somebody has lived: "I have already eaten", "I have seen this movie before".
  ['já', whole,
    [`^(${WHO}) (have|has) (?!(?:not|never|already|ever)\\b)((?:\\w+ )+?)before$`, (all, who, have, rest) => [`${who} ${have} already ${rest}`.trim(), `${who} ${have} ${rest}already`, `${who} ${have} ${rest}`.trim()]],
    [`^(have|has) (${WHO}) ever (.+)$`, (all, have, who, rest) => [`${have} ${who} ${rest} before`, `${have} ${who} ever ${rest} before`]], [`^(have|has) (${WHO}) (?!(?:already|ever)\\b)(.+) before$`, '$1 $2 ever $3'],
    [`^(${WHO} (?:have|has) (?!(?:not|never|already|ever)\\b).+ (?:once|twice|(?:\\d+|many|several|a few) times))$`, '$1 before'], [`^(${WHO} (?:have|has) (?:been to|seen|met|heard|tried|visited) (?!.*\\b(?:once|twice|times|before|already|since|for|a lot)\\b).+)$`, '$1 before']],
  ['já', t => !/\b(?:ever|already|yet|not|never)\b/.test(t), ['^((?:\\w+ )?\\w+) (have|has|had) (?=(?:been|done|gone|seen|had|made|read|met|lost|bought|left|\\w+e[dn])\\b)', '$1 $2 already ']],
  ['já', always, ['(?<!\\b(?:will|would|could|should|might|may|must|to|not) )(?:have|has) already (?!been\\b)(\\w+)', (all, pp) => `already ${toPast(pp)}`],
    ['(?<!\\b(?:am|is|are|was|were|have|has|had|be|been|not) )\\b(?!(?:am|is|are|was|were|have|has|had|be|been|not)\\b)(\\w+) already (\\w+)', (all, who, past) => (toParticiple(past) ? `${who} ${withS(who, 'have')} already ${toParticiple(past)}` : all)]],
  ['já', always,
    [`\\balready ${TAIL}(?=$|(?:and|but|or|so|because|if|when|while|before|after|until)\\b)`, (all, rest) => (crosses(rest) ? all : `${rest.trim()} already${/ $/.test(rest) ? ' ' : ''}`)], [`^((?:am|is|are|was|were|have|has|had) ${WHO}) ${TAIL}already$`, (all, who, rest) => (crosses(rest) ? all : `${who} already ${rest.trim()}`)],
    [`(?<!^(?:am|is|are|was|were|have|has|had|do|does|did) )\\b(${WHO}) (?!(?:not|never|already)\\b)${TAIL}already$`, (all, who, rest) => (crosses(rest) ? all : [`${who} already ${rest.trim()}`, ...(helps(rest) ? [`${who} ${rest.trim().replace(' ', ' already ')}`] : [])])],
    // "We have sold them" already says that it is done, and "we sold them" does not.
    ['\\b(have|has|had) already (?=\\w)', '$1 ']],
  // "I only found one" and "I found only one".
  ['só|apenas|somente', always,
    [`(?<!^|\\b(?:the|an|my|your|his|her|our|their|if|not|${HELPER}|have|has|had) )\\bonly (?!(?:${HELPER}|${ONE}|have|has|had|do|does|did|if|when|then|after|because|until|just|an?|one|${HAS}|some|any|every|each|all|both|no|\\d+|for|in|on|at|to|with|by|from|about)\\b)(\\w+) (?!each other\\b|one another\\b)(?=\\w)`, '$1 only '],
    [`(${WHO}) (?!(?:${HELPER}|have|has|had|do|does|did|not|and|or|but)\\b)(\\w+) only (?=\\w)`, '$1 only $2 '],
    ['\\bfor (only|just) (?=(?:one|an?|\\d+)\\b)', '$1 for ']],
  ['tod[oa]s?|(?:nós|vocês|el[ea]s|[oa]s) (?:dois|duas)|amb[oa]s', always, [`\\b(we|you|they) (${FIRST}) (all|both)\\b`, '$1 $3 $2'], [`\\b(we|you|they) (all|both) (${FIRST})\\b`, '$1 $3 $2'],
    // "We both have a car" has the other "have", the one that keeps its place.
    ['\\b(we|you|they) (have|had) (all|both) (\\w+)', (all, who, have, each, next) => (isDone(next) ? `${who} ${each} ${have} ${next}` : all)], ['\\b(we|you|they) (all|both) (have|had) (\\w+)', (all, who, each, have, next) => (isDone(next) ? `${who} ${have} ${each} ${next}` : all)]],
  ['ainda', always, ['\\b(would|could|can|will|might|may) still (?!not\\b)(?=\\w)', 'still $1 '], ['\\bstill (would|could|can|will|might|may) (?!not\\b)(?=\\w)', '$1 still ']],
  ['daqui a', always, [`\\bin ${SPELL}(?!'|\\w| (?:from now|ago))`, fromNow], [`\\b${SPELL} from now\\b`, fromNow], [`\\bin ${SPELL}'s? time\\b`, fromNow]],
  ['^aí', always, ['^(?:and )?(?:then|so) (?!(?:much|many|far)\\b)(?=\\w)', () => ['then ', 'and then ', 'so ']]],
  ['assim(?! que)', simple, ['^it is (.+) (?:(?:this|that) way|like (?:this|that))$', 'this way is $1'], ['^(?:this|that) way is (.+)$', 'it is $1 this way']],
  ['dev*', always,
    ['(\\w+) should not (?!have\\b)(?=\\w)', (all, who) => `${who} ${beFor(who)} not supposed to `], ['\\b(?:am|is|are) not supposed to (?!have\\b)(?=\\w)', 'should not '],
    [`^((?:(?:what|which|who|where|when|why|how)\\b(?: \\w+)? )?)should (${ONE}) (?!(?:not|have)\\b)(?=\\w)`, (all, wh, who) => `${wh}${beFor(who)} ${who} supposed to `],
    [`^((?:(?:what|which|who|where|when|why|how)\\b(?: \\w+)? )?)(?:am|is|are) (${ONE}) supposed to (?!have\\b)(?=\\w)`, '$1should $2 ']],
  ['(?:tem|há|tinha|havia) (?:alguém|ninguém)', whole,
    [`^there (is|was) (somebody|nobody) ${PLACED}`, '$2 $1 '], [`^(somebody|nobody) (is|was) ${PLACED}`, 'there $2 $1 '],
    [`^(is|was) there (anybody|somebody) ${PLACED}`, '$1 $2 '], [`^(is|was) (anybody|somebody) ${PLACED}`, '$1 there $2 ']],
  // "And neither does she", "nor does she", "and she doesn't either". "And so do I", "and I do too".
  ['também|nem', always,
    [`\\b(?:and neither|and nor|nor|neither) (${AUX}) (${WHO}|\\w+)$`, (all, aux, who) => [`and ${who} ${aux} not either`, `and neither ${aux} ${who}`, `nor ${aux} ${who}`, `neither ${aux} ${who}`]],
    [`(?<=\\w )(?:and|but) (${WHO}|\\w+) (${AUX}) not either$`, (all, who, aux) => [`and neither ${aux} ${who}`, `nor ${aux} ${who}`]], [`^(${WHO}|\\w+) (${AUX}) not either$`, 'neither $2 $1'], [`^neither (${AUX}) (${WHO}|\\w+)$`, '$2 $1 not either'],
    [`\\bso (${AUX}) (${WHO}|\\w+)$`, '$2 $1 too'], [`(?<=^|\\band )(${WHO}|\\w+) (${AUX}) too$`, 'so $2 $1'],
    [`^(?:neither (?:${AUX}) i|i (?:${AUX}) not either)$`, 'me neither'], [`^(?:so (?:${AUX}) i|i (?:${AUX}) too)$`, 'me too'],
    ['^me neither$', () => ['neither do i', 'i do not either', 'neither am i', 'i am not either']], ['^me too$', () => ['so do i', 'i do too', 'so am i', 'i am too']]],
  ['muito', whole, [`^(${ONE}) really (${FOND})(s|es|d|ed)? ((?:(?!(?:in|on|at|with|from|for|when|and|but)\\b)[\\w']+(?: |$)){1,4})$`, '$1 $2$3 $4 a lot'], [`^(${ONE}) ((?:${FOND})(?:s|es|d|ed)?) (.+) a lot$`, '$1 really $2 $3']],
  ['muito|muita|bem|realmente', always, ['(?<!\\b(?:not|never|neither)\\b.*)\\bvery (?!(?:much|best|first|last|end|same|few|little|well|own|possible|likely)\\b)(?=\\w)', 'really '],
    ['\\b(am|is|are|was|were|be|been|looks?|looked|feels?|felt|seems?|seemed|sounds?|sounded|gets?|got|getting|an?)( not)? really (?=(?:good|bad|nice|funny|tired|cold|hot|big|small|hard|easy|happy|sad|old|important|interesting|expensive|cheap|busy|late|early|fast|slow|loud|quiet|strange|simple|kind|polite|smart|pretty|close|far|long|short|high|low|strong|weak|rich|poor|sick|hungry|angry|nervous|worried|proud|careful|useful|different|difficult|dangerous|beautiful|popular|rude|scared|excited|surprised|bored|boring|exciting|surprising|disappointed|thirsty|sleepy|warm|dark|heavy|light|young|sure|afraid|sorry|glad|well)\\b)', '$1$2 very ']],
  ['alguns|algumas|uns|umas|pouc[oa]s', always, ...['some', 'a few', 'several'].map(x => [`(?<!\\b(?:only|in|just) )\\b(?:some|a few|several) (?=${GAP}${PLURAL})`, `${x} `])],
  ['muit[oa]s?', always, [`(?<!\\bnot )\\ba lot of (?=${GAP}${PLURAL})`, 'many '], [`\\bnot (.*)\\ba lot of (?=${GAP}${PLURAL})`, 'not $1many '], [`(?<!\\b(?:how|so|too|as|very|not|${HAS}) )\\bmany (?=${GAP}${PLURAL})`, 'a lot of '], [`\\bnot many (?=${GAP}${PLURAL})`, 'not a lot of ']],
  // "Much" goes with "not" and with a question. "She makes much money, but she doesn't work" is not English.
  ['muit[oa]', always, [`${NEGATED}a lot of (?!${GAP}${PLURAL})(?=\\w)`, '$1much '], [`${NEGATED}a lot(?=$| (?:before|after|in|on|at|about|with|these|when|because|if)\\b)`, '$1much'],
    [`${NEGATED}much(?=$| (?:before|after|in|on|at|about|with|these|when|because|if)\\b)`, '$1a lot'], [`${NEGATED}much (?!(?:more|less|better|worse|of|to|too|before|after|in|on|at|about|with|these|when|because|if|(?!water|paper|butter|power|weather)\\w+er)\\b)(?=\\w)`, '$1a lot of ']],
  ['cidade*', always, ['\\b(in|to|into|around|out of) town\\b', '$1 the town']],
  ['fila*', always, ['\\bin line\\b', 'in the line']],
  ['', always,
    ['^whose (\\w+) (is|are) (this|that|these|those)$', 'whose $2 $3 $1'], ['^whose (is|are) (this|that|these|those) (\\w+)$', 'whose $3 $1 $2'],
    pieces,
    // "He's 22 and he's hungry": the second "he's" may go. After "not" the sentence would change: "you can't park here, but you can park there".
    [`^((?:\\w+ )??(${ONE}) (${HELPER}) (?:(?!(?:no|not|never|nobody|nothing|and|but|or)\\b)[\\w'-]+ )+)(and|but|or) \\2 \\3 (?=\\w)`, '$1$4 '],
    [`^((${ONE}) (have|has|had) (?=(?:an?|the|\\d+)\\b)(?:(?!(?:no|not|never|nobody|nothing|and|but|or)\\b)[\\w'-]+ )+)(and|but|or) \\2 \\3 (?=(?:an?|the|\\d+)\\b)`, '$1$4 ']],
  // One past in Portuguese, two in English.
  [lost, t => !/\b(?:yet|ever|since|lately|so far)\b/.test(t),
    [`${MODAL}(\\w+) (?:have|has) (${HOW})?been to (?=\\w)`, '$1 $2went to '],
    [`${MODAL}(\\w+) (have|has) (not )?(${HOW})?been (?!to\\b|\\w+ing\\b)(?=\\w)`, (all, who, have, not = '', how = '') => `${who} ${have === 'has' || who === 'i' ? 'was' : 'were'} ${not}${how}`],
    // "He's said to know" and "she's gone" are not "he said" and "she went".
    [`${MODAL}(\\w+) (?:have|has) (${HOW})?(?!not\\b|been\\b|said (?:to|that)\\b|(?:gone|done)$)(\\w+)`, (all, who, how = '', pp) => (fromParticiple(pp).length ? `${who} ${how}${toPast(pp)}` : all)],
    [`${MODAL}(\\w+) (?:have|has) not (?!been\\b)(\\w+)`, (all, who, pp) => fromParticiple(pp).map(v => `${who} did not ${v}`)], askedPast],
  ['foi|fui|fomos|foram', always,
    [`\\b(?:was|were) (${GOT})\\b`, 'got $1'], [`\\b(?!(?:have|has|had|not)\\b)(\\w+) got (${GOT})\\b`, (all, who, pp) => `${who} ${wasFor(who)} ${pp}`],
    [`\\b(?:was|were) not (${GOT})\\b`, 'did not get $1'], [`(\\w+) did not get (${GOT})\\b`, (all, who, pp) => `${who} ${wasFor(who)} not ${pp}`],
    [`^(?:was|were) (${WHO}|\\w+) (${GOT})\\b`, 'did $1 get $2'], [`^did (${WHO}|\\w+) get (${GOT})\\b`, (all, who, pp) => `${wasFor(last(who))} ${who} ${pp}`]],
  // Not after a verb that takes the time as its thing: "we spent the whole night", "it took me all day".
  ['tod[oa]|inteir[oa]', always, ['(?<!\\bfor )\\b(?:all|the whole|the entire) (day|night|morning|afternoon|evening|week|weekend|month|year|summer|winter|season)\\b(?: long\\b)?',
    (all, unit, at, s) => (/\b(?:spen(?:d|ds|t|ding)|wast(?:e|es|ed|ing)|tak(?:e|es|en|ing)|took|los(?:e|es|t|ing)) (?:\w+ )?$/.test(s.slice(0, at)) ? all : `for the whole ${unit}`)]],
  ['', always, [`\\b(there|\\w+) used to be\\b`, (all, who) => (who === 'there' ? ['there was', 'there were'] : `${who} ${wasFor(who)}`)],
    [`(?<!\\b(?:am|is|are|was|were|be|been|get|gets|got|getting|not) )\\bused to (?!be\\b)(\\w+)`, (all, verb) => pastOf(verb)], [`(?<!\\b(?:am|is|are|was|were|be|been|get|gets|got|getting|not) )\\bused to (?!(?:${STILL})\\b)(?=\\w)`, 'would '],
    ['\\bdid (\\w+(?: \\w+)?) use to\\b', 'did $1']],
  [IMPERFECT, t => !TIME.test(t) && simple(t, true), usedTo],
  ['era|eram', t => !TIME.test(t) && simple(t, true), ['^(i|you|he|she|we|they) (?:was|were) (?!not\\b|\\w+ing\\b|born\\b|\\d)(?=\\w)', '$1 used to be ']],
  ['(?:ia|iam|íamos|iria|iriam|iríamos) \\p{L}+r|\\p{L}{2,}ri(?:a|am|amos)', t => REPORTS.test(t) && !/\bif\b/.test(t),
    ['(\\w+) would (not )?(?!(?:like|have|rather|mind|be able|not)\\b)(?=\\w)', (all, who, not = '') => `${who} ${wasFor(who)} ${not}going to `], [`(\\w+) (?:was|were) (not )?going to (?!(?:${HAS}|an?)\\b)(?=\\w)`, '$1 would $2']],
  // "I have no money", "he does not have friends"; "to have breakfast" is another "have".
  ['(?:não|nem) (?:\\p{L}+ )?(?:tenho|tem|têm|temos|tinha|tinham|tínhamos|tive|teve|tiveram)(?! (?:que|de)(?!\\p{L}))|sem|nenhum*', always,
    [`\\b(do|does|did) not have (?!(?:to|as|so|too|${HAS}|me|you|him|us|them|much|many|enough|any|an?|some|more|one|anything|anybody|it|lunch|dinner|breakfast|\\d+)\\b)(?=\\w)`, (all, helper) => `${{ do: 'have', does: 'has', did: 'had' }[helper]} no `],
    [`(\\w+) (have|has|had) no (?=${BARE})`, (all, who, helper) => `${who} ${{ have: 'do', has: 'does', had: 'did' }[helper]} not have `]],
  ['quanto*', whole, ['^how much (is|are|was|were) (?!(?:left|there|of)\\b)(.+)$', (all, be, rest) => `how much ${{ is: 'does', are: 'do' }[be] ?? 'did'} ${rest} cost`],
    ['^how much (do|does|did) (.+) cost$', (all, helper, rest) => `how much ${helper === 'did' ? (agrees('are', rest.split(' ').at(-1)) ? 'were' : 'was') : helper === 'do' ? 'are' : 'is'} ${rest}`]],
  // "I haven't seen him for ten years" and "in ten years". Without the "not", "in ten years" is the future.
  ['há|faz', t => /\b(?:have|has|had) not\b|\b(?:nobody|never)\b/.test(t), [`\\bfor (?=${LONG}|(?:ages|days|weeks|months|years)$)`, 'in '], [`\\bin (?=${LONG}|(?:ages|days|weeks|months|years)$)`, 'for ']],
  ['', t => !NOT.test(t), [`(?<=\\w )for (?=${LONG})`, ''], [`(?<=(?<!\\b(?:the|these|those|my|your|his|her|its|our|their) )\\b(?:${LASTS}) )(?=${LONG}(?! (?:ago|earlier|later|from)\\b))`, 'for ']],
  ['', simple, [`^it is (not |never |always )?((?:so|very|really|much|pretty|quite) )?(${EASY})( for \\w+)? to (?!(?:be|meet|have)\\b)(\\w+)( .+)?$`, (all, not = '', very = '', adj, whom = '', verb, rest = '') => [`${ingOf(verb)}${rest} is ${not}${very}${adj}${whom}`, `it is ${not}${very}${adj} ${ingOf(verb)}${rest}`]],
    [`^(\\w+ing)( .+)? is (not |never |always )?((?:so|very|really|much|pretty|quite) )?(${EASY})$`, (all, ing, rest = '', not = '', very = '', adj) => (fromIng(ing).length ? fromIng(ing).map(v => `it is ${not}${very}${adj} to ${v}${rest}`) : all)]],
  ['(?:antes|depois) de (?:se )?\\p{L}+[aeio]r(?:-se)?', always,
    [`\\b(before|after) (?:${ONE}) (?:(?:have|has|had) )?(?!(?:am|is|are|was|were|do|does|did|can|could|will|would|not|have|has|had)\\b)(\\w+)`, (all, link, verb) => verbsOf(verb).map(v => `${link} ${ingOf(v)}`)],
    clause('before|after', (who, ing, then) => fromIng(ing).map(v => `${who} ${then ? pastOf(v) : withS(who, v)}`))],
  ['enquanto|ao(?! passo)', always,
    [`\\bwhile (?:${ONE}) (?:am|is|are|was|were) (?=\\w+ing\\b)`, 'while '], [`\\bwhile (${ONE}) (am|is|are|was|were) (\\w+ing)\\b`, (all, who, be, ing) => (fromIng(ing).length ? fromIng(ing).map(v => `while ${who} ${/^was|^were/.test(be) ? pastOf(v) : withS(who, v)}`) : all)],
    [`\\bwhile (${ONE}) (?!(?:am|is|are|was|were|have|has|had|can|could|will|would|do|does|did)\\b)(\\w+)`, (all, who, verb) => verbsOf(verb).map(v => `while ${who} ${fromPast(verb).length ? wasFor(who) : beFor(who)} ${ingOf(v)}`)],
    clause('while', (who, ing, then) => [`${who} ${then ? wasFor(who) : beFor(who)} ${ing}`]), [`\\bwhile (?=${WHOLE})(?!(?:[\\w']+ ){1,3}(?:(?:am|is|are|was|were) (?!\\w+ing\\b)|(?:has|have|had|(?:${STATE}|${FOND}|cost|own|earn)s?)\\b))`, 'as ']],
  ['(?:a|com|para|pra|de|por|em) quem', whole, ['^who (do|does|did|is|are|was|were|can|could|should|will|would|have|has|had) (.+) (to|with|for|from|about|at)$', (all, helper, rest, word) => (word === 'to' ? ['to', 'with'] : [word]).map(w => `${w} whom ${helper} ${rest}`)]],
  ['qual|quais|que', always, ['^((?:in|on|at|from|to|for|with) )?which (?!(?:one|ones|of|way|is|are|was|were|do|does|did|should|would|can|will)\\b)(?=\\w)', '$1what '],
    ['\\bwhat (?=(?:color|size|day|page|door|room|team|movie|film|book|trail|run|country|state|city|language|bus|train|station|floor|song|word|month|year|side|street|school|class|unit|number)\\b)', 'which ']],
  ['viv[eoia]* *ndo|fic[ao]* *ndo|sempre', always, ['(\\w+) (?:am|is|are) (?:always|constantly|forever) (\\w+ing)\\b', (all, who, ing) => `${who} ${withS(who, 'keep')} ${ing}`]],
  ['viv[eoia]* *ndo', always, ['(\\w+) keeps? (?:on )?(\\w+ing)\\b', (all, who, ing) => `${who} ${beFor(who)} always ${ing}`]],
  ['tudo (?:o )?que', always, [`\\beverything (?:that )?(?=(?:${ONE}|${HAS})\\b)`, 'all '], [`^all (?:that )?(?=(?:${ONE})\\b)(?!${NO_MORE})`, 'everything '], [`^all (?:that )?(?=(?:${ONE})\\b)(?=${NO_MORE})`, 'the only thing ']],
  [from => !POSSESSIVE.test(from), always, [`(?<!\\b(?:ow|giv|lend|bring|send|buy|show|pay|offer)(?:e|es|ed|s|ing)? |\\b(?:gave|lent|brought|sent|bought|paid|got) )\\b(?!(?<=with )\\w+ \\w+ on\\b)(?:my|your|his|her|its|our|their) (?=(?:(?!own\\b)\\w+ )?(?:${THINGS})\\b)`, 'the ']],
  ['consig*|consegu*', always, ['(\\w+) will not (?!(?:be|have)\\b)(?=\\w)', all => [all.replace('will not', 'can not'), all.replace('will not', 'will not be able to')]]],
  ['deve|devem|devo|devemos', always, ['\\bshould (?!(?:not|have|be able)\\b)(?=\\w)', 'must ']],
  // "Deve ser o tio" is a guess, and "should" gives advice.
  ['(?:deve|devem|devo|devemos)(?! (?:estar|ser (?:[oa]s?|uma?|meu|minha|seu|sua))(?!\\p{L}))', always, ['\\bmust (?!(?:not|have)\\b)(?=\\w)', 'should ']],
  ['deve* (?:ser|estar|ter)|só pode*', always, ['(\\w+) must (?=(?:be|have)\\b)', (all, who) => `${who} ${withS(who, 'have')} to `]],
  ['(?<!(?:me|te|lhe|nos|lhes) )(?:diss*|diz|dizem|dizia*) que', always, [`\\bsaid (?=(?:that )?${WHOLE})`, 'told me '], [`\\bsays (?=(?:that )?${WHOLE})`, 'tells me ']],
  ['alguns|algumas', always, ...['some', 'a few', 'several'].map(x => [`(?<!\\b(?:only|in|just) )\\b(?:some|a few|several) of (?=(?:us|you|them|${HAS})\\b)`, `${x} of `])],
  ['(?<!muito )bem', t => !NOT.test(t), ['\\b(?:very|really|pretty|quite) (?!much\\b)(?=\\w)', () => ['very ', 'pretty ', 'quite ']]],
  ['pare[cç]*', always, seeming, [`\\bit seems (?!that (?:${ONE}|${HAS})\\b)(?=${WHOLE})`, 'it looks like ']],
  ['sum*|desaparec*', always, ['(\\w+) (?:is|are) gone\\b', (all, who) => [`${who} disappeared`, `${who} ${withS(who, 'have')} disappeared`]], ['(\\w+) (?:have |has )?(?:disappeared|vanished)\\b', (all, who) => `${who} ${beFor(who)} gone`]],
  // "The bear took the sandwich and it left": Portuguese has no "ele" there.
  [from => !HE_SHE.test(from), always, [`^((?:${HAS}|an?) (?:(?!(?:and|but|or|that|who|which|when|if)\\b)[\\w']+ ){1,8}?(?:and|but|or)(?: then)?) (?:he|she|it|they) (?=\\w)`, '$1 '],
    [`^(${PLURAL} (?:(?!(?:and|but|or|that|who|which|when|if)\\b)[\\w']+ ){1,8}?(?:and|but|or)(?: then)?) they (?=\\w)`, '$1 ']],
  ['', always, [`\\b(if|wish|wishes|wished|as if|as though|like) (i|he|she|it|(?:${HAS}) \\w+) were\\b`, (all, link, who) => (who === 'i' || third(who.split(' ').at(-1)) ? `${link} ${who} was` : all)]],
  ['sem', always, ['\\bwithout (?:an?|any) (?=\\w)', 'with no '], ['\\bwith no (?=\\w)', 'without any '], [`\\bwith no (?=${BARE})`, 'without '], [`\\bwithout (?!(?:${HAS}|an?|any|me|you|him|her|it|us|them|nothing|anything|anybody|even|what|\\w+ing)\\b)(?=\\w)`, 'with no ']],
  ['import*', always, ['^would you mind if (i|we) (\\w+)', (all, who, verb) => (fromPast(verb).length ? fromPast(verb).map(v => `do you mind if ${who} ${v}`) : all)], ['^do you mind if (i|we) (\\w+)', (all, who, verb) => `would you mind if ${who} ${pastOf(verb)}`], ['^would you mind (?=\\w+ing\\b|not\\b)', 'do you mind '], ['^do you mind (?=\\w+ing\\b)', 'would you mind ']],
  ['grat[oa]*|agradec*', always, ['\\bbe (?:very |so )?grateful if\\b', 'appreciate it if'], ['\\bappreciate it if\\b', 'be grateful if']],
  ['final', always, ['\\bthe ending\\b', 'the end']],
  ['professor*', always, ['\\bprofessor(s?)\\b', 'teacher$1']],
  ['respond*', always, [`\\b(answer|answers|answered|answering) (?=(?:${HAS}|me|you|him|us|them|it|an?|nobody|no|every)\\b)(?!(?:the|my|your) (?:phone|door|call|telephone)\\b)`, (all, verb) => ['reply', 'respond'].map(v => `${replied(v, REPLY[verb])} to `)],
    ['\\b(reply|replies|replied|replying|respond|responds|responded|responding) to (?=\\w)', (all, verb) => `${replied('answer', /ing$/.test(verb) ? 'ing' : /ed$/.test(verb) ? 'ed' : /s$/.test(verb) ? 's' : '')} `]],
  ['divert*|divirt*', always, ['^have fun\\b', 'enjoy yourself'], [`\\b(${ONE}) (have|has|had) fun\\b`, (all, who, have) => `${who} ${have === 'had' ? 'enjoyed' : withS(who, 'enjoy')} ${MYSELF[who]}`]],
  ['embora', always, [`\\b(better|must|to|us|can|will|should|could|may) leave\\b(?! (?:${HAS}|an?|it|home|work|town|here|me|you|him|her|us|them)\\b)`, '$1 go'], ['\\b(am|is|are) leaving$', '$1 going']],
  ['um dia|algum dia', always, ['\\bsomeday\\b', 'one day']],
  ['um dia|algum dia', t => FUTURE.test(t), ['\\bone day\\b', 'someday']],
  ['alto', always, ["\\b((?:breath|talk|speak|spoke|sing|sang|snor|laugh|yell|cr[iy]|play|shout|sneez|scream|read)\\w*(?: [\\w']+){0,3}?) loud(?=$| (?:and|but|that|when|in|at)\\b)", '$1 loudly'], ['(?<!\\b(?:more|most) )\\bloudly(?=$| (?:and|but|that|when|in|at)\\b)', 'loud']],
  ['acordad*', always, [`\\b(am|is|are|was|were|be|been|still|already|${ONE}) awake\\b`, '$1 up']],
  // "Not because", "only because", "it is because": there the reason is the news, and "as" and "since" do not give one.
  ['porque|já que|visto que', t => !/\b(?:not|only|just|simply|partly|mainly|is|was) because\b/.test(t), [`(?<=\\w )(because|since|as) (?=${WHOLE})`, () => ['because ', 'since ', 'as ']]],
  ['como', always, [`^(because|since|as) (?=${WHOLE})`, () => ['because ', 'since ', 'as ']]],
  ['tant*', t => !/\bso (?:much|many)\b.*\bthat\b/.test(t), ['\\bso (much|many)\\b(?! as\\b)', (all, much) => [`this ${much}`, `that ${much}`]]],
  ['tod[oa]s [oa]s', always, [`\\ball the (?=${GAP}${PLURAL})`, 'all '], [`\\ball (?!(?:${HAS}|of|right)\\b)(?=${GAP}${PLURAL})`, 'all the ']],
  ['caf(?:é|és|ezinho*)', always, ['\\ba coffee\\b(?! (?:maker|machine|shop|cup|mug|table|break|pot)\\b)', () => ['a cup of coffee', 'some coffee']], ['\\b(?:a cup of|some) coffee\\b(?! (?:maker|machine|shop|cup|mug|table|break|pot)\\b)', 'a coffee'], ['\\b(\\d+) coffees\\b', '$1 cups of coffee'], ['\\b(\\d+) cups of coffee\\b', '$1 coffees']],
].map(([said, when, ...changes]) => ({ said: typeof said === 'function' ? { test: said } : said instanceof RegExp ? said : said ? says(said) : /^/, when, changes: changes.map(c => (typeof c === 'function' ? c : changed(...c))) }));

/** How many sentences are worth the look, besides those whose new words are all in the answer. */
const MOST = 64;
/** Every sentence that the expected one gives, itself first. @param {string} t one of its readings @param {string} from the Portuguese @param {string} target the way it is written @param {Set<string>} mine the words of the answer */
export function rewrites(t, from, target, mine = new Set()) {
  const one = !/[.!?;:]["”]?\s+\S/.test(target), all = new Set([t]);
  for (const { when, changes } of ROWS.filter(row => row.said.test(from))) for (const change of changes) for (const s of [...all]) {
    if (!when(s, one)) continue;
    for (const next of change(s)) if (all.size < MOST || (all.size < 4 * MOST && next.split(' ').every(w => mine.has(w) || t.includes(w)))) all.add(next);
  }
  return [...all];
}
