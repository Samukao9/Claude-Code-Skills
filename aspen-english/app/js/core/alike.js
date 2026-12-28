// What a sentence put into English may say in more than one way, without a change of meaning. Pure functions, no DOM.
// The rules work on readings of core/check.js: small letters, no marks, contractions in full. They bring both sentences to one form, and that form is only for comparing.
import { ingOf } from './tenses.js';
import { words, agrees } from './agree.js';
import { acts, begins, governs, happened, stands, isBase, TELLS } from './clause.js';
import { fromParticiple } from './irregular.js';
import { says, familiesOf, unified, headOf, wordsOf } from './families.js';
import { rewrites } from './rewrites.js';

/** Two words for one thing. */
const TWINS = Object.fromEntries(('kids>children kid>child mom>mother moms>mothers dad>father dads>fathers film>movie films>movies photo>picture photos>pictures photograph>picture photographs>pictures ' +
  'tv>television tvs>televisions perhaps>maybe ill>sick cellphone>phone cellphones>phones refrigerator>fridge refrigerators>fridges bicycle>bike bicycles>bikes gasoline>gas nearly>almost ' +
  'advertisement>ad advertisements>ads mathematics>math sofa>couch sofas>couches garbage>trash hi>hello yeah>yes beside>next-to').split(' ').map(p => p.replace('-', ' ').split('>')));
const twin = w => TWINS[w] ?? w;

const HAS = '(?:the|my|your|his|her|its|our|their|this|that|these|those)', ASKED_WITH = 'do|does|did|is|are|was|were|have|has|had|can|could|will|would|should';
const SUBJECT = 'i|you|he|she|it|we|they|there|this|these|those|the|an?|my|your|his|her|its|our|their|some|no|every|each|all|nobody|somebody|everybody|anybody|nothing|something|everything|people|children|kids|mrs?|ms|dr|most|many|few|several|both|either|neither|half|another|even|only|\\d+';
const PREPOSITION = 'about|after|as|at|before|by|for|from|in|like|of|on|than|to|with';
const BE = 'am|is|are|was|were|be|been';
/** What comes after "to" when it opens a verb: none of these. */
const VERB_NEXT = `(?!(?:${SUBJECT}|${PREPOSITION}|${BE.replace('be|', '')}|and|but|or|so|because|if|when|who|what|where|why|how|that|me|him|us|them)\\b)(?=[a-z])`;
/** After these, "that" is a thing somebody points at, or belongs to them ("now that", "it's not that I'm afraid"), or has no place at all ("because that"). */
/** After these, "if" is a question: "I don't know if he's coming", "ask the guard if it's open". There, and only there, "whether" says the same. */
const IN_DOUBT = '(?:ask|tell)(?:s|ed|ing)?(?: (?:the |my |your |his |her |our |their )?\\w+)?|told(?: (?:the |my |your |his |her |our |their )?\\w+)?|know(?:s|n|ing)?|knew|wonder(?:s|ed|ing)?|sure|certain|clear|unclear|curious|(?:find|finds|finding|found|figure|figures|figured|figuring) out|matter(?:s|ed)?|cares?|cared|no idea|question|doubt(?:s|ed)?|' +
  'decid(?:e|es|ed|ing)|see|check(?:s|ed|ing)?|not say|remember(?:s|ed)?|forget|forgot|forgotten|guess|discover(?:ed)?|consider(?:s|ed|ing)?|discuss(?:ed|ing)?|test(?:ed|ing)?';
const POINTS = `${BE}|${PREPOSITION}|and|or|but|now|do|does|did|done|doing|not|if|when|because|while|until|unless|although|though|since|once|whenever|wherever|whatever|whoever|why|how|what|where|whether|which|whose|who|such|` +
  'the|an?|my|your|its|our|their|every|no|i|he|she|we|they|can|could|will|would|fut|should|may|might|must|yesterday|today|tomorrow|tonight|then|maybe|always|never';
const PERSON = 'people|person|man|men|woman|women|guys?|girls?|boys?|kids?|child|children|friends?|neighbors?|teachers?|students?|doctors?|customers?|workers?|bankers?|investors?|everybody|somebody|nobody|anybody|those|boss|brothers?|sisters?|father|mother';
/** After these, "who" and "which" open a question inside the sentence: "I know who did it". */
const ASKS = `${BE}|${PREPOSITION}|and|or|but|than|not|knows?|knew|known|knowing|ask(?:s|ed|ing)?|wonder(?:s|ed|ing)?|tells?|told|telling|says?|said|saying|me|you|him|her|us|them|(?:my|your|him|her|it)self|(?:our|your|them)selves|remember(?:s|ed|ing)?|forgets?|forgot|forgotten|forgetting|guess(?:ing)?|sure|` +
  'matters?|cares?|understands?|understood|understanding|show(?:s|ed|ing)?|finds?|found|finding|out|sees?|saw|seeing|discover(?:s|ed|ing)?|decid(?:es?|ed|ing)|idea|exactly|explain(?:s|ed|ing)?|learn(?:s|ed|ing)?|chooses?|chose|choosing|mind';

const INSTRUMENT = 'drums?|piano|guitar|violin|cello|bass|trumpet|trombone|tuba|flute|clarinet|saxophone|sax|harmonica|accordion|organ', MUSIC = 'play(?:s|ed|ing)?|learn(?:s|ed|ing)?|practic(?:e|es|ed|ing)|teach(?:es|ing)?|taught|stud(?:y|ies|ied|ying)';

