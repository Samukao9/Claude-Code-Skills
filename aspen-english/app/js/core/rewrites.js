// What else an expected sentence may be, when the Portuguese has the word that lets it: "She likes soup a lot" for "She really likes soup".
// Only the expected sentence is rewritten, never the answer, so that a rule cannot make a wrong sentence right. Works on readings of core/check.js. Pure functions, no DOM.
import { sOf, ingOf } from './tenses.js';
import { says, formsOf } from './families.js';
import { third } from './agree.js';

const ONE = 'i|you|he|she|it|we|they', HELPER = 'am|is|are|was|were|can|could|will|would|should|must|might|may', HAS = 'the|my|your|his|her|its|our|their|this|that|these|those';
const PLURAL = "(?!(?:news|\\w+ics)\\b)(?:[a-z']+[^sui']s|people|children|men|women|feet|teeth|mice|geese|police)\\b", GAP = "(?:(?!(?:of|for|in|on|at|to|with|from|and|or|that)\\b)[a-z']+ )?";
/** The words left in the clause. */
const SPAN = "((?:(?!(?:and|but|or|because|so|if|when|while|that|who)\\b)[\\w'-]+(?: |$))+)";
/** Where a clause ends. */
const END = '(?=$| (?:and|but|or|before|after|when|because|if|then|please)\\b)';

const beFor = who => (who === 'i' ? 'am' : third(who) ? 'is' : 'are'), wasFor = who => (who === 'i' || third(who) ? 'was' : 'were');
const doFor = who => (third(who) ? 'does' : 'do'), withS = (who, verb) => (third(who) ? sOf(verb) : verb);
const baseOf = verb => [verb.slice(0, -1), verb.slice(0, -2), verb.replace(/ies$/, 'y')].find(b => sOf(b) === verb);

/** Participles that are not the past: "she has already eaten", "she already ate". */
const PAST = Object.fromEntries(('eaten ate gone went seen saw done did written wrote spoken spoke taken took begun began forgotten forgot chosen chose broken broke fallen fell given gave known knew driven drove become became come came ' +
  'run ran drunk drank sung sang stolen stole woken woke worn wore torn tore frozen froze shown showed grown grew thrown threw flown flew drawn drew hidden hid ridden rode risen rose ' +
  'gotten got bitten bit blown blew shaken shook mistaken mistook undertaken undertook forgiven forgave forbidden forbade beaten beat overcome overcame sworn swore rung rang swum swam arisen arose withdrawn withdrew undone undid proven proved lain lay').match(/\w+ \w+/g).map(p => p.split(' ')));
const PARTICIPLE = Object.fromEntries(Object.entries(PAST).map(([pp, p]) => [p, pp]));

/** Verbs whose piece goes before or after the object: "turn on the light", "turn the light on". */
const IRREGULAR = Object.fromEntries('take~took~taken throw~threw~thrown give~gave~given bring~brought~brought hang~hung~hung write~wrote~written tear~tore~torn wake~woke~woken wear~wore~worn blow~blew~blown break~broke~broken make~made~made eat~ate~eaten drink~drank~drunk send~sent~sent hold~held~held leave~left~left pay~paid~paid find~found~found sell~sold~sold win~won~won think~thought~thought lay~laid~laid light~lit~lit beat~beat~beaten put~put~put cut~cut~cut set~set~set shut~shut~shut let~let~let'
  .split(' ').map(v => [v.split('~')[0], v]));
