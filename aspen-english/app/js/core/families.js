// One word of Portuguese, several of English: "mala" is a suitcase and a bag. Pure functions, no DOM.
// Works on readings of core/check.js (small letters, no marks, contractions in full, numbers in figures), and only when the Portuguese has the word.
import { sOf, ingOf, edOf } from './tenses.js';
import { third } from './agree.js';

/** What goes up and down: "os preços caíram". A box, "caixa", does not. */
const PRICED = '(?:preços?|aç(?:ão|ões)|mercados?|dólar*|vendas?|juros|taxas?|salários?|lucros?|alugu(?:el|éis)|gasolina|inflação|custos?|número*)(?: \\p{L}+){0,3}? ';
const FALLS = `${PRICED}(?!caix)(?:ca[ií]*|caem)`, RISES = `${PRICED}(?:sub*|aument*|cresc*)`, RAISES = '(?:sub*|aument*) (?:\\p{L}+ ){0,2}?(?:preços?|juros|taxas?|salários?|alugu(?:el|éis)|impostos?)';
/** What somebody raises, and nobody "rises": "its prices", "the rent again". Before a verb it is another sentence: "when rates rose, the prices fell". */
const THESE_PRICES = '(?:(?:the|my|your|his|her|its|our|their) )?(?:\\w+ )?(?:prices?|rates?|wages?|tax(?:es)?|rents?|salar(?:y|ies))(?=$| (?:and|but|or|because|when|again|so|in|on|at|last|this|every|yesterday|by|to|too|after|before|for|from|for)\\b)';
/** The verbs after which "rápido" says how something is done. */
const QUICKLY = '(?:cresc*|dirig*|fal*|corr*|ca[ií]*|and*|com[aei]*|aprend*|pass*|mud*|vend*|trabalh*|respond*|desc*|acontec*|termin*|v[aá]|vai|foi|beb*|escrev*|leia*|leu)(?: (?:muito|tão|mais|bem|bastante))? (?:rápido|depressa)|rapidamente|rapidinho';

