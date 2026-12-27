// The bench of the helper verbs: one sentence, and what happens to its pieces when it is denied, asked, answered or insisted on.
// The Portuguese beside it shows where our language keeps the same information: most of the time, in the ending of the verb.
import { loose, shuffle } from './steps.js';

/** A regular verb, an irregular one, and be, that calls no helper. In Portuguese, the endings are for eu, você or ela, nós, eles. */
export const VERBS = {
  work: { past: ['work', 'ed'], pp: 'worked', pt: { name: 'trabalhar', stem: 'trabalh', now: 'o a amos am', did: 'ei ou amos aram', then: 'ava ava ávamos avam', would: 'aria aria aríamos ariam', maybe: 'e e emos em', ing: 'ando', pp: 'ado' } },
  eat: { past: ['ate'], pp: 'eaten', pt: { name: 'comer', stem: 'com', now: 'o e emos em', did: 'i eu emos eram', then: 'ia ia íamos iam', would: 'eria eria eríamos eriam', maybe: 'a a amos am', ing: 'endo', pp: 'ido' } },
  be: { pp: 'been', pt: { name: 'estar', stem: 'est', now: 'ou á amos ão', did: 'ive eve ivemos iveram', then: 'ava ava ávamos avam', would: 'aria aria aríamos ariam', maybe: 'eja eja ejamos ejam', pp: 'ado' } },
};
export const WHO = ['I', 'You', 'She', 'We', 'They'];
/** The place of a person among the Portuguese endings. */
const PLACE = { I: 0, You: 1, She: 1, We: 2, They: 3 };
const EU = { I: 'Eu', You: 'Você', She: 'Ela', We: 'Nós', They: 'Eles' };
const BE = { I: 'am', You: 'are', She: 'is', We: 'are', They: 'are' }, WAS = { I: 'was', You: 'were', She: 'was', We: 'were', They: 'were' };

/** The helpers in the order of the bench, the names they have there, and the page that explains each one. */
export const HELPERS = [
  { key: 'present', name: 'do, does', page: 'do' }, { key: 'past', name: 'did', page: 'do' },
  { key: 'now', name: 'am, is, are', page: 'be' }, { key: 'then', name: 'was, were', page: 'be' },
  { key: 'have', name: 'have, has', page: 'have' }, { key: 'had', name: 'had', page: 'have' },
  ...['will', 'would', 'can', 'could', 'may', 'might', 'must', 'should'].map(key => ({ key, name: key, page: { might: 'may' }[key] ?? key })),
  { key: 'going', name: 'going to', page: 'to' }, { key: 'have-to', name: 'have to', page: 'must' }, { key: 'used-to', name: 'used to', page: 'to' },
];
/** With be as the verb, the two simple tenses are be itself, and the open action does not apply. */
export const helpersFor = verb => (verb === 'be' ? HELPERS.filter(x => !['now', 'then'].includes(x.key)).map(x => (x.key === 'present' ? { ...x, name: 'am, is, are', page: 'be' } : x.key === 'past' ? { ...x, name: 'was, were', page: 'be' } : x)) : HELPERS);
/** A helper that would be alone on its page brings the ones it is compared with. */
const BESIDE = { will: ['would'], would: ['will'], can: ['could'], could: ['can'], should: ['must', 'have-to'] };
/** The helpers that go on the bench of a page. With be as the verb, the page of do has none. */
export const helpersOnPage = (page, verb) => {
  const all = helpersFor(verb), own = all.filter(x => x.page === page);
  return own.length ? [...own, ...(BESIDE[page] ?? []).map(k => all.find(x => x.key === k))] : [];
};

const cap = s => s[0].toUpperCase() + s.slice(1);
const inner = who => (who === 'I' ? 'I' : who.toLowerCase());
const cut = (word, end) => ({ t: word.slice(0, -end.length), end });