const SEPARABLE = {
  on: 'turn switch put try', in: 'turn hand fill let plug bring trade', over: 'take hand knock', off: 'turn switch put take call cross cut drop pay send shut show wipe wash kick lay rip write finish',
  up: 'turn pick give bring clean fill hang look set tear cut use wake blow break make eat drink lock mix hold warm heat tie back sum mess light open pull roll call wrap', down: 'turn put take write tear cut shut blow knock close break let burn calm pull track slow',
  out: 'put take pick throw bring clean fill try cut cross figure hand point wear work blow knock let send sort leave kick burn carry check find rule sell spell write print', away: 'put take throw give blow wash send scare file clear', back: 'put take give bring call pay send hold win',
};
const PAIRS = new Set(Object.entries(SEPARABLE).flatMap(([piece, verbs]) => verbs.split(' ').flatMap(v => formsOf(IRREGULAR[v] ?? `${v}~`)).map(form => `${form} ${piece}`)));
const PIECE = `(${Object.keys(SEPARABLE).join('|')})`;
/** "The light", "his old coat", "a hat": no word that opens something else, as in "take off an hour late" and "put on my glasses to read". */
const OBJECT = `((?:${HAS}|an?|some)(?: (?!(?:${Object.keys(SEPARABLE).join('|')}|${HAS}|an?|some|to|for|of|at|with|from|by|and|or|but|as|yet|too|late|early|again|now|today|tomorrow|tonight|yesterday|before|after|who|when|lot|little|bit|(?:hour|minute|day|week|month|year)s?)\\b)[\\w'-]+){1,3})`;

const always = () => true, whole = (t, one) => one, simple = (t, one) => one && !/\b(?:and|but|or|because|when|if|who|that|while|before|after|until)\b/.test(t);
const MAIN = '(?!(?:not|have|be)\\b)', STATE = 'know|want|like|need|think|believe|understand|remember|love|hate|agree|feel|live|work|see|hear|prefer|mean', FOND = 'like|love|enjoy|miss|need|want|hate';
const NEGATED = "((?:\\b(?:not|never|nobody)|^(?:is|are|was|were|do|does|did|have|has|can|will|would)) (?:(?!(?:and|but|or|so|because|how|too|as|very)\\b)[\\w']+ ){0,6}?)";
const ASKED = /^(?:am|is|are|was|were|do|does|did|have|has|had|can|could|will|would|should)\b/;