/** With these, "off" belongs to the verb, and no "of" comes after it: "she turned off the light", "the plane took off". */
const TURNED = '(?:turn|shut|switch|take|cut|call|pay|put|set|lay|show|kick|ward|finish|write|see|pull|sign|go|doze|nod|drop|blow|hold|start|break|send|sell|cross|scare|laugh|shake|shrug|brush|wipe|rip)(?:s|es|ed|ing|ting|ped|ping)?|took|taken|taking|paid|laid|shown|wrote|written|writing|saw|seen|went|gone|blew|blown|held|broke|broken|sent|sold|shook|shaken|wiping|wiped|dozing|dozed';

/** After these, the day is what somebody remembers, and not when: "do you remember the day we met?". */
const THE_DAY = '(?:remember|recall|miss|like|love|hate|regret|celebrate|pick|choose)(?:s|d|ed)?|forget|forgets|forgot|forgotten|know|knows|knew|chose|chosen';

const SAME = [
  [`(?<!\\b(?:${HAS}|other|an?) )\\b(all|half) of (?=${HAS}\\b)`, '$1 '],
  // "Both of the brothers" are two people. "Both the lawyer and the accused" are two things that one person is.
  [`(?<!\\b(?:${HAS}|other|an?) )\\bboth of (?=${HAS}\\b)(?!${HAS} \\w+(?<![^s]s|people|children|men) and\\b)`, 'both '], ['\\bthank you\\b', 'thanks'], ['\\blots of\\b', 'a lot of'], ['\\bone another\\b', 'each other'], ['\\b(?:scared|frightened) (?=(?:of|to)\\b)', 'afraid '],
  ['\\bhave (i|you|we|they) got\\b', 'do $1 have'], ['\\bhas (he|she|it) got\\b', 'does $1 have'], ['\\bhave not got\\b', 'do not have'], ['\\bhas not got\\b', 'does not have'], [`(?<!\\b(?:do|does|did|can|could|will|would|fut|should|may|might|must|to)(?: not)?(?: (?:i|you|he|she|it|we|they))?(?: not)? )\\b(have|has) got\\b`, '$1'],
  ['\\b(do|does|did|will|would|fut) not need to\\b', '$1 not have to'], [`\\b(help(?:s|ed|ing)? (?:me|you|him|her|it|us|them)) to ${VERB_NEXT}`, '$1 '], ['\\bgoing to go to\\b', 'going to'], ['\\bin order to\\b', 'to'],
  ['\\bcell (?=phones?\\b)', ''], ['\\baround (?=\\d|one\\b|noon\\b|midnight\\b)', 'about '], ['(?<!\\b(?:might|may|just|could) )as well\\b(?! as\\b)', 'too'], ['\\bclose to\\b', 'near'],
  ['\\ban entire\\b', 'a whole'], ['(?<!\\ba )\\bentire\\b', 'whole'], ['\\bone hour\\b', 'an hour'], ['\\ba half hour\\b', 'half an hour'], ['\\bone (second|minute|week|month|year)\\b', 'a $1'], ['\\ba (?:little )?bit\\b(?! of\\b)', 'a little'],
  ['\\bin the (spring|summer|fall|autumn|winter)\\b(?! of\\b)', 'in $1'], [`\\b(${MUSIC}) the (${INSTRUMENT})\\b`, '$1 $2'], ['\\b(learn(?:s|ed|ing)?|(?:teach(?:es|ing)?|taught)(?: [\\w\']+){1,2}) how to\\b', '$1 to'],
  ['\\b(think(?:s|ing)?|thought) of (?=\\w+ing\\b)', '$1 about '], ['(?<!\\b(?:best|worst|most|least|an?|the|since|until|by|before|after|from|to|of|than|last|next|this|every|(?:it|this|that) (?:(?:can|could|may|might|must|should|would) )?(?:be|is|was)(?: (?:not|only|just|already|still))?) )\\bon (?=(?:mon|tues|wednes|thurs|fri|satur|sun)day\\b)', ''], ['\\bover (?=half\\b|an? (?:hundred|thousand|million|billion|dozen|minute|hour|day|week|month|year|decade|century)\\b)', 'more than '],
  ['(?<!\\brather\\b.*)\\bthan to (\\w+)', (all, verb) => (isBase(verb) ? `than ${verb}` : all)], ['\\bwhich one (?=(?:do|does|did|is|are|was|were|would|should|will|can|has|have)\\b)', 'which '],
  [`\\b(is|are|was|were) (${HAS} )?(?!\\w+ing\\b)(\\w+) at home\\b`, '$1 $2$3 home'], ['\\b(keep|keeps|kept|keeping) on (?=\\w+ing\\b)', '$1 '], [`\\b(outside|inside|(?<!\\b(?:${TURNED}) )off) of(?= (?:${HAS}|an?|me|you|him|us|them|it|\\d+)\\b)`, '$1'], ['(?<=\\b(?:all|(?:every|any|no)\\w*)\\b.*) except for\\b', ' except'], ['\\bthe (\\d+th|last|next) one to\\b', 'the $1 to'],
  ['(?<!\\b(?:\\d+|some|many|few|most|no|other|of|all) )\\bthe people that\\b', 'people that'], [`(?<=\\b(?:${IN_DOUBT})(?: .* and)? )whether (?!(?:or not|to)\\b)`, 'if '], [`(?<!\\b(?:since|until|by|before|after|from|to|of|than|${THE_DAY}) )\\bon the day (?=(?:that )?(?:${SUBJECT})\\b)`, 'the day '],
  ['\\bought to\\b', 'should'], ['\\b(?:approximately|roughly) (?=\\d)', 'about '], ['\\bover (?=\\d)', 'more than '], ['\\b(?:under|fewer than) (?=\\d)', 'less than '], ['^at what time\\b', 'what time'],
  [`\\b(${BE}|stay(?:s|ed|ing)?) at home\\b`, '$1 home'], ['\\bgive (me|him|her|us|them) a (?:call|ring)\\b', 'call $1'], ['\\bsome day\\b', 'someday'], ['\\b(talk(?:s|ed|ing)?|speak(?:s|ing)?|spoke|spoken) with\\b', '$1 to'], [`(?<!\\b(?:about|at|by|for|from|in|of|on|to|with) )\\bwhom (?=(?:(?:${ASKED_WITH}) )?(?:i|you|he|she|it|we|they|nobody|somebody|everybody|people|an?|${HAS})\\b)`, 'who '],
].map(([x, y]) => [new RegExp(x, 'g'), y]);