/** The pieces of the sentence without the subject: the helper, if there is one, and what comes after it. */
function pieces(helper, who, verb, bare) {
  const she = who === 'She', base = { k: 'verb', t: verb }, be = verb === 'be', aux = (t, end) => ({ k: 'aux', ...(end ? cut(t, end) : { t }) }), to = { k: 'to', t: 'to' };
  const does = she ? aux('does', 's') : aux('do'), did = aux('did', 'd');
  switch (helper) {
    case 'present': return be ? [aux(BE[who])] : bare ? [does, base] : [null, { k: 'verb', t: verb, ...(she && { end: 's' }) }];
    case 'past': return be ? [aux(WAS[who])] : bare ? [did, base] : [null, { k: 'verb', t: VERBS[verb].past[0], ...(VERBS[verb].past[1] && { end: VERBS[verb].past[1] }) }];
    case 'now': case 'then': return be ? null : [aux((helper === 'now' ? BE : WAS)[who]), { k: 'verb', t: verb, end: 'ing' }];
    case 'have': return [she ? aux('has', 's') : aux('have'), { k: 'verb', t: VERBS[verb].pp }];
    case 'had': return [aux('had'), { k: 'verb', t: VERBS[verb].pp }];
    case 'going': return [aux(BE[who]), { k: 'semi', t: 'going' }, to, base];
    case 'have-to': return bare ? [does, { k: 'semi', t: 'have' }, to, base] : [null, { k: 'semi', ...(she ? cut('has', 's') : { t: 'have' }) }, to, base];
    case 'used-to': return bare ? [did, { k: 'semi', t: 'use' }, to, base] : [null, { k: 'semi', t: 'use', end: 'd' }, to, base];
    default: return [aux(helper), base];
  }
}

const whole = p => p.t + (p.end ?? '');
export const written = list => list.map(whole).join(' ').replace(/ ([.?!])/g, '$1').replace('can not', 'cannot');

function english(helper, form, who, verb) {
  const [aux, ...rest] = pieces(helper, who, verb, form !== '+') ?? [], tail = [...rest, { k: 'rest', t: 'here' }, { k: 'stop', t: { '?': '?', '!': '!' }[form] ?? '.' }];
  if (form === '?') return [{ ...aux, t: cap(aux.t) }, { k: 'who', t: inner(who) }, ...tail];
  return [{ k: 'who', t: who }, ...(aux ? [form === '!' ? { ...aux, strong: true } : aux] : []), ...(form === '-' ? [{ k: 'not', t: 'not' }] : []), ...tail];
}

const JOINED = { am: "'m", is: "'s", are: "'re", has: "'s", have: "'ve", had: "'d", will: "'ll", would: "'d" };
const NOT = { will: "won't", can: "can't", may: null, might: null, must: null };
const withNot = aux => (aux in NOT ? NOT[aux] : `${aux}n't`);
/** The way it comes out in conversation, or null when nothing joins. A question and an insistence keep the helper whole. */
export function spoken({ en, form }) {
  const [who, aux, ...rest] = en, say = (...list) => list.map(x => (typeof x === 'string' ? x : whole(x))).join(' ').replace(/ ([.?!])/g, '$1');
  if (!['+', '-'].includes(form) || aux.k !== 'aux') return null;
  const word = whole(aux);
  if (form === '+') return JOINED[word] ? say(`${who.t}${JOINED[word]}`, ...rest) : null;
  if (word === 'am') return say(`${who.t}'m`, ...rest);
  return withNot(word) && say(who, withNot(word), ...rest.slice(1));
}

/* Portuguese */

const row = s => s.split(' ');
const ESTA = row('estou está estamos estão'), ESTAVA = row('estava estava estávamos estavam'), VAI = row('vou vai vamos vão'), TINHA = row('tinha tinha tínhamos tinham');
const TEM = row('tenho tem temos têm'), PRECISA = row('preciso precisa precisamos precisam'), PODE = row('posso pode podemos podem'), PODERIA = row('poderia poderia poderíamos poderiam');
const DEVE = row('devo deve devemos devem'), DEVERIA = row('deveria deveria deveríamos deveriam'), COSTUMAVA = row('costumava costumava costumávamos costumavam');
/** The helpers that have a helper in Portuguese too, which also answers alone. */
const SAME = { now: ESTA, then: ESTAVA, will: VAI, going: VAI, can: PODE, could: PODERIA, should: DEVERIA };