/**
 * Each row: what the Portuguese says; what English may say for it, the first one standing for all; where that does not go.
 * In Portuguese, "*" is any ending. In English, "gift+" is one and more than one, "look~" a verb in all its forms, "speak~spoke~spoken" one that is irregular, "hard/harder/hardest" forms in the same order.
 * "in|to _ at" leaves alone what comes after "in" and "to" or before "at", and a "$" in the last place, what ends the sentence. "!not" leaves alone the whole sentence that has it.
 * "turn~ <down>" has a piece that goes after a pronoun: "she turned it down", and never "she turned down it".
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
péssim*; terrible|very bad|really bad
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
pare[cç]*; look~|seem~; _ at|for|to|that|i|you|he|she|it|we|they|there|nobody|somebody|everybody
brinc*; joking|kidding; _ me|you|him|her|us|them
consert*; fix~|repair~
ador*; love~|adore~
odei*|odi*|detest*; hate~|detest~
fi(?:c(?!h)|qu)*|permane[cç]*|continu*; stay~|remain~
desculpa*; apologize~|say~said~said sorry; !i say sorry
dormir|deitar; go~went~gone to bed|go~went~gone to sleep
passea*|caminhada|volta; go~went~gone for a walk|take~took~taken a walk
banho; take~took~taken a shower|have~had~had a shower|shower~
café da manhã; have~had~had breakfast|eat~ate~eaten breakfast
almoç*; have~had~had lunch|eat~ate~eaten lunch
jant*; have~had~had dinner|eat~ate~eaten dinner
loja*; store+|shop+
mar|oceano; sea+|ocean+
pista*; run+|trail+|slope+
bolsas?; bag+|purse+|handbag+
trenós?; sled+|sleigh+|sledge+
cafeteir*; coffee maker+|coffee machine+
ação|ações; stock+|share+
estados unidos|eua; the united states|the us|the usa|the states|america
gasolina; gas|petrol
banheira*; bathtub+|tub+|bath+
quinta(?:l|is); yard+|backyard+|back yard+
relógio*; clock+|watch+; alarm _
vagas?; parking space+|parking spot+
sapos?; frog+|toad+
fábric*; factory+|plant+
enterr*; funeral+|burial+
coleg*; coworker+|colleague+|co worker+
funcionári*; employee+|worker+
especialista*; expert+|specialist+
discuss(?:ão|ões); argument+|discussion+|debate+
faculdade*|universidade*; college+|university+
cinema*; the movies|the movie theater|the cinema|the theater
médic*; doctor+|physician+
cargos?; job+|position+
aulas?; class/classes|lesson+; in _
provas?|exames?; test+|exam+
palavras cruzadas; crossword puzzle+|crossword+
juros; interest rates|rates
longo prazo; long term|long run; !invest|invests|invested|investing|investment|investments
despedida*; goodbye+|farewell+
explos*; explosion+|blast+
trein(?:ar|ei|ou|a|am|aram|ava|avam|ando|e|em); practice~|train~; _ my|your|his|her|our|their|the
machu[cq]*; injure~|hurt~hurt~hurt
observ*; watch~|observe~
reform*; renovate~|remodel~
analis*; analyze~|examine~|review~
resolv*; solve~|resolve~|fix~|sort~ <out>|work~ <out>
pens*; think~thought~thought about|think~thought~thought of; _ it|that|this|what|how|whether
assassin*; murderer+|killer+
centavo*; cent+|penny+
gorro*; hat+|beanie+|cap+
copos?; glass/glasses|cup+
avó|vovó; grandmother+|grandma+
avô|vovô; grandfather+|grandpa+
motor*; engine+|motor+
lá fora; outside|outdoors|out there
aqui fora; outside|outdoors|out here
perceb*; notice~|realize~
respond*; answer~|reply~|respond~; _ to|the|an?|my|your|his|her|its|our|their|this|that|these|those|it|me|you|him|us|them|no|some|any|all|every|each|for|questions?|\\d+
suport*|aguent*|atur*|toler*; stand~stood~stood|bear~bore~borne|handle~|tolerate~|put~put~put up with
acend*|apag*|desligu?*|ligu?*; turn~|switch~
come[çc]*; start~|begin~began~begun; _ (?:an?|the|my|your|his|her|our|their) (?:business|company|family|fight|fire|war|car)
fech*; close~|shut~shut~shut; _ down
acontec*; happen~|occur~
ganh*(?=.+ (?:dinheiro|dólar*|muito|pouco|mais|menos|bem|mal|por|salário|mil|milh*)(?!\\p{L})); make~made~made|earn~
louça; wash~ the dishes|do~did~done the dishes
conven[cç]*; convince~|persuade~
irrit*; annoy~|irritate~|bother~
grit*; shout~|yell~|scream~
apare[cç]*; appear~|show~ up|turn~ up
invent*; invent~|make~made~made <up>
devolv*; return~|give~gave~given <back>
recus*; refuse~|turn~ <down>|decline~|reject~; _ to
cheg* (?:em|para|pra|a) casa; get~got~gotten home|arrive~ home|come~came~come home
cheg*; arrive~|come~came~come|get~got~gotten here|get~got~gotten there|arrive~ here|arrive~ there|come~came~come here|show~ up; _ to|at|in|into|on|onto|home|from|with|as|back|up|down|out|off|over|across|around|along|through|true|here|there
cheg*; get~got~gotten to|arrive~ at|reach~; _ (?!(?:the|my|your|his|her|its|our|their|this|that)\\b)\\w+|(?:my|your|his|her|our|their) (?:wife|husband|mother|father|brother|sister|boss|friends?)
apert*; press~|push~
chor*; cry~|weep~wept~wept
receb*; receive~|get~got~gotten
escolh*; choose~chose~chosen|pick~|select~; _ up|out
despenc*; plunge~|plummet~|collapse~|crash~|tumble~|nosedive~
dispar*; soar~|skyrocket~|shoot~shot~shot up
quebr*|fali*; fail~|go~went~gone bankrupt|go~went~gone under|go~went~gone broke|go~went~gone bust|collapse~
me pergunt*|pergunt*-me; wonder~|ask~ myself
imped*; prevent~|stop~|keep~kept~kept
fi(?:c(?!h)|qu)*; get~got~gotten|become~became~become|grow~grew~grown; _ to|the|an?|my|your|his|her|its|our|their|it|me|you|him|us|them|up|in|out|off|on|home|here|there|back|into|away|this|that|these|those|some|any|no|over|i|he|she|we|they|and|but|or|because|when|while|until|by|at|for|since|from|every|last|$
divert* (?:muito|bastante|demais|tanto); have~had~had a great time|have~had~had a lot of fun|have~had~had lots of fun|have~had~had so much fun|have~had~had a really good time
entr(?:ar|ou|o|a|am|aram|ava|avam|ando|em|e|ei|amos); enter~|come~came~come into|go~went~gone into|walk~ into|get~got~gotten into|step~ into|come~came~come in|go~went~gone in|walk~ in|get~got~gotten in|step~ in; !car|cars|taxi|cab|truck|van|boat
(?:ir|ido|indo|vou|vai|vamos|vão|vá|fui|foi|fomos|foram|ia|iam|for|forem|fosse|saiu|saíram|sair) embora|se (?:foi|foram); leave~left~left|go~went~gone away|get~got~gotten going|take~took~taken off|get~got~gotten out of here; _ the|an?|my|your|his|her|its|our|their|it|me|him|us|them|home|town|school|work
${FALLS}; fall~fell~fallen|drop~|go~went~gone down|come~came~come down|decrease~|decline~; _ into|out|off|asleep|apart|behind|down|in love
${RISES}; rise~rose~risen|go~went~gone up|increase~|climb~; _ ${THESE_PRICES}
${RAISES}; increase~|raise~|put~put~put <up>
comov*; moving|touching
comov*; moved|touched
preocup*; worried|concerned
em silêncio|quiet[oa]s?|calad*|silencios*; quiet/quieter/quietest|silent
trist*; sad/sadder/saddest|unhappy/unhappier/unhappiest
barat[oa]s?; cheap/cheaper/cheapest|inexpensive/less expensive/least expensive
car[oa]s?; expensive/more expensive/most expensive|costly/costlier/costliest|pricey/pricier/priciest
bob*|besteira*|tol[oa]*|idiot*|burr*; silly|foolish|stupid|dumb
aqui perto|perto daqui|por perto; near here|nearby|around here|close by
mais cedo; earlier|early
mais devagar; more slowly|slower
mais tarde; later|later on; sooner or|even|much|a little|got|get|gets|getting|become|became _
depois(?! (?:d*|que)(?!\\p{L})); later|later on|afterward
logo depois(?! (?:d*|que)(?!\\p{L})); soon after|shortly after|soon afterward|shortly afterward|right after|soon thereafter|shortly thereafter
logo depois (?:d*|que); right after|shortly after|soon after|just after
assim que|logo que; as soon as|once|the minute|the moment|the second|the instant
sem querer|por engano|por acidente; by mistake|by accident|accidentally|unintentionally|without meaning to
agora(?! mesmo); now|right now; by|until|from|just _ on|that
realmente|de verdade; really|truly
provavelmente; probably|likely|most likely
com certeza|certamente|sem dúvida; definitely|certainly
${QUICKLY}; fast/faster/fastest|quickly/more quickly|rapidly/more rapidly
baix(?:o|inho); quietly/more quietly|softly/more softly|in a low voice
mal(?!-); badly|poorly
em teoria|teoricamente; in theory|theoretically
quase (?:nenhum*|não|nada); hardly any|almost no|barely any
desde que|contanto que; as long as|so long as|provided|provided that|providing|providing that|on condition that
cedo; too early|too soon
chei* d*; full of|filled with
últim[oa]s?; last|final; at _ night|week|month|year|time|weekend|summer|winter|spring|fall|few|two|three|couple|\\d+
embaixo d*|debaixo d*; under|underneath|beneath
parabéns; congratulations|congrats
cuidado; look out|watch out|be careful; _ for|with
[oa]s que|aquel*s que; the ones|those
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
const HELPER = 'have|has|had|having|be|been|being|am|is|are|was|were', OPENS = 'and|but|or|that|who|which|when|if|because|so|before|after|how|what|why|where';
/** Where a participle stands: "has already spoken", "have you ever spoken", "she had her heart broken". */
const AFTER_HELPER = new RegExp([`\\b(?:${HELPER}|get|gets|got|getting)(?: (?:not|never|always|just|ever|also|all|both|still|been|being|already|often|\\w+ly))* $`,
  `^(?:(?:what|which|who|whose|where|when|why|how)(?: \\w+){0,3}? )?(?:${HELPER})(?: (?!(?:${OPENS})\\b)[\\w']+){1,4} $`,
].join('|'));
/** The same after somebody or something: "she had her heart broken". What only somebody does by themselves is not done to anything: "the children have left, the house began to talk". */
const AFTER_THING = new RegExp(`\\b(?:have|has|had|having|get|gets|got|getting|want|need|see|saw|seen|hear|heard|keep|kept|leave|left|find|found)(?: (?!(?:${OPENS}|i|you|he|she|it|we|they|to|nobody|somebody|everybody)\\b)[\\w']+){1,4} $`), BY_ITSELF = /^(?:begin|become|grow|go|come|rise|fall)\b/;
/** "The call", "his return": the same word as a verb, and it is a noun. */
const AFTER_DETERMINER = /\b(?:the|an?|my|your|his|its|our|their|this|no|any|some|every|each) $/;
/** "To shut", "did the man shut", "shut the door!": the bare verb. */
const AFTER_BARE = /(?:^|\b(?:to|please|(?:let|make|makes|made|help|helps|helped)(?: [\w']+)?|(?:do|does|did|can|could|will|would|fut|should|must|may|might|better|rather)(?: (?!(?:and|but|or|that|who|which|when|if|because|so|before|after|have|be|been)\b)[\w']+){0,4}) )$/;
/** A Portuguese verb in the past. "-amos" says nothing: "fechamos" is now and then. */
const PAST = /(?:ei|ou|eu|iu|[aeií]ram|[aeí]ste|ava|avam|iam?|foi)$/i;