/** What the expected sentence says can also be said with the second word. The other way round is not always true: "start the car". */
const ALSO = [
  ['\\bthe beginning\\b', 'the start'], ['\\bbeginning\\b', 'starting'], ['\\bbegin(s?)\\b', 'start$1'], ['\\bbeg[au]n\\b', 'started'], ['\\blend(s|ing)?\\b', 'loan$1'], ['\\blent\\b', 'loaned'], ['\\bquickly$', 'fast'],
  ['(?<!\\b(?:almost|not) )every (?!\\d|two\\b|other\\b|single\\b|now\\b|once\\b|few\\b)', 'each '], ['(?<!\\b(?:grocery|convenience|department|hardware|app) )store(s?)\\b', 'shop$1'],
  ['\\bshould (?=(?:i|we)\\b)', 'shall '], ['^never (?!(?:again|mind|have|has|had|been|in|before|an?|the|did|do|does|was|were|is|will|would|could)\\b)(?=[a-z])', 'do not ever '], ['\\bnowhere\\b', 'no place'],
  // "To be loved, not to be understood" sets two things side by side: there the "not" stays where it is.
  ['(?<!\\bto (?!try\\b)\\w+ (?:\\w+ )?)\\bnot to (?=[a-z])', 'to not '], ['\\b(not have|if \\w+ had) time\\b(?! of\\b)', '$1 the time'],
  ['\\bexcept (?=(?:the|an?|my|your|his|her|its|our|their|this|that|these|those|me|you|him|her|us|them|it)\\b)', 'except for '],
  // Speech lets the first word go: "Looks like rain."
  ['^it (looks|sounds) (?=(?:like|as if|as though)\\b)', '$1 '], ['^it is (nice|good|great|lovely) to (?=(?:see|meet|hear|have)\\b)', '$1 to '],
].map(([x, y]) => [new RegExp(x, 'g'), y]);

/** Portuguese has one word where English has two, unless the sentence sets one thing against another. */
const ESSE = /(?<!\p{L})(?:[nd]?ess[ea]s?|[nd]?isso)(?!\p{L})/iu, OTHER = /(?<!\p{L})(?:[nd]?est[ea]s?|[nd]?isto|[nd]?aquel[ea]s?|[nd]?aquilo|àquel[ea]s?|aqui|aí|ali|lá)(?!\p{L})/iu;

/** "Só" is "only" and "just", in the middle of the sentence or before a quantity. Before a subject and in "the only one" it is "only"; before an order, "just". */
const SO = /(?<!\p{L})(?:só|apenas|somente)(?!\p{L})/iu;
const ONLY = /(?<!^)(?<!\b(?:the|an|my|your|his|her|our|their|if|not) )\bonly\b(?=\s)(?! (?:if|when|then|after|because|until|i|you|he|she|it|we|they)\b)|^only(?= (?:\d|a (?:few|little)\b|one\b))/g;

/** "Vou fazer" and "farei": English takes "will" or "be going to". */
const FUTURE = /(?<!\p{L})(?:vou|vai|vamos|vão)(?: \p{L}+){0,3}? \p{L}*(?:[aei]r|ôr)(?!\p{L})|\p{L}{2,}(?:rá|rão|rei|remos)(?!\p{L})/iu;
const BETWEEN = "((?: (?!(?:am|is|are)\\b)[\\w']+){0,4}?)", GOING = new RegExp(`((?:[\\w']+ ){0,2})\\b(am|is|are)${BETWEEN} going to (?!(?:${HAS}|an?|bed|school|church|town|college|jail|i|you|he|she|it|we|they)\\b)`, 'g');
const ADVERB = words('not never always ever probably really still also just only already even definitely certainly finally all both');
/** Who may stand between "is" and "going to" in a question. Any other word is a name, and nothing or a word that asks comes before the verb: "what is Rafael going to do". */
const WHOSE = new RegExp(`^(?:${SUBJECT})$`), ASKING = /(?:^|\b(?:what|which|who|where|when|why|how|and|but|or|so|then|now) )$/;
/** One form for both: "I will call", "I am going to call" -> "I fut call". "Going to" before a place moves somebody and stays, and so does a verb that does not agree. */
const future = s => s.replace(/\bwill\b/g, 'fut').replace(GOING, (all, before, be, between) => {
  const [a, b] = before.trim().split(' ').slice(-2), last = b ?? a, inside = between.trim().split(' ').filter(w => w && !ADVERB.has(w)), asked = inside.length > 0;
  if (asked && !WHOSE.test(inside[0]) && !ASKING.test(before)) return all;
  return agrees(be, asked ? inside.at(-1) : last ?? '', !asked && a === 'and' && !!b) ? `${before}fut${between} ` : all;
});
/** An arrangement, "I'm having dinner with her", also takes the verbs that the answer has in the future. The other way round it would happen now: "it's raining" is no "it's going to rain". */
const arranged = (theirs, mine) => (mine.includes('fut ') ? [...new Set(mine.match(/[a-z]{2,}/g))].reduce((t, v) => t.replace(new RegExp(`\\b(?:am|is|are)${BETWEEN} ${ingOf(v)}\\b`, 'g'), `fut$1 ${v}`), theirs) : theirs);

