// One word of Portuguese, several of English: "mala" is a suitcase and a bag. Pure functions, no DOM.
// Works on readings of core/check.js (small letters, no marks, contractions in full, numbers in figures), and only when the Portuguese has the word.
import { sOf, ingOf, edOf } from './tenses.js';

/**
 * Each row: what the Portuguese says; what English may say for it, the first one standing for all; where that does not go.
 * In Portuguese, "*" is any ending. In English, "gift+" is one and more than one, "look~" a verb in all its forms, "speak~spoke~spoken" one that is irregular, "hard/harder/hardest" forms in the same order.
 * "in|to _ at" leaves alone what comes after "in" and "to" or before "at". "!not" leaves alone the whole sentence that has it.
 */
const ROWS = `
de novo|novamente|outra vez|mais uma vez; again|once more|one more time; !not|never|nobody
imediatamente|na mesma hora|na hora; right away|immediately|at once|straight away|instantly
de vez em quando; from time to time|once in a while|every once in a while|every now and then|now and then|every so often|occasionally
geralmente|normalmente|costum*; usually|normally|generally|typically
frequentemente|com frequência|muitas vezes; often|frequently
por exemplo; for example|for instance
de repente; suddenly|all of a sudden
hoje em dia; these days|nowadays
(?:há|faz) (?:muito|muitos) (?:tempo|anos)|muito tempo atrás; a long time ago|long ago
por causa d*; because of|due to|on account of
apesar d*; despite|in spite of
embora|apesar de|ainda que; although|though|even though
como se; as if|as though|like
duas vezes; twice|2 times
(?<!ontem |hoje )à noite|de noite; in the evening|at night; !sleeps?
ontem (?:à|de) noite|noite passada; last night|yesterday evening
hoje (?:à|de) noite|esta noite; tonight|this evening
de férias; on vacation|on holiday
outra pessoa; somebody else|another person
inteligente*|espert*; smart/smarter/smartest|intelligent/more intelligent/most intelligent|clever/cleverer/cleverest|bright/brighter/brightest; _ money
ric[oa]s?; rich/richer/richest|wealthy/wealthier/wealthiest
estranh*|esquisit*; strange/stranger/strangest|weird/weirder/weirdest|odd/odder/oddest
difíc*; hard/harder/hardest|difficult/more difficult/most difficult|tough/tougher/toughest
terríve*|horríve*|péssim*; terrible|horrible|awful|dreadful
ótim*|excelente*; great|excellent
incríve*|maravilhos*|fantástic*; great|amazing|incredible|wonderful|awesome|fantastic|unbelievable|marvelous
bonit*|lind*; beautiful/more beautiful/most beautiful|pretty/prettier/prettiest|lovely/lovelier/loveliest|gorgeous/more gorgeous/most gorgeous
legal|legais|bacana*; cool/cooler/coolest|nice/nicer/nicest|great/greater/greatest
gentil|gentis|amáve*; kind/kinder/kindest|nice/nicer/nicest
maior|maiores|grandes?(?=[,.!?;:]|$| (?:que|do|demais|e|para|com|na|no|de|em|mas|porque|como|assim|hoje)(?!\\p{L})); big/bigger/biggest|large/larger/largest
cidades?; town+|city+; in|to|into|around|out of|leave|leaves|left|leaving _
presentes?; gift+|present+
client*; customer+|client+
empresas?; company+|firm+|business+
advogad*; lawyer+|attorney+
polícia; police|cops
policia(?:l|is); police officer+|cop+
viage(?:m|ns); trip+|journey+
malas?; suitcase+|bag+
bagage*; luggage|baggage
casacos?; coat+|jacket+
erros?; mistake+|error+
chão; floor|ground
quartos?; room+|bedroom+
homem|homens|caras?|sujeit*; man/men|guy/guys
senhoras?; lady/ladies|woman/women
estradas?|rodovias?; road+|highway+
jantar|janta; dinner|supper
filas?; line+|queue+; in|on _
elevador*; elevator+|lift+
apartament*; apartment+|flat+
outono; fall|autumn
caminh(?:ão|ões); truck+|lorry+
calçadas?; sidewalk+|pavement+
biscoitos?|bolachas?; cookie+|biscuit+
metrô; subway|underground|tube
banheir*; bathroom+|restroom+|toilet+|washroom+
celular*; phone+|cell phone+|mobile phone+|mobile+|cell+
telefones?; phone+|telephone+
farmácia*; drugstore+|pharmacy+|chemist's
futebol; soccer|football
lixo; trash|rubbish
lixeiras?|latas? de lixo; trash can+|bin+|trash bin+
estacionament*; parking lot+|car park+
calças?; pants|trousers
supermercad*; supermarket+|grocery store+
remédio*; medicine+|medication+
tênis; sneakers|tennis shoes|trainers|running shoes
carteiros?; mailman/mailmen|mail carrier+|letter carrier+|postman/postmen
correio*; mail|post
batatas? fritas?; fries|french fries|chips
balas?|doces?; candy|sweets
torneira*; faucet+|tap+
lanterna*; flashlight+|torch+
telefonemas?|ligaç(?:ão|ões); call+|phone call+
procur*; look~ for|search~ for
fal*|convers*; talk~|speak~spoke~spoken; _ up|out|for|(?:[\\w']+ ){0,3}(?:english|portuguese|spanish|french|german|italian|greek|latin|japanese|chinese|mandarin|korean|vietnamese|thai|hindi|gujarati|arabic|hebrew|turkish|russian|ukrainian|polish|czech|hungarian|romanian|dutch|danish|swedish|norwegian|finnish|languages?)
lig(?:ar|ou|uei|o|a|am|aram|ava|avam|ue|uem|ando|aria|ado)|telefon(?:ar|ou|ei|am|aram|ava|avam|ando); call~|phone~|telephone~
volt*; return~|come~came~come back
volt*; return~|go~went~gone back
compr*; buy~bought~bought|purchase~
parec*; look~|seem~; _ at|for|to
brinc*; joking|kidding
consert*; fix~|repair~
ador*; love~|adore~
odei*|odi*|detest*; hate~|detest~
fic*|permanec*|continu*; stay~|remain~
desculpa*; apologize~|say~said~said sorry; !i say sorry
dormir|deitar; go~went~gone to bed|go~went~gone to sleep
passea*|caminhada|volta; go~went~gone for a walk|take~took~taken a walk
banho; take~took~taken a shower|have~had~had a shower|shower~
café da manhã; have~had~had breakfast|eat~ate~eaten breakfast
almoç*; have~had~had lunch|eat~ate~eaten lunch
jant*; have~had~had dinner|eat~ate~eaten dinner
`.trim().split('\n').map(row => row.split('; '));