/** What goes between the person and "aqui". What stands out does the work of the English helper. */
function middle(helper, form, p, verb) {
  const v = VERBS[verb].pt, end = kind => [v.stem, [row(v[kind])[p]]], no = form === '-' ? 'não ' : '', yet = form === '-' ? 'ainda não ' : 'já ', be = verb === 'be';
  const with_ = (word, then = v.name) => [no, [word], ` ${then}`];
  return { present: [no, ...end('now')], past: [no, ...end(be ? 'then' : 'did')], now: with_(ESTA[p], v.stem + v.ing), then: with_(ESTAVA[p], v.stem + v.ing), have: [yet, ...end('did')], had: [yet, [TINHA[p]], ` ${v.stem}${v.pp}`],
    will: with_(VAI[p]), going: with_(VAI[p]), would: [no, ...end('would')], can: with_(PODE[p]), could: with_(PODERIA[p]), must: with_(DEVE[p]), should: with_(DEVERIA[p]),
    'have-to': form === '-' ? with_(PRECISA[p]) : with_(`${TEM[p]} que`), 'used-to': be ? with_(COSTUMAVA[p]) : [no, ...end('then')] }[helper];
}
const DOUBT = { may: 'Talvez', might: 'Pode ser que' };
/** Pieces of text; the ones inside a list stand out. */
function portuguese(helper, form, who, verb, name = EU[who], p = PLACE[who]) {
  const stop = { '?': '?', '!': ', sim!' }[form] ?? '.', v = VERBS[verb].pt;
  let list;
  if (DOUBT[helper] && form !== '?') list = [[DOUBT[helper]], ` ${name.toLowerCase()} ${form === '-' ? 'não ' : ''}${v.stem}${row(v.maybe)[p]}`];
  else if (helper === 'might') list = [['Será que'], ` ${name.toLowerCase()} ${v.stem}${row(v.now)[p]}`];
  else list = [`${name} `, ...middle(helper === 'may' ? 'can' : helper, form, p, verb)];
  // Loose text that ends up side by side becomes one piece.
  return [...list, ` aqui${stop}`].filter(Boolean).reduce((out, x) => { if (typeof x === 'string' && typeof out.at(-1) === 'string') out[out.length - 1] += x; else out.push(x); return out; }, []);
}

/** The one who asks turns I into you, and you into I. */
const ASKED = { I: ['You', 'Você', 1], You: ['I', 'Eu', 0], She: ['She', 'Ela', 1], We: ['You', 'Vocês', 3], They: ['They', 'Eles', 3] };
const GUESS = ['may', 'might', 'must'];
function answers(helper, who, verb) {
  const p = PLACE[who], v = VERBS[verb].pt, be = verb === 'be', guess = GUESS.includes(helper), [other, name, q] = ASKED[who];
  // Must is a conclusion about somebody else. About oneself it is a duty, and the way out of a duty is "don't have to".
  const duty = helper === 'must' && ['I', 'We'].includes(who), asked = duty ? 'have-to' : helper === 'must' ? 'present' : guess ? 'going' : helper;
  const aux = whole(pieces(helper, who, verb, true)[0]), i = inner(who), tail = guess && be ? ' be' : '';
  const same = helper === 'have-to' ? TEM[p] : SAME[helper]?.[p];
  const again = { present: 'now', past: be ? 'then' : 'did', would: 'would', 'used-to': 'then' }[helper];
  const question = { ask: written(english(asked, '?', other, verb)), askPt: portuguese(asked, '?', other, verb, name, q).flat().join('') };
  if (duty) return { ...question, yes: `Yes, ${i} must.`, no: `No, ${i} don't have to.`, yesPt: `${cap(DEVE[p])}.`, noPt: `Não ${PRECISA[p]}.` };
  return {
    ...question,
    yes: guess ? `${who} ${aux}${tail}.` : `Yes, ${i} ${aux}.`, no: guess ? `${who} ${aux} not${tail}.` : `No, ${aux === 'am' ? "I'm not" : `${i} ${withNot(aux)}`}.`,
    yesPt: ['have', 'had'].includes(helper) ? 'Já.' : helper === 'may' ? 'Talvez.' : helper === 'might' ? 'Pode ser.' : helper === 'must' ? `${cap(DEVE[p])} ${v.name}.` : helper === 'used-to' && be ? `${cap(COSTUMAVA[p])}.` : `${cap(same ?? v.stem + row(v[again])[p])}.`,
    noPt: ['have', 'had'].includes(helper) ? 'Ainda não.' : helper === 'may' ? 'Talvez não.' : helper === 'might' ? 'Pode ser que não.' : helper === 'must' ? `Não ${DEVE[p]}.` : 'Não.',
  };
}