const FAMILIES = ROWS.map(([said, words, where = '']) => {
  const names = words.split('|'), members = names.map(w => formsOf(w.replace(/[<>]/g, ''))), verbs = VERB.test(words), places = new Map();
  members.forEach((forms, m) => forms.forEach((f, n) => { if (!places.has(f)) places.set(f, { m, n }); }));
  const split = names.flatMap((w, m) => (w.includes('<') ? members[m] : [])).map(f => f.split(' ')), parts = n => [...new Set(split.map(f => f[n]))].join('|');
  const any = [...places.keys()].sort((a, b) => b.length - a.length).map(f => (split.some(x => x.join(' ') === f) ? `${f}(?! (?:it|them|me|you|him|us)\\b)` : f)).join('|');
  const [before, after] = where.startsWith('!') ? [] : where.split('_').map(x => x.trim());
  return { said: says(said), members, verbs, places, never: where.startsWith('!') && new RegExp(`\\b(?:${where.slice(1)})\\b`),
    split: split.length > 0 && new RegExp(`\\b(${parts(0)}) (it|them|me|you|him|us|her) (${parts(1)})(?!\\w)`, 'g'),
    any: new RegExp(`${before ? `(?<!\\b(?:${before}) )` : ''}\\b(?:(an?) )?(${any})(?!\\w)${after ? `(?! (?:${after.replace('|$', '')})\\b)${after.endsWith('|$') ? '(?!$)' : ''}` : ''}`, 'g') };
});

