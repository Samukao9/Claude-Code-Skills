// What a sentence put into English may say in more than one way, without a change of meaning. Pure functions, no DOM.
// The rules work on readings of core/check.js: small letters, no marks, contractions in full. They bring both sentences to one form, and that form is only for comparing.
import { ingOf } from './tenses.js';
import { words, agrees } from './agree.js';
import { says, familiesOf, unified, headOf, wordsOf } from './families.js';
import { rewrites } from './rewrites.js';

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

const INSTRUMENT = 'drums?|piano|guitar|violin|cello|bass|trumpet|trombone|tuba|flute|clarinet|saxophone|sax|harmonica|accordion|organ', MUSIC = 'play(?:s|ed|ing)?|learn(?:s|ed|ing)?|practic(?:e|es|ed|ing)|teach(?:es|ing)?|taught|stud(?:y|ies|ied|ying)';

const SAME = [
  [`(?<!\\b(?:${HAS}|other|an?) )\\b(all|both|half) of (?=${HAS}\\b)`, '$1 '], ['\\bthank you\\b', 'thanks'], ['\\blots of\\b', 'a lot of'], ['\\bone another\\b', 'each other'], ['\\b(?:scared|frightened) (?=(?:of|to)\\b)', 'afraid '],
  ['\\bhave (i|you|we|they) got\\b', 'do $1 have'], ['\\bhas (he|she|it) got\\b', 'does $1 have'], ['\\bhave not got\\b', 'do not have'], ['\\bhas not got\\b', 'does not have'], ['\\b(have|has) got\\b', '$1'],
  ['\\b(do|does|did|will|would|fut) not need to\\b', '$1 not have to'], [`\\b(help(?:s|ed|ing)? (?:me|you|him|her|it|us|them)) to (?!${HAS}\\b)`, '$1 '], ['\\bgoing to go to\\b', 'going to'], ['\\bin order to\\b', 'to'],
  ['\\bcell (?=phones?\\b)', ''], ['\\baround (?=\\d|one\\b|noon\\b|midnight\\b)', 'about '], ['(?<!\\b(?:might|may|just|could) )as well\\b(?! as\\b)', 'too'], ['\\bclose to\\b', 'near'],
  ['\\ban entire\\b', 'a whole'], ['(?<!\\ba )\\bentire\\b', 'whole'], ['\\bone hour\\b', 'an hour'], ['\\ba half hour\\b', 'half an hour'], ['\\bone (second|minute|week|month|year)\\b', 'a $1'], ['\\ba (?:little )?bit\\b(?! of\\b)', 'a little'],
  ['\\bin the (spring|summer|fall|autumn|winter)\\b(?! of\\b)', 'in $1'], [`\\b(${MUSIC}) the (${INSTRUMENT})\\b`, '$1 $2'], ['\\b(learn(?:s|ed|ing)?|(?:teach(?:es|ing)?|taught)(?: [\\w\']+){1,2}) how to\\b', '$1 to'],
  ['\\b(think(?:s|ing)?|thought) of (?=\\w+ing\\b)', '$1 about '], ['(?<!\\b(?:best|worst|most|least) )\\bon (?=(?:mon|tues|wednes|thurs|fri|satur|sun)day\\b)', ''], ['\\bover (?=half\\b|an? (?:hundred|thousand|million|billion|dozen|minute|hour|day|week|month|year|decade|century)\\b)', 'more than '],
  ['\\bthan to (?=[a-z])', 'than '], [`\\b(news|thing|problem|truth|fact|point|reason|idea|trouble|secret|catch|know|knows) (is|was) that (?=(?:${SUBJECT})\\b)`, '$1 $2 '], ['\\bwhich one (?=(?:do|does|did|is|are|was|were|would|should|will|can|has|have)\\b)', 'which '],
  [`\\b(is|are|was|were) (${HAS} )?(\\w+) at home\\b`, '$1 $2$3 home'], ['\\b(keep|keeps|kept|keeping) on (?=\\w+ing\\b)', '$1 '], ['\\b(outside|inside|off) of\\b', '$1'], ['\\bexcept for\\b', 'except'], ['\\bthe (\\d+th|last|next) one to\\b', 'the $1 to'],
  ['\\bthe people that\\b', 'people that'], [`(?<=\\w )(?<!\\b(?:${BE}|${PREPOSITION}|and|or) )whether (?!(?:or not|to)\\b|.*\\bor\\b)`, 'if '], [`\\bon the day (?=(?:that )?(?:${SUBJECT})\\b)`, 'the day '],
  ['\\bought to\\b', 'should'], ['\\b(?:approximately|roughly) (?=\\d)', 'about '], ['\\bover (?=\\d)', 'more than '], ['\\b(?:under|fewer than) (?=\\d)', 'less than '], ['^at what time\\b', 'what time'],
  [`\\b(${BE}|stay(?:s|ed|ing)?) at home\\b`, '$1 home'], ['\\bgive (me|him|her|us|them) a (?:call|ring)\\b', 'call $1'], ['\\bsome day\\b', 'someday'], ['\\b(talk(?:s|ed|ing)?|speak(?:s|ing)?|spoke|spoken) with\\b', '$1 to'], ['(?<!\\b(?:about|at|by|for|from|in|of|on|to|with) )whom\\b', 'who'],
].map(([x, y]) => [new RegExp(x, 'g'), y]);