/** A short answer with its helper marked: "Yes, she {does}." */
export const answering = text => text.replace(/'m not|\b(?:won't|can't|(?:am|is|are|was|were|do|does|did|have|has|had|will|would|can|could|may|might|must|should)(?:n't| not)?)\b/, '{$&}');

/* What happened, and why */

const MEANS = {
  now: () => 'O *be* diz que a ação está aberta, e o *-ing* diz qual é. Um não vive sem o outro.',
  then: x => `A mesma montagem de *${BE[x.who]} ${x.verb}ing*, com o *be* no passado: a ação estava aberta naquele momento.`,
  have: x => `O *have* traz para hoje o que já aconteceu. Depois dele o verbo vai no particípio: *${VERBS[x.verb].pp}*.`,
  had: () => 'O *had* põe esta ação antes de outra, que também já passou.',
  will: () => 'Previsão, promessa ou decisão tomada na hora. Depois de *will* o verbo vai puro, sem *to* e sem *-s*.',
  would: () => 'Uma palavra na frente faz o trabalho da nossa terminação -ria.',
  can: () => 'Capacidade ou permissão. *Can* não ganha *-s* com ninguém, e o verbo depois dele vai puro.',
  could: () => 'É o *can* visto de longe: uma possibilidade, ou uma capacidade do passado.',
  may: x => `O inglês põe o talvez dentro do verbo. O português põe na frente e muda a terminação: "${VERBS[x.verb].pt.stem}${row(VERBS[x.verb].pt.maybe)[1]}".`,
  might: () => 'Um talvez, como *may*. Na conversa americana é o mais comum dos dois.',
  must: () => 'Conclusão ou regra, como o nosso "deve". Na conversa americana, quase sempre é conclusão.',
  should: () => 'O que seria certo fazer, ou o que se espera que aconteça.',
  going: () => 'Um plano que já existia. O português diz "vai" aqui e também para *will*.',
  'have-to': x => `Obrigação que vem de fora. Este *have* é um verbo comum: ${x.she ? 'por isso ganhou o *-s* de *she*' : 'com *she*, ele vira *has to*'}.`,
  'used-to': () => 'Era assim e acabou. *Used to* só existe no passado.',
};
const DENIED = {
  will: 'Na fala, *will not* vira *won\'t*.', can: 'Junto se escreve *cannot*, uma palavra só.', may: '*May not* não encolhe.', might: 'Na fala americana, *might not* não encolhe.',
  must: 'É proibição, ou a conclusão de que não. Para "não precisa", o inglês usa *don\'t have to*.',
};
/** @returns {string} one line in Portuguese, with its English between asterisks */
function noteOf(helper, form, who, verb) {
  const she = who === 'She', be = verb === 'be', x = { who, verb, she }, i = inner(who), v = VERBS[verb].pt, p = PLACE[who];
  const list = pieces(helper, who, verb, true), aux = whole(list[0]), does = she ? 'does' : 'do', past = (VERBS[verb].past ?? []).join('');
  const own = helper === 'present' || helper === 'past', now = helper === 'present';
  if (own && be) return {
    '+': `*${cap(aux)}* já é o verbo inteiro. O *be* muda com a pessoa e não chama ajudante.`, '-': `O *be* carrega o *not* sozinho. Nada de *${now ? 'do' : 'did'}*.`, '?': `*${cap(aux)}* passa para a frente do sujeito. Nada de *${now ? 'do' : 'did'}*.`,
    a: `Quem responde é o *be*, sozinho e inteiro: *${i} ${aux}*, sem encolher.`, '!': `A voz sobe em *${aux}*, que fica inteiro. É a resposta para quem duvidou.`,
  }[form];
  if (own) return {
    '+': !now ? (past === `${verb}ed` ? 'Sem ajudante. O passado fica no próprio verbo, em *-ed*.' : `Sem ajudante. O passado fica dentro do próprio verbo: *${verb}* virou *${past}*.`) : she ? `Sem ajudante. O *-s* de *she* fica no próprio verbo: *${verb}s*.` : 'Sem ajudante e sem *-s*. O verbo vai puro.',
    '-': !now ? `O *not* precisa de um ajudante para se apoiar. Entra o *did*, leva o passado, e *${past}* volta a ser *${verb}*.` : she ? `O *not* precisa de um ajudante para se apoiar. Entra o *does*, leva o *-s*, e *${verb}s* volta a ser *${verb}*.` : `O *not* precisa de um ajudante para se apoiar, e *${verb}* não é um. Entra o *do*.`,
    '?': !now ? `A pergunta pede um ajudante antes do sujeito. Entra o *did*, leva o passado, e *${past}* volta a ser *${verb}*.` : she ? `A pergunta pede um ajudante antes do sujeito. Entra o *does*, leva o *-s*, e *${verb}s* volta a ser *${verb}*.` : 'A pergunta pede um ajudante antes do sujeito, e a frase não tinha nenhum. Entra o *do*.',
    a: `Quem responde é o ajudante, sozinho. O português não tem ajudante aqui e repete o verbo: "${v.stem}${row(v[now ? 'now' : 'did'])[p]}".`,
    '!': now ? `O *${does}* entra só para receber a força da voz. É a resposta para quem duvidou.` : 'O *did* entra só para receber a força da voz, e o verbo volta à forma pura.',
  }[form];
  if (form === '+') return MEANS[helper](x);
  if (helper === 'have-to') return {
    '-': `Este *have* é um verbo comum e não carrega o *not*. Entra o *${does}*${she ? ' com o *-s*' : ''}, e o sentido muda: não precisa.`, '?': `Este *have* é um verbo comum. Quem faz a pergunta é o *${does}*${she ? ', que leva o *-s*' : ''}.`,
    a: `Quem responde é o ajudante da pergunta, *${does}*. O *have to* não volta.`, '!': `Este *have* é um verbo comum: para insistir, ele chama o *${does}*.`,
  }[form];
  if (helper === 'used-to') return { '-': 'O *did* entra e leva o passado, por isso *used* perde o *d*: *use to*.', '?': 'O *did* faz a pergunta e leva o passado, por isso *used* perde o *d*: *use to*.', a: 'Quem responde é o ajudante da pergunta, *did*. O *use to* não volta.', '!': 'Para insistir entra o *did*, que leva o passado, e *used* perde o *d*.' }[form];
  if (form === '-') return `O ajudante já está ali: *${aux}*. O *not* entra logo depois dele. ${DENIED[helper] ?? ''}`.trim();
  if (form === '?') {
    const swap = `*${cap(aux)}* troca de lugar com o sujeito, e a pergunta está pronta.`;
    if (helper === 'may') return ['I', 'We'].includes(who) ? `${swap} *May* na pergunta pede licença, com mais cerimônia do que *can*.` : `*May* na pergunta pede licença. Para saber se é possível, diga *Do you think ${i}'ll ${verb} here?*`;
    if (helper === 'might') return `Quase não se ouve nos Estados Unidos. O natural é *Do you think ${i} might ${verb} here?*`;
    if (helper === 'must') return `Soa como livro antigo nos Estados Unidos. O natural é *${cap(does)} ${i} have to ${verb} here?*`;
    return swap;
  }
  if (form === 'a') {
    if (GUESS.includes(helper)) return `Quase ninguém pergunta com *${helper}*. Ele aparece na resposta${be ? `, e o *be* fica com ele: *${i} ${helper} be*` : ', sozinho'}.`;
    const same = SAME[helper]?.[p];
    return `Quem responde é o ajudante da pergunta, sozinho. O português ${same ? `faz igual: "${same}"` : helper === 'would' ? `repete o verbo: "${v.stem}${row(v.would)[p]}"` : 'responde com "já"'}.`;
  }
  return GUESS.slice(0, 2).includes(helper) ? `A voz sobe em *${helper}* e reforça a dúvida: pode ser que sim, pode ser que não.` : `A voz sobe em *${aux}*, e por isso ele não encolhe. É a resposta para quem duvidou.`;
}