/** The families whose word a sentence in Portuguese has, and whether that word is a verb in the past. The same sentence is asked about many times in a row. */
let last = {};
const opened = from => FAMILIES.flatMap(f => { const word = f.said.exec(from)?.[0]; return word === undefined ? [] : [{ ...f, past: PAST.test(word) }]; });
const openTo = from => (last.from === from ? last.open : (last = { from, open: opened(from) }).open);
/** The families that a pair opens: the Portuguese has the word, and the English does not set one of them against another. */
export function familiesOf(from, target) {
  const used = f => [...[...target.matchAll(f.any)].map(([, , w]) => w), ...(f.split ? [...target.matchAll(f.split)].map(([, verb, , piece]) => `${verb} ${piece}`) : [])].flatMap(w => f.places.get(w)?.m ?? []);
  return openTo(from).filter(f => !(f.never && f.never.test(target)) && new Set(used(f)).size === 1);
}

/** Which form of the verb it is there: 0 the bare one, 1 -s, 2 -ing, 3 the past, 4 the participle. Nothing when English does not have it there: "has spoke". */
function formAt(forms, n, before, past) {
  const helped = (AFTER_HELPER.test(before) || (!BY_ITSELF.test(forms[0]) && AFTER_THING.test(before))) && !AFTER_BARE.test(before);
  if (n === 1 || n === 2) return n;
  if (helped) return forms[4] === forms[n] ? 4 : n === 0 ? 0 : undefined;
  if (forms[3] !== forms[n]) return n === 0 ? 0 : undefined;
  // "Shut" is now and then: what comes before says which, or the Portuguese.
  return n === 0 && (AFTER_BARE.test(before) || !(past || third(before.trim().split(' ').at(-1)))) ? 0 : 3;
}

/** The first word of the family in the form that another one has there. Nothing when English does not have that form there. */
function firstFor(f, word, before, article) {
  const place = f.places.get(word);
  if (!place) return undefined;
  const { m, n } = place, forms = f.members[m];
  if (f.verbs && n < 2 && (article || AFTER_DETERMINER.test(before))) return undefined;
  const form = f.verbs && forms.length > 1 ? formAt(forms, n, before, f.past) : n;
  return form === undefined ? undefined : f.members[0][form] ?? f.members[0][0];
}

/** Every word of those families turned into the first one. A form that English does not have there stays: "a intelligent man", "has spoke". */
export const unified = (s, families) => families.reduce((before, f) => {
  const text = f.split ? before.replace(f.split, (all, verb, who, piece, at) => { const one = firstFor(f, `${verb} ${piece}`, before.slice(0, at)); return one ? `${one} ${who}` : all; }) : before;
  return text.replace(f.any, (all, article, word, at) => {
    if (article && (article === 'an') !== vowel(word)) return all;
    const one = firstFor(f, word, text.slice(0, at), article);
    if (one === undefined) return all;
    return article ? `${vowel(one) ? 'an' : 'a'} ${one}` : one;
  });
}, s);

/** Every word that these families can put in the place of another. */
export const wordsOf = families => families.flatMap(f => f.members.flat());
/** The word that stands for this one. */
export const headOf = (w, families) => families.reduce((x, f) => { const p = f.places.get(x); return p ? f.members[0][p.n] ?? f.members[0][0] : x; }, w);