/** What the expected sentence says can also be said with the second word. The other way round is not always true: "start the car". */
const ALSO = [
  ['\\bthe beginning\\b', 'the start'], ['\\bbeginning\\b', 'starting'], ['\\bbegin(s?)\\b', 'start$1'], ['\\bbeg[au]n\\b', 'started'], ['\\blend(s|ing)?\\b', 'loan$1'], ['\\blent\\b', 'loaned'], ['\\bquickly$', 'fast'],
  ['(?<!\\b(?:almost|not) )every (?!\\d|two\\b|other\\b|single\\b|now\\b|once\\b|few\\b)', 'each '], ['(?<!\\b(?:grocery|convenience|department|hardware|app) )store(s?)\\b', 'shop$1'],
  ['\\bshould (?=(?:i|we)\\b)', 'shall '], ['^never (?!(?:again|mind|have|has|had|been|in|before|an?|the|did|do|does|was|were|is|will|would|could)\\b)(?=[a-z])', 'do not ever '], ['\\bnowhere\\b', 'no place'],
  // "To be loved, not to be understood" sets two things side by side: there the "not" stays where it is.
  ['(?<!\\bto (?!try\\b)\\w+ (?:\\w+ )?)\\bnot to (?=[a-z])', 'to not '], ['\\b(not have|if \\w+ had) time\\b(?! of\\b)', '$1 the time'],
  // Speech lets the first word go: "Looks like rain."
  ['^it (looks|sounds) (?=(?:like|as if|as though)\\b)', '$1 '], ['^it is (nice|good|great|lovely) to (?=(?:see|meet|hear|have)\\b)', '$1 to '],
].map(([x, y]) => [new RegExp(x, 'g'), y]);

/** Portuguese has one word where English has two, unless the sentence sets one thing against another. */
const ESSE = /(?<!\p{L})(?:[nd]?ess[ea]s?|[nd]?isso)(?!\p{L})/iu, OTHER = /(?<!\p{L})(?:[nd]?est[ea]s?|[nd]?isto|[nd]?aquel[ea]s?|[nd]?aquilo|àquel[ea]s?|aqui|aí|ali|lá)(?!\p{L})/iu;

/** "Só" is "only" and "just", in the middle of the sentence or before a quantity. Before a subject and in "the only one" it is "only"; before an order, "just". */
const SO = /(?<!\p{L})(?:só|apenas|somente)(?!\p{L})/iu;
const ONLY = /(?<!^)(?<!\b(?:the|an|my|your|his|her|our|their|if|not) )\bonly\b(?! (?:if|when|then|after|because|until|i|you|he|she|it|we|they)\b)|^only(?= (?:\d|a (?:few|little)\b|one\b))/g;