/**
 * @param {{helper: string, form: '+'|'-'|'?'|'a'|'!', who: string, verb: string}} what "a" is a question with its two short answers
 * @returns {{en?: {k: string, t: string, end?: string, strong?: true}[], pt?: (string | [string])[], ask?: string, yes?: string, no?: string, note: string, form: string} | null}
 */
export function sentence({ helper, form = '+', who, verb }) {
  if (verb === 'be' && ['now', 'then'].includes(helper)) return null;
  const note = noteOf(helper, form, who, verb);
  return form === 'a' ? { form, note, ...answers(helper, who, verb) } : { form, note, en: english(helper, form, who, verb), pt: portuguese(helper, form, who, verb) };
}

/* Practice */

/** The helpers that a word page explains, for the chips in the lessons. */
export const helpersOf = (words, unit) => words.filter(w => w.units.includes(unit));

/** Portuguese that more than one English helper says. The request names the one to use, except where all of them count. */
const NAMED = { past: 'no passado simples', could: 'com *could*', may: 'com *may*', might: 'com *might*', must: 'com *must*', should: 'com *should*', 'used-to': 'com *used to*', have: 'com *have*', had: 'com *had*' };
const EXTRA = {
  have: { '+': s => [s.replace(/ (has|have) /, ' $1 already '), s.replace(/\.$/, ' before.'), s.replace(/\.$/, ' already.')], '-': s => [s.replace(/\.$/, ' yet.'), s.replace(' not ', ' not yet '), s.replace(/\.$/, ' so far.')], '?': s => [s.replace(/^(\w+ \w+) /, '$1 ever '), s.replace(/^(\w+ \w+) /, '$1 already '), s.replace('?', ' before?'), s.replace('?', ' yet?')] },
  had: { '+': s => [s.replace(' had ', ' had already '), s.replace(/\.$/, ' before.')], '-': s => [s.replace(/\.$/, ' yet.'), s.replace(' not ', ' not yet '), s.replace(' had not ', ' still had not ')], '?': s => [s.replace(/^(\w+ \w+) /, '$1 already '), s.replace(/^(\w+ \w+) /, '$1 ever ')] },
  can: { '+': (s, be) => [s.replace(' can ', ' may '), s.replace(' can ', ` ${be} allowed to `), s.replace(' can ', ` ${be} able to `)], '-': (s, be) => [s.replace(' cannot ', ' may not '), s.replace(' cannot ', ` ${be} not allowed to `), s.replace(' cannot ', ` ${be} not able to `)],
    '?': (s, be) => ['allowed', 'able'].map(x => s.replace(/^Can (\w+) /, `${cap(be)} $1 ${x} to `)) },
  'have-to': { '+': s => [s.replace(/ (has|have) to /, ' $1 got to '), s.replace(/ (has|have) to /, ' must '), s.replace(' has to ', ' needs to ').replace(' have to ', ' need to ')], '-': s => [s.replace(' have to ', ' need to ')], '?': s => [s.replace(' have to ', ' need to ')] },
};
const ASKS = [['pt', 'Diga em inglês'], ['-', 'Passe para a negativa'], ['?', 'Faça a pergunta']];
const HINT = {
  present: 'Já existe um ajudante nesta frase? Se não existe, quem o inglês chama?', past: 'O passado fica em um lugar só: no verbo ou no ajudante.', now: 'Uma ação aberta pede duas peças: *be* e *-ing*.', then: 'Uma ação aberta no passado: *be* no passado e *-ing*.',
  have: 'Um fato que chega até hoje: *have* e o particípio.', had: 'Antes de outra coisa que já passou: *had* e o particípio.', will: 'O ajudante do futuro não muda com a pessoa.', would: 'A nossa terminação -ria é uma palavra só, antes do verbo.', can: 'Depois de *can* o verbo vai puro.', could: 'É o passado de *can*.',
  may: 'O talvez vai dentro da frase, antes do verbo.', might: 'O talvez vai dentro da frase, antes do verbo.', must: 'Uma conclusão ou uma regra. O verbo vai puro.', should: 'O que seria certo. O verbo vai puro.', going: 'O plano já existia: *be, going to* e o verbo.', 'have-to': '*Have to* se comporta como um verbo comum: quem ele chama?', 'used-to': 'O *did* leva o passado embora.',
};