const ONE = 'i|you|he|she|it|we|they', DAY = '(monday|tuesday|wednesday|thursday|friday|saturday|sunday)';
/** Before these, "a little" says how much. */
const LOOKS = `${BE}|looks?|looked|feels?|felt|seems?|seemed|sounds?|sounded|gets?|got|getting|and|but`;
const PEOPLE = 'i|you|he|she|we|they', STOP = '(?=$| (?:and|but|now|today|with|thanks|here|there|because|when|if)\\b)';
const SELF = { my: 'i', your: 'you', him: 'he', her: 'she', it: 'it', our: 'we', them: 'they', his: 'he', its: 'it', their: 'they' };

/** What a word of Portuguese lets English say in more than one way. Both sentences get the second form: only what is right wherever it appears. The rest is in rewrites.js. */
const WHEN = [
  ['um pouco(?! de)|um pouquinho(?! de)|meio', [`\\b((?:${LOOKS})(?: not)?) (?:slightly|somewhat|(?:kind|sort) of(?! (?:more|less|\\w+er)\\b)) (?=\\w)`, '$1 a little '], ['\\b(an?|the) somewhat (?=\\w)', '$1 slightly ']],
  ['bem(?=$|[^\\p{L} ]| (?:hoje|agora|aqui|lá|mas|e|com|depois|quando|se|porque)(?!\\p{L}))',
    [`\\b((?:${PEOPLE}) (?:${BE}|feel|felt|feels)|(?:${BE}) (?:${PEOPLE}))( \\w+)? (?:fine|all right|alright|good|well)${STOP}`, '$1$2 ok'], [`\\b(everything|it|this|that|all) (is|was)( \\w+)? good${STOP}`, '$1 $2$3 ok'], [`\\b(${BE})( \\w+)? (?:fine|all right|alright)${STOP}`, '$1$2 ok']],
  ['desculp*|sinto', ['^i am (?=(?:(?:so|very|really) )?sorry\\b)', '']],
  ['errad*|engan*', [`\\b(${BE}|being)( \\w+)? (?:incorrect|mistaken)\\b`, '$1$2 wrong']],
  ['cert[oa]s?|corret*|razão', [`\\b(${BE}|being)( \\w+)? correct\\b`, '$1$2 right']],
  ['uma vez', ['\\bone time(?=$| (?:and|but|before|after)\\b)', 'once']],
  ['(?<!um pouco .+)pequen*', [`(?<!\\b(?:${BE}|too|so|as|how|very) )little (?!(?:amounts?|bit|more|less|to|and|but|enough|of|by|if|when)\\b)(?=\\w)`, 'small ']],
  ['brav[oa]s?|zangad*|irritad*', ['\\bmad(der|dest)\\b', 'angri$1'], ['\\b(?:mad|angry|upset) (?:at|with)\\b', 'angry with'], ['\\bmad\\b', 'angry']],
  ['feliz*|contente*|bom que|alegr*', [`\\bglad (?=(?:to|${ONE}|the|my|your)\\b)`, 'happy ']],
  ['tod[oa]s?|inteir[oa]s?', ['(?<!\\bfor )\\ball (day|night|morning|afternoon|evening|week|weekend|month|year|summer|winter|season)( long)?\\b', 'the whole $1']],
  ['tod[oa]s? (?:[oa]s? )?(?:segunda|terça|quarta|quinta|sexta|sábado|domingo)*|(?:às|nas) (?:segunda|terça|quarta|quinta|sexta)*|(?:aos|nos) (?:sábado|domingo)*', [`\\b(?:(?:on )?every|each) ${DAY}\\b|\\b(?:on )?${DAY}s\\b`, (all, a, b) => `every ${a ?? b}`]],
  ['mais|outr[oa]s?', ['\\bone more (?!time\\b)(?=\\w)', 'another '], ['\\b(\\d+) more (?!than\\b)(\\w+)', 'another $1 $2'], ['\\b(\\d+ (?:second|minute|hour|day|night|week|month|year|dollar)s) more\\b(?! than\\b)', 'another $1']],
  ['muito|muita|bem|realmente', ['\\b(like|love|enjoy|miss|hurt|thank|want|help|appreciate)(s|d|ed|e?s)?((?: [\\w\']+){0,4}) (?:very|so) much$', '$1$2$3 a lot']],
  ['precis*|(?:ter|tenho|tem|têm|temos|tinha|tinham|teve|tive|tiver|tivemos|tiveram|teria|terá|terei|tendo) (?:que|de)', ['\\bneed(s|ed)? to (?=\\w)', (all, end) => ({ s: 'has to ', ed: 'had to ' })[end] ?? 'have to '], ['\\bneeding to (?=\\w)', 'having to ']],
  ['posso|podemos|poderia*|poderíamos', ['^(?:may|could) (?=(?:i|we)\\b)', 'can ']],
  ['pode|podem|poderia*', ['^could (?=you\\b)', 'can ']],
  ['problema*|o que (?:foi|houve|há)', ['\\bwhat is (?:the matter|the problem|wrong)\\b', 'what is wrong']],
  ['claro|com certeza|certamente', ['^(?:sure|certainly|absolutely|definitely)(?= |$)', 'of course']],
  ['esper*', ['^(?:hold|hang) on\\b', 'wait']],
  ['tom*|com[aeio]*|beb*', ['^(?:here you go|here you are)$', 'here you are']],
  ['praia*', ['\\bon the beach\\b', 'at the beach']],
  ['terra', ['\\bthe earth\\b', 'earth']],
  // "The banks" and "the markets" are something everybody knows, like "the news". "The prices rise fast" are the prices of one shop.
  ['os (?:bancos|mercados)', ['\\bthe (banks|markets)\\b', '$1']],
  ['sent*', ['\\b(sit|sits|sat|sitting) down\\b', '$1']],
  ['lado', ['\\b(?:by|at) (my|your|his|her|our|their) side\\b', (all, of) => `next to ${{ my: 'me', your: 'you', his: 'him', her: 'her', our: 'us', their: 'them' }[of]}`]],
  ['(?:os|as|nós|vocês) (?:dois|duas)', ['\\bthe 2 of (us|you|them)\\b', 'both of $1']],
  ['cobert*', ['\\bcovered in\\b', 'covered with']],
  ['medo|assustad*', [`\\b((?:${LOOKS}|so|too|very|really) )(?:scared|frightened)${STOP}`, '$1afraid']],
  ['sobre', ['\\b(book|report|article|lecture|speech|talk|advice|class|course|information|documentary|paper|study|essay|joke|question)(s?) on (?=\\w)', '$1$2 about ']],
  ['(?:lut*|brig*) com', [`\\b(fight|fights|fighting|fought) with (?=(?:${HAS}|an?|\\d+|each)\\b)`, '$1 ']],
  ['assim(?! que)', ['\\b(?:(?:in )?(?:this|that) way|like that)\\b(?! (?:is|was)\\b)', 'like this']],
  // "Help me out find them" is not said.
  ['ajud*', [`\\b(help(?:s|ed|ing)? (?:me|you|him|her|it|us|them|somebody|${HAS} \\w+)) out\\b(?! of\\b)(?: (\\w+))?`, (all, helped, next) => (next && isBase(next) ? all : `${helped}${next ? ` ${next}` : ''}`)]],
  ['esque[cç]*', ['\\b(forget|forgets|forgot|forgotten|forgetting) about (it|that|this|you|him|her|them)$', '$1 $2']],
  ['menos|exceto|não ser', ['\\b((?:every|no|any)(?:body|thing)) (?:but|other than|apart from|aside from|besides) ', '$1 except ']],
].map(([said, ...rules]) => [says(said), rules.map(([x, y]) => [new RegExp(x, 'g'), y])]);