const VERB = /^([a-z]+)~(?:([a-z]+)~([a-z]+))?/;
/** The forms of one word or phrase, always in the same order. Of a verb: base, -s, -ing, past, participle. */
export function formsOf(word) {
  const [verb, base, past, participle] = VERB.exec(word) ?? [];
  if (verb) return [base, sOf(base), ingOf(base), past ?? edOf(base), participle ?? edOf(base)].map(f => f + word.slice(verb.length));
  return word.endsWith('+') ? [word.slice(0, -1), sOf(word.slice(0, -1))] : word.split('/');
}

/** A piece of Portuguese anywhere in the sentence, as a whole word. "*" is any ending. */
export const says = s => new RegExp(`(?<!\\p{L})(?:${s.replaceAll('*', '\\p{L}*')})(?!\\p{L})`, 'iu');
/** "An hour", "a European": the article goes by the sound of the next word. */
const vowel = w => /^(?:hour|honest|honor|heir|(?!uni|us[eu]|eur|one\b|once\b)[aeiou])/.test(w);
const AFTER_HELPER = /\b(?:have|has|had|having|be|been|being|am|is|are|was|were)(?: (?!(?:and|but|or|that|who|which|when|if|because|so|before|after)\b)[\w']+){0,3} $/;
/** "The call", "his return": the same word as a verb, and it is a noun. */
const AFTER_DETERMINER = /\b(?:the|an?|my|your|his|its|our|their|this|no|any|some|every|each) $/;

const FAMILIES = ROWS.map(([said, words, where = '']) => {
  const members = words.split('|').map(formsOf), verbs = VERB.test(words), places = new Map();
  members.forEach((forms, m) => forms.forEach((f, n) => { if (!places.has(f)) places.set(f, { m, n }); }));
  const any = [...places.keys()].sort((a, b) => b.length - a.length).join('|'), [before, after] = where.startsWith('!') ? [] : where.split('_').map(x => x.trim());
  return { said: says(said), members, verbs, places, never: where.startsWith('!') && new RegExp(`\\b(?:${where.slice(1)})\\b`),
    any: new RegExp(`${before ? `(?<!\\b(?:${before}) )` : ''}\\b(?:(an?) )?(${any})(?!\\w)${after ? `(?! (?:${after})\\b)` : ''}`, 'g') };
});

/** The families whose word a sentence in Portuguese has. The same sentence is asked about many times in a row. */
let last = {};
const openTo = from => (last.from === from ? last.open : (last = { from, open: FAMILIES.filter(f => f.said.test(from)) }).open);
/** The families that a pair opens: the Portuguese has the word, and the English does not set one of them against another. */
export function familiesOf(from, target) {
  return openTo(from).filter(f => !(f.never && f.never.test(target)) && new Set([...target.matchAll(f.any)].map(([, , w]) => f.places.get(w).m)).size === 1);
}

/** Every word of those families turned into the first one. A form that English does not have there stays: "a intelligent man", "has spoke". */
export const unified = (s, families) => families.reduce((text, f) => text.replace(f.any, (all, article, word, at) => {
  const { m, n } = f.places.get(word), forms = f.members[m], before = text.slice(0, at);
  if (article && (article === 'an') !== vowel(word)) return all;
  let form = n;
  if (f.verbs && n < 2 && (article || AFTER_DETERMINER.test(before))) return all;
  if (f.verbs && n > 2) {
    const helped = AFTER_HELPER.test(before);
    if (forms[3] !== forms[4] && helped !== (n === 4)) return all;
    form = helped ? 4 : 3;
  }
  const one = f.members[0][form] ?? f.members[0][0];
  return article ? `${vowel(one) ? 'an' : 'a'} ${one}` : one;
}), s);

/** Every word that these families can put in the place of another. */
export const wordsOf = families => families.flatMap(f => f.members.flat());
/** The word that stands for this one. */
export const headOf = (w, families) => families.reduce((x, f) => { const p = f.places.get(x); return p ? f.members[0][p.n] ?? f.members[0][0] : x; }, w);