/** Sentences made on the bench, one helper at a time, the weak and the unseen first. `page` keeps to the helpers of one page of the guide. */
export function benchDrill(mem, round, n = 8, page) {
  const verbs = key => Object.keys(VERBS).filter(v => (page ? helpersOnPage(page, v) : helpersFor(v)).some(x => x.key === key));
  const all = HELPERS.flatMap(({ key }) => (verbs(key).length ? ASKS.map(([to, instr]) => ({ key, to, instr })) : []));
  const chosen = [];
  for (const x of shuffle(all, `bench${round}`).map(x => [mem[`bench:${x.key}`]?.s ?? 0, x]).sort((a, b) => a[0] - b[0]).map(x => x[1])) {
    if (chosen.length >= n) break;
    if (page || !chosen.some(y => y.key === x.key)) chosen.push(x);
  }
  return chosen.map(({ key, to, instr }, i) => {
    const pick = (list, of) => shuffle(list, `${of}${round}.${i}`)[0], verb = pick(verbs(key), 'verb'), who = pick(WHO, 'who');
    // Nobody asks these with may, might and must, so they stay out of the questions.
    const rare = GUESS.includes(key), form = to === 'pt' ? pick(rare ? ['+', '-'] : ['+', '-', '?'], 'form') : rare ? '-' : to, ask = to === 'pt' ? instr : form === '-' ? ASKS[1][1] : ASKS[2][1];
    const say = (k, w = who) => written(sentence({ helper: k, form, who: w, verb }).en), s = sentence({ helper: key, form, who, verb });
    // "vai" is will and going to, and "comemos" is today and yesterday: whatever has the same Portuguese is right, unless the request names a helper. Nobody asks "may you?".
    const same = to !== 'pt' ? [key] : HELPERS.map(x => x.key).filter(k => k === key || (!NAMED[key] && !(k === 'may' && who === 'You') && sentence({ helper: k, form, who, verb })?.pt.flat().join('') === s.pt.flat().join('')));
    const answers = same.flatMap(k => [say(k), ...(to === 'pt' ? EXTRA[k]?.[form]?.(say(k), BE[who]) ?? [] : [])]);
    // "Do you work here?" is also a question for "I work here."
    if (form === '?' && to !== 'pt' && ASKED[who][0] !== who) answers.push(say(key, ASKED[who][0]));
    const stem = to === 'pt' ? s.pt.flat().join('') : written(sentence({ helper: key, form: '+', who, verb }).en), name = to === 'pt' && NAMED[key];
    return loose(`bench${round}.${i}`, { k: 'full', instr: ask, stem, answers: [...new Set(answers)], ...(to === 'pt' && { lang: 'pt' }), hint: HINT[key], why: s.note },
      { label: name ? `${ask}, ${name}` : ask, unit: 'guia', step: 'grammar', mem: `bench:${key}`, say: answers[0] });
  });
}