/** "Já" in a question is "yet", "ever", "already" or nothing, one of them at a time. */
const asked = s => ((s.match(/\b(?:ever|already|yet)\b/g) ?? []).length === 1 ? s.replace(/^((?:have|has) (?!not\b)(?:(?:the|my|your|his|her|our|their) )?\w+) (?:ever|already)\b/, '$1').replace(/^((?:have|has) .+) yet$/, '$1') : s);
/** "Isso", and what Portuguese leaves without a subject, is "it", "this" or "that". "Give back that" is English, and "give back it" is not. */
const POINTED = /\b(?:it|this|that)\b/g;
const pointed = s => ((s.match(POINTED) ?? []).length === 1 ? s.replace(new RegExp(`(?<!\\b(?:${BE}|than|like) )\\b(?:(?<!\\b(?:back|up|down|off|out|away) )it(?! (?:i|you|he|she|we|they|${HAS})\\b)|this|that)\\b`), 'this') : s);
const NAMED = '(?=(?:not )?(?:an?|the|my|your|his|her|our|their)\\b(?! (?:quarter|half)\\b))';
const unnamed = s => s.replace(new RegExp(`(^|\\b(?:and|but|because|so|if|when|think|guess|hope|know|sure|says?|said) )(?:this|that) (is|was) ${NAMED}`, 'g'), '$1it $2 ').replace(new RegExp(`^(is|was) (?:this|that) ${NAMED}`), '$1 it ');

/** "Half past seven", "a quarter to eight" and "ten to nine" in figures, like "seven thirty". */
const HOUR = '(\\d{1,2}|one)', hour = h => (h === 'one' ? 1 : +h), before = h => hour(h) - 1 || 12;
const clock = s => s.replace(new RegExp(`\\bhalf past ${HOUR}\\b`, 'g'), (all, h) => `${hour(h)}30`)
  .replace(new RegExp(`\\b(?:a )?quarter (past|after|to|of|until) ${HOUR}\\b`, 'g'), (all, side, h) => (/past|after/.test(side) ? `${hour(h)}15` : `${before(h)}45`))
  .replace(new RegExp(`\\b(\\d{1,2}) (?:minutes )?(past|after|to|of|until) ${HOUR}\\b`, 'g'), (all, min, side, h) => (/past|after/.test(side) ? `${hour(h)}${min.padStart(2, '0')}` : `${before(h)}${60 - min}`));
const HOURS = says('às|à uma|são|é uma|horas?|meia|para as');