/** "Vou fazer" and "farei": English takes "will" or "be going to". */
const FUTURE = /(?<!\p{L})(?:vou|vai|vamos|vão)(?: \p{L}+){0,3}? \p{L}*(?:[aei]r|ôr)(?!\p{L})|\p{L}{2,}(?:rá|rão|rei|remos)(?!\p{L})/iu;
const BETWEEN = "((?: (?!(?:am|is|are)\\b)[\\w']+){0,4}?)", GOING = new RegExp(`((?:[\\w']+ ){0,2})\\b(am|is|are)${BETWEEN} going to (?!(?:${HAS}|an?|bed|school|church|town|college|jail)\\b)`, 'g');
const ADVERB = words('not never always probably really still also just definitely certainly finally all both');
/** One form for both: "I will call", "I am going to call" -> "I fut call". "Going to" before a place moves somebody and stays, and so does a verb that does not agree. */
const future = s => s.replace(/\bwill\b/g, 'fut').replace(GOING, (all, before, be, between) => {
  const [a, b] = before.trim().split(' ').slice(-2), last = b ?? a, inside = between.trim().split(' ').filter(Boolean), asked = inside.length > 0 && !ADVERB.has(inside[0]);
  return agrees(be, asked ? inside.filter(w => !ADVERB.has(w)).at(-1) : last ?? '', !asked && a === 'and' && !!b) ? `${before}fut${between} ` : all;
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
  ['tod[oa]s?|inteir[oa]s?', ['\\ball (day|night|morning|afternoon|evening|week|weekend|month|year|summer|winter|season)( long)?\\b', 'the whole $1']],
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
  ['ajud*', [`\\b(help(?:s|ed|ing)? (?:me|you|him|her|it|us|them|somebody|${HAS} \\w+)) out\\b(?! of\\b)`, '$1']],
  ['esque[cç]*', ['\\b(forget|forgets|forgot|forgotten|forgetting) about (it|that|this|you|him|her|them)$', '$1 $2']],
  ['menos|exceto|não ser', ['\\b((?:every|no|any)(?:body|thing)) (?:but|other than|apart from|aside from|besides) ', '$1 except ']],
].map(([said, ...rules]) => [says(said), rules.map(([x, y]) => [new RegExp(x, 'g'), y])]);

/** "Já" in a question is "yet", "ever", "already" or nothing, one of them at a time. */
const asked = s => ((s.match(/\b(?:ever|already|yet)\b/g) ?? []).length === 1 ? s.replace(/^((?:have|has) (?!not\b)(?:(?:the|my|your|his|her|our|their) )?\w+) (?:ever|already)\b/, '$1').replace(/^((?:have|has) .+) yet$/, '$1') : s);
/** "Isso", and what Portuguese leaves without a subject, is "it", "this" or "that". */
const POINTED = /\b(?:it|this|that)\b/g;
const pointed = s => ((s.match(POINTED) ?? []).length === 1 ? s.replace(new RegExp(`(?<!\\b(?:${BE}|than|like) )\\b(?:it|this|that)\\b`), 'this') : s);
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
const resumed = s => { const who = OPENING.exec(s)?.[1]; return who ? s.replace(new RegExp(`\\b(and|but|or)( then)? ${who} (?=\\w)`, 'g'), (all, link, then = '') => `${link}${then} `) : s; };

/** "By myself", "on my own" and "alone", when the person is the one of the sentence. For "a friend of mine", the Portuguese says whether it is "sozinha". */
const alone = from => s => s.replace(/\b(?:(?:all )?by (my|your|him|her|it|our|them)sel(?:f|ves)|on (my|your|his|her|its|our|their) own(?=$| (?:and|but|or|in|at|on|for|because|when|since|last|this|yesterday|today|tonight|every|now|again|after|before|until|with|here|there)\b))\b/g, (all, a, b) => (new RegExp(`\\b${SELF[a ?? b]}\\b`).test(s) || ((SELF[a ?? b] === 'she' ? /sozinha/i : /sozinho/i).test(from) && /^(?:him|her|his)$/.test(a ?? b) && !new RegExp(`\\b(?:${ONE})\\b`).test(s)) ? 'alone' : all));

/** "Like dancing" and "like to dance" say the same. "Would like" only takes the second. */
const DOING = /\b(like|love|hate|prefer|start|begin|beg[au]n|continue)(s|d|r?ed)? to (?!(?:the|an?|my|your|his|her|our|their|some|this|that|me|you|him|us|them|it)\b)([a-z]+)\b/g;
const doing = s => s.replace(DOING, (all, verb, end = '', next, at) => (/\bwould\b(?!.*\b(?:and|but|because|so|if|when)\b)/.test(s.slice(0, at)) ? all : `${verb}${end} ${ingOf(next)}`));

/** "Any" with "not" is "no": "do not have any" -> "have no". */
const none = s => s.replace(/\b(do|does|did) not have any (?=\w)/g, (all, helper) => `${HAVING[helper]} no `).replace(/\b(there (?:is|are|was|were)) not any (?=\w)/g, '$1 no ').replace(/\b(there (?:is|was)) not any(body|thing)\b/g, '$1 no$2')
  .replace(/\b(will|fut|would|could|should|might|can|must) not (\w+) any (?=\w)/g, '$1 $2 no ').replace(/\bdo not (know|want|need|see|like|say|do|have) any(body|thing|where)\b/g, '$1 no$2');
const HAVING = { do: 'have', does: 'has', did: 'had' };

/** A sentence to correct and a question about a text are in English (`true`): there is no Portuguese to say what the words could become. */
const portuguese = from => (typeof from === 'string' ? from : '');

const names = text => (text.match(/(?<=[^.!?"] )\p{Lu}[\p{L}]+/gu) ?? []).map(w => w.toLowerCase());
/** Who does it in what is said or thought: "money" in "he said that money can't swim". */
const REPORTED = new RegExp("\\b(?:says?|said|thinks?|thought|knows?|knew|hopes?|hoped|believes?|believed|means?|meant|hears?|heard|guess|feels?|felt|sees?|saw|finds?|found|notice[sd]?|realize[sd]?|forgets?|forgot|remembers?|remembered|swears?|swore|promised?|sure|glad|sorry|afraid|told \\w+) (?:that )?(\\w+) (?=(?:can|could|will|would|should|might|may|must|is|are|was|were|has|have|had|do|does|did)(?:n?'t)?\\b|won't)", 'g');
const reported = text => [...text.toLowerCase().matchAll(REPORTED)].map(([, who]) => who);
const subjects = text => `(?:${[SUBJECT, ...names(text), ...reported(text)].join('|')})\\b`;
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
    ...(from ? WHEN : []).flatMap(([said, rules]) => (said.test(from) ? rules : [])),
  ];
}
const JA = says('já'), ISSO = says('(?<!(?:além|apesar) )[nd]?isso'), POINTS_AT = says('[nd]?est[ea]s?|[nd]?isto|[nd]?aquel[ea]s?|[nd]?aquilo|àquel[ea]s?'), SOMEBODY = says('ele*|ela*|[nd]?ele*|[nd]?ela*');
/** The rules that look at the whole sentence. */
const whole = from => [resumed, doing, none, alone(from), ...(JA.test(from) ? [asked] : []), ...(HOURS.test(from) ? [clock] : []),
  ...(POINTS_AT.test(from) ? [] : ISSO.test(from) ? [pointed] : ESSE.test(from) || SOMEBODY.test(from) ? [] : [unnamed])];

/** @param {string[]} mine readings of the answer @param {string[]} theirs readings of `target` @param {string|true} from the Portuguese that was put into English, or `true` */
export function alike(mine, theirs, target, from) {
  const pt = portuguese(from), rules = rulesFor(target, pt), later = FUTURE.test(pt), looks = pt ? whole(pt) : [];
  const plain = s => looks.reduce((t, look) => look(t), rules.reduce((t, [x, y]) => t.replace(x, y), later ? future(s) : s));
  const also = t => ALSO.reduce((list, [x, y]) => list.concat(list.map(s => s.replace(x, y)).filter(s => !list.includes(s))), [t]);
  const said = new Set(mine.flatMap(m => m.split(' '))), all = theirs.flatMap(t => (pt ? rewrites(t, pt, target, said) : [t])).flatMap(also);
  return all.some(t => {
    const families = pt ? familiesOf(pt, t) : [], one = s => plain(unified(s, families)), right = one(t);
    return mine.some(m => { const mine = one(m); return mine === right || (later && mine === one(arranged(future(t), mine))); });
  });
}

/** For a comparison word by word: the word that stands for each one, for that sentence. */
export function headsFor(target, from) {
  const families = familiesOf(portuguese(from), target.toLowerCase());
  return w => headOf(twin(w), families);
}
/** Words that the expected sentence does not have and could have. */
export const wordsFor = (target, from) => wordsOf(familiesOf(portuguese(from), target.toLowerCase())).flatMap(w => w.split(' '));