/** What the Portuguese has; in which sentences ("whole": the expected answer is one sentence, "simple": of one clause); what is said, and what else it may be. */
const ROWS = [
  ['também', simple,
    ['^(.*) also (.+)$', '$1 $2 too'],
    [`^(${ONE}) (?:(${HELPER}) )?(.+) too$`, (all, who, helper, rest) => (helper ? `${who} ${helper} also ${rest}` : /^(?:have|has|had|do|does|did) (?:not|been|\w+e[dn])\b/.test(rest) ? all : `${who} also ${rest}`)]],
  ['não', whole,
    [`\\b(do|does) not (\\w+)(?: ${SPAN}| )anymore$`, (all, helper, verb, rest = '') => `no longer ${helper === 'does' ? sOf(verb) : verb} ${rest}`.trim()],
    [`\\b(am|is|are|was|were|can|could|will) not ${SPAN}anymore$`, (all, helper, rest) => `${helper} no longer ${rest.trim()}`],
    [`\\b(am|is|are|was|were|can|could|will) no longer ${SPAN}$`, '$1 not $2 anymore'],
    [`(?<!\\b(?:am|is|are|was|were|can|could|will) )\\b(?!(?:am|is|are|was|were|can|could|will)\\b)(\\w+) no longer (\\w+)( ${SPAN})?$`, (all, who, verb, rest = '') => { const base = third(who) ? baseOf(verb) : verb; return base ? `${who} ${doFor(who)} not ${base}${rest} anymore` : all; }],
    [`^(\\w+(?: \\w+)?) (have|has|am|is|are) not ${SPAN}yet$`, (all, who, helper, rest) => `${who} still ${helper} not ${rest.trim()}`],
    [`^(\\w+(?: \\w+)?) still (have|has|am|is|are) not ${SPAN}$`, '$1 $2 not $3 yet'],
    ['\\b(do|does|did) not have an? (?!(?:lot|few|little|bit)\\b)(?=\\w)', (all, helper) => `${{ do: 'have', does: 'has', did: 'had' }[helper]} no `]],
  ['talvez|quem sabe', always,
    [`^maybe (${ONE}) will (?!have\\b)(.+)$`, '$1 might $2'], [`^(${ONE}) (?:might|may) (?!have\\b)(.+)$`, 'maybe $1 will $2'],
    [`^maybe (${ONE}) (?:am|is|are) (?!not\\b)(.+)$`, '$1 might be $2'], [`^maybe (${ONE}) (?:am|is|are) not (.+)$`, '$1 might not be $2'],
    [`^(${ONE}) (?:might|may) (${STATE})\\b(.*)$`, (all, who, verb, rest) => `maybe ${who} ${withS(who, verb)}${rest}`]],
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
  ['já', t => !/\b(?:ever|already|yet|not|never)\b/.test(t), ['^((?:\\w+ )?\\w+) (have|has|had) (?=(?:been|done|gone|seen|had|made|read|met|lost|bought|left|\\w+e[dn])\\b)', '$1 $2 already ']],
  ['já', always, ['(?<!\\b(?:will|would|could|should|might|may|must|to|not) )(?:have|has) already (?!been\\b)(\\w+)', (all, pp) => `already ${PAST[pp] ?? pp}`],
    ['(?<!\\b(?:am|is|are|was|were|have|has|had|be|been|not) )\\b(?!(?:am|is|are|was|were|have|has|had|be|been|not)\\b)(\\w+) already (?=(\\w+))(?:\\w+ed\\b|(?:left|told|met|bought|made|lost|had|said|paid|read|found|sent|sold|heard|put|got)\\b|\\w+\\b)', (all, who, past) => (/ed$/.test(past) || /^(?:left|told|met|bought|made|lost|had|said|paid|read|found|sent|sold|heard|put)$/.test(past) || PARTICIPLE[past] ? `${who} ${withS(who, 'have')} already ${PARTICIPLE[past] ?? past}` : all)]],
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
    [`\\b(\\w+) ${PIECE} ${OBJECT}${END}`, (all, verb, piece, object) => (PAIRS.has(`${verb} ${piece}`) ? `${verb} ${object} ${piece}` : all)],
    [`\\b(\\w+) ${OBJECT} ${PIECE}${END}`, (all, verb, object, piece) => (PAIRS.has(`${verb} ${piece}`) ? `${verb} ${piece} ${object}` : all)],
    // "He's 22 and he's hungry": the second "he's" may go. After "not" the sentence would change: "you can't park here, but you can park there".
    [`^((?:\\w+ )??(${ONE}) (${HELPER}) (?:(?!(?:no|not|never|nobody|nothing|and|but|or)\\b)[\\w'-]+ )+)(and|but|or) \\2 \\3 (?=\\w)`, '$1$4 '],
    [`^((${ONE}) (have|has|had) (?=(?:an?|the|\\d+)\\b)(?:(?!(?:no|not|never|nobody|nothing|and|but|or)\\b)[\\w'-]+ )+)(and|but|or) \\2 \\3 (?=(?:an?|the|\\d+)\\b)`, '$1$4 ']],
].map(([said, when, ...changes]) => ({ said: said ? says(said) : /^/, when, changes: changes.map(([x, y]) => [new RegExp(x), y]) }));

const MOST = 48;
/** Every sentence that the expected one gives, itself first. @param {string} t one of its readings @param {string} from the Portuguese @param {string} target the way it is written */
export function rewrites(t, from, target) {
  const one = !/[.!?;:]["”]?\s+\S/.test(target), all = new Set([t]);
  for (const { when, changes } of ROWS.filter(row => row.said.test(from))) for (const [x, y] of changes) for (const s of [...all]) if (all.size < MOST && when(s, one)) all.add(s.replace(x, y));
  return [...all];
}