/** The subject that opens the sentence may come back after "and", "but" and "or": "she opened the door and she saw the snow". */
const OPENING = new RegExp(`^(?:(?:yesterday|today|tomorrow|now|then|sometimes|when|if|because|maybe|so|no|yes|well|(?:every|last|this|in|on|at) \\w+) )*(${ONE})\\b`);
/** "I might study, or I open a truck": there the second verb is not under "might", and in "or open a truck" it is. After "not", "but" goes on without the helper, and what somebody wants or knows hangs from none. */
const UNDER = words('can could will would fut should may might must do does did'), STATE = words('want need like love hate know think hope believe prefer'), MOVES = words('go goes going went gone walk walks walked drive drives drove come comes came get gets got ride rides rode run runs ran back way late');
const hangs = list => list.some((w, i) => UNDER.has(w) || (w === 'to' && (list[i + 1] === 'be' || isBase(list[i + 1])) && !(list[i + 1] === 'work' && MOVES.has(list[i - 1]))));
const resuming = (free, liked = true) => s => {
  const who = OPENING.exec(s)?.[1], list = s.split(' ');
  return !who ? s : list.filter((w, i) => {
    const link = list[i - 1] === 'then' ? list[i - 2] : list[i - 1];
    if (w !== who || !/^(?:and|but|or)$/.test(link) || !begins(list, i)) return true;
    // "I'm speaking as your friend and like your mother": there nobody likes her.
    if (!liked && list[i + 1] === 'like') return true;
    // "I should have kept the horse and sold the hat": there nothing was sold.
    if (/\b(?:could|should|would|might|may|must)(?: not)? have\b/.test(list.slice(0, i).join(' ')) && happened(list[i + 1])) return true;
    const before = list.slice(0, i), after = list.slice(i + 1), at = after.findIndex(x => !ADVERB.has(x)), verb = after[at];
    // "You might be right, but don't tell anyone" is an order: with "you" it would be another sentence.
    if (w === 'you' && verb === 'do' && after[at + 1] === 'not' && before.some(x => /^(?:might|may|could)$/.test(x))) return true;
    return !free && isBase(verb) && !STATE.has(verb) && after[at + 1] !== 'not' && hangs(before) && !(link === 'but' && before.includes('not'));
  }).join(' ');
};
/** `eased`: only for the expected sentence, which knows who does it. "They can't raise wages, and risk losing everybody" is what "and they risk" says. */
const eased = resuming(true), LIKED = says('gost*|curt*|ador*');

/** "We're famous for our soup and we're responsible for two divorces": who does it and the helper are the ones that open the sentence. */
const ECHO = new RegExp(`^((?:${ONE}|(?:${HAS}|an?) (?:\\w+ )?\\w+) (am|is|are|was|were|can|could|will|would|fut|should|must|might|may|have|has|had) (?!not\\b)((?:(?!(?:and|or|but|so|because|when|while|if|that|who|which|what)\\b)[\\w']+ ){1,12})(?:and|or|but) )\\2 (?!not\\b)(?=([\\w']+))`);
const echoed = s => s.replace(ECHO, (all, start, helper, first, next) => {
  const done = fromParticiple(next).length > 0;
  // "I have a dog and have eaten" has two different ones, and "I'm tired and I'm want to sleep" is no English.
  const other = /^ha/.test(helper) ? !(done && fromParticiple(first.split(' ')[0]).length) : /^(?:am|is|are|was|were)$/.test(helper) && !done && (isBase(next) || acts(next));
  return other ? all : start;
});

/** "By myself", "on my own" and "alone", when the person is the one of the sentence. For "a friend of mine", the Portuguese says whether it is "sozinha". */
const alone = from => s => s.replace(/\b(?:(?:all )?by (my|your|him|her|it|our|them)sel(?:f|ves)|on (my|your|his|her|its|our|their) own(?=$| (?:and|but|or|in|at|on|for|because|when|since|last|this|yesterday|today|tonight|every|now|again|after|before|until|with|here|there)\b))\b/g, (all, a, b) => (new RegExp(`\\b${SELF[a ?? b]}\\b`).test(s) || ((SELF[a ?? b] === 'she' ? /sozinha/i : /sozinho/i).test(from) && /^(?:him|her|his)$/.test(a ?? b) && !new RegExp(`\\b(?:${ONE})\\b`).test(s)) ? 'alone' : all));

/** "Like dancing" and "like to dance" say the same. "Would like" only takes the second. */
const DOING = /\b(like|love|hate|prefer|start|begin|beg[au]n|continue)(s|d|r?ed)? to (?!(?:the|an?|my|your|his|her|our|their|some|this|that|me|you|him|us|them|it)\b)([a-z]+)\b/g;
const doing = s => s.replace(DOING, (all, verb, end = '', next, at) => (/\bwould\b(?!.*\b(?:and|but|because|so|if|when)\b)/.test(s.slice(0, at)) ? all : `${verb}${end} ${ingOf(next)}`));

/** "Any" with "not" is "no": "do not have any" -> "have no". */
const none = s => s.replace(/(?<!\b(?:can|could|will|would|fut|may|might|must|should)\b.* (?:and|but|or)(?: still| also| just)? )\b(do|does|did) not have any (?!(?:as|so|too)\b)(?=\w)/g, (all, helper) => `${HAVING[helper]} no `).replace(/\b(there (?:is|are|was|were)) not any (?=\w)/g, '$1 no ').replace(/\b(there (?:is|was)) not any(body|thing)\b/g, '$1 no$2')
  .replace(/\b(will|fut|would|could|should|might|can|must) not (\w+) any (?=\w)/g, '$1 $2 no ').replace(/\bdo not (know|want|need|see|like|say|do|have) any(body|thing|where)\b/g, '$1 no$2');
const HAVING = { do: 'have', does: 'has', did: 'had' };

/** A sentence to correct and a question about a text are in English (`true`): there is no Portuguese to say what the words could become. */
const portuguese = from => (typeof from === 'string' ? from : '');

const names = text => (text.match(/(?<=[^.!?"] )\p{Lu}[\p{L}]+/gu) ?? []).map(w => w.toLowerCase());
/** Who does it in what is said or thought: "money" in "he said that money can't swim". */
const REPORTED = new RegExp("\\b(?:says?|said|thinks?|thought|knows?|knew|hopes?|hoped|believes?|believed|means?|meant|hears?|heard|guess|feels?|felt|sees?|saw|finds?|found|notice[sd]?|realize[sd]?|forgets?|forgot|remembers?|remembered|swears?|swore|promised?|sure|glad|sorry|afraid|told \\w+) (?:that )?(\\w+) (?=(?:can|could|will|would|should|might|may|must|is|are|was|were|has|have|had|do|does|did)(?:n?'t)?\\b|won't)", 'g');
const reported = text => [...text.toLowerCase().matchAll(REPORTED)].map(([, who]) => who);
const subjects = text => `(?:${[SUBJECT, ...names(text), ...reported(text)].join('|')})\\b`;
/** "The problem is that he snores" takes the clause without "that" too. */
const MATTER = '\\b(?:news|thing|problem|truth|fact|point|reason|idea|trouble|secret|catch|know|knows) (?:is|was)';
const loose = text => new RegExp(`(?:(?<=\\w)(?<!\\b(?:${POINTS}|in case))|(?<=${MATTER})) that (?=${subjects(text)})`, 'gi');
/** "I think that he's right" -> "I think he's right". */
export const thatless = text => text.replace(loose(text), ' ');
/**
 * Where a mark parts the expected sentence. `mark(a, b, c)` finds it by the two words around it, "badge i" in "I've lost my badge. I had it this morning", or by the two that come after it, when the learner has another word for "badge".
 * No "that" goes there, nor inside a name of two words, "Suez Canal". `last`: the words that a mark always follows.
 */
const FULL = { re: 'are', ve: 'have', ll: 'will', m: 'am' };
const parted = text => {
  const full = text.toLowerCase().replace(/\b(some|any|every)one\b/g, '$1body').replace(/\bwon't\b/g, 'will not').replace(/\bcan(?:'t|not)\b/g, 'can not').replace(/n't\b/g, ' not').replace(/'(re|ve|ll|m)\b/g, (all, end) => ` ${FULL[end]}`);
  const said = full.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).map(w => ({
    first: /[\p{L}\p{N}]+/u.exec(w)[0], last: /([\p{L}\p{N}]+)(?:'\p{L}+)?[^\p{L}\p{N}]*$/u.exec(w)[1], sign: /^(?:mrs?|ms|dr|st)\./.test(w) ? '' : /([.,!?;:])["')]*$/.exec(w)?.[1] ?? '' }));
  const around = new Map(), after = new Map(), goesOn = new Set(), flows = new Set();
  said.slice(0, -1).forEach(({ last, sign }, n) => {
    const next = said[n + 1].first, two = `${next} ${said[n + 2]?.first}`;
    if (sign) { around.set(`${last} ${next}`, sign); after.set(two, sign); } else { goesOn.add(last); flows.add(two); }
  });
  const named = new Set([...text.matchAll(/(?<=[^.!?"] )(\p{Lu}\p{Ll}+) (?=(\p{Lu}\p{Ll}+))/gu)].map(([, a, b]) => `${a} ${b}`.toLowerCase()));
  return {
    named: (a, b) => named.has(`${a} ${b}`),
    mark: (a, b, c) => around.get(`${a} ${b}`) ?? (flows.has(`${b} ${c}`) ? '' : after.get(`${b} ${c}`) ?? ''),
    last: new Set(said.slice(0, -1).map(w => w.last).filter(w => !goesOn.has(w))),
  };
};
const QUE = says('que');
const PURPOSE = says('para que|pra que|de modo que|de forma que');
/** The same in what the learner wrote, where the word has to come after one that takes it and before a clause: "I sold that the car" and "have that you left" keep it, and are not the expected sentence. `theirs`: one that has the word before the same two is enough. */
function opened(drop, { theirs, parts, from }) {
  const { mark, named, last: closing } = parts, reported = !from || QUE.test(from), over = (...three) => /[.!?;:]/.test(mark(...three)), ends = (a, b, c) => over(a, b, c) || (mark(a, b, c) && /^(?:and|but|or|so)$/.test(b));
  return [drop, (all, at, text) => {
    const list = text.split(' '), i = text.slice(0, at + all.length).split(' ').length - 1, before = list[i - 2];
    if (theirs.some(t => `${t} `.includes(`${before}${all}${list.slice(i, i + 2).join(' ')} `))) return ' ';
    let first = i - 2, last = i;
    while (first > 0 && !ends(list[first - 1], list[first], list[first + 1])) first--;
    while (last < list.length && !ends(list[last], list[last + 1], list[last + 2])) last++;
    // In "I told Maya Dev was late" the two names are two people.
    if (named(before, list[i]) && !list.slice(Math.max(0, i - 5), i - 2).some(w => TELLS.has(w))) return all;
    return begins(list, i, mark, reported) && !closing.has(before) && !mark(before, list[i], list[i + 1]) && (governs(list, i - 2, all.trim()) || (before === 'so' && PURPOSE.test(from))) && stands(list.slice(first, i - 1), list.slice(i, last + 1)) ? ' ' : all;
  }];
}

/** "Esse" is "that" and "this", when the word points at something. The "that" of "the economist that tells you" does not. */
const pointing = (that, at, text) => {
  const before = text.slice(0, at).trim().split(' '), next = text.slice(at + 4).trim().split(' ')[0];
  return before[0] && acts(next) && !acts(before.at(-1)) && governs(before, before.length - 1, 'who') ? that : 'this';
};

function rulesFor(target, from, theirs) {
  const subject = subjects(target), after = `(?<=\\w)(?<!\\b(?:${ASKS}))`;
  // The expected sentence says who is a person: "the goalie who".
  const person = `\\b(?:${[PERSON, ...[...target.matchAll(/(\w+) whom? /g)].map(m => m[1].toLowerCase())].join('|')})`;
  const who = `${after}(?<=${person}) who`, which = `${after}(?<!${person}) which`;
  // "My brother, who lives in Recife," takes no "that".
  const aside = /, (?:who|whom|which|whose)\b/.test(target), drops = [loose(target), ...(aside ? [] : [`${who}m?`, which].map(w => new RegExp(`${w} (?=${subject})`, 'g')))];
  const rules = [
    ...SAME, [/\b(?:to|at) the films\b|\w+/g, twin], [/\bchildren'(?!\w)/g, "children's"],
    ...(ESSE.test(from) && !OTHER.test(from) ? [[/\bthat\b/g, pointing], [/\bthose\b/g, 'these']] : []),
    ...(SO.test(from) ? [[ONLY, 'just']] : []),
    ...(from ? WHEN : []).flatMap(([said, rules]) => (said.test(from) ? rules : [])),
  ];
  const known = { theirs, parts: parted(target), from }, links = aside ? [] : [who, which].map(w => new RegExp(`${w}\\b`, 'g'));
  // "The first dollar which I earned" is not what "the first dollar that I earned" says, unless the course says so.
  const fits = (all, at, text) => {
    const before = text.slice(0, at + 1).split(' ').filter(Boolean), link = all.trim(), rest = text.slice(at + all.length).split(' ').filter(Boolean);
    return theirs.some(t => t.includes(`${before.at(-1)} ${link} `)) || governs([...before, link, ...rest], before.length - 1, link) ? ' that' : all;
  };
  return { theirs: [...drops.map(x => [x, ' ']), ...links.map(x => [x, ' that']), ...rules], mine: [...links.map(x => [x, fits]), ...rules], spare: drops.map(x => opened(x, known)) };
}
const JA = says('já'), ISSO = says('(?<!(?:além|apesar) )[nd]?isso'), POINTS_AT = says('[nd]?est[ea]s?|[nd]?isto|[nd]?aquel[ea]s?|[nd]?aquilo|àquel[ea]s?'), SOMEBODY = says('ele*|ela*|[nd]?ele*|[nd]?ela*');
/** The rules that look at the whole sentence. */
const whole = from => [resuming(false, LIKED.test(from)), echoed, doing, none, alone(from), ...(JA.test(from) ? [asked] : []), ...(HOURS.test(from) ? [clock] : []),
  ...(POINTS_AT.test(from) ? [] : ISSO.test(from) ? [pointed] : ESSE.test(from) || SOMEBODY.test(from) ? [] : [unnamed])];

/** @param {string[]} written readings of the answer @param {string[]} theirs readings of `target` @param {string|true} from the Portuguese that was put into English, or `true` */
export function alike(written, theirs, target, from) {
  const pt = portuguese(from), rules = rulesFor(target, pt, theirs), mine = written.map(m => rules.spare.reduce((t, [x, y]) => t.replace(x, y), m)), later = FUTURE.test(pt), looks = pt ? whole(pt) : [];
  const plain = (s, rules) => looks.reduce((t, look) => look(t), rules.reduce((t, [x, y]) => t.replace(x, y), later ? future(s) : s));
  const also = t => [...ALSO.map(([x, y]) => s => s.replace(x, y)), ...(pt ? [eased] : [])].reduce((list, change) => list.concat(list.map(change).filter(s => !list.includes(s))), [t]);
  const typed = new Set(mine.flatMap(m => m.split(' '))), all = theirs.flatMap(t => (pt ? rewrites(t, pt, target, typed) : [t])).flatMap(also);
  // The answer is the same whatever the expected sentence becomes: each form of it goes through the rules once.
  const done = new Map(), said = m => { if (!done.has(m)) done.set(m, plain(m, rules.mine)); return done.get(m); };
  return all.some(t => {
    const families = pt ? familiesOf(pt, t) : [], one = s => plain(unified(s, families), rules.theirs), right = one(t);
    return mine.map(m => said(unified(m, families))).some(m => m === right || (later && m === one(arranged(future(t), m))));
  });
}

/** For a comparison word by word: the word that stands for each one, for that sentence. */
export function headsFor(target, from) {
  const families = familiesOf(portuguese(from), target.toLowerCase());
  return w => headOf(twin(w), families);
}
/** Words that the expected sentence does not have and could have. */
export const wordsFor = (target, from) => wordsOf(familiesOf(portuguese(from), target.toLowerCase())).flatMap(w => w.split(' '));
