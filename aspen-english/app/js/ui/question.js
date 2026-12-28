// Questions with an answer the app can check: gaps, options, whole sentences, word order, dictation.
import { h, icon, button, textbox, coarse, bring, take } from './dom.js';
import { en, mixed, hear, hearSlow, noVoice, silent, dictate, verdict, hintLine, fixList, marked, wordCard, speechNotes, more, waiting, tapWords, formTable } from './parts.js';
import { startAttempt, submit, askHint, hintLeft, reveal, evidence, solutionOf, ownWords, fromOf } from '../core/attempt.js';
import { optionsOf } from '../core/steps.js';
import { diffWords } from '../core/check.js';
import { cluesIn, tongueOf, partsOf, shownOption, NOTHING } from '../core/markup.js';
import { judgePrompt, readJudge } from '../core/prompts.js';
import { aiReady, askFor, explainAi } from '../ai.js';
import { isWord } from '../data.js';
import { sectionAt } from '../core/books.js';
import { leaffall } from './art.js';

const PRAISE = ['Certo', 'Isso mesmo', 'Perfeito', 'Boa'];
const whyOf = a => a.q.why ?? a.why;
const whyNode = why => why && (typeof why === 'string' ? h('p', {}, mixed(why)) : h('div', { class: 'whybox' }, en(why.en, 'p'), h('p', { class: 'muted' }, mixed(why.pt))));

/** How much of the answer is already in the expected sentence, from 0 to 1. */
function shared(answer, target, from) {
  const d = diffWords(answer, target, { from });
  return d.filter(x => x.op === 'same').length / Math.max(1, d.length);
}

export function audioBar(audio, { slow = true, onLine } = {}) {
  const rate = audio.rate ?? 1;
  return h('div', { class: 'audio' },
    hear(audio.lines, { rate, onLine, kind: 'main' }),
    slow && hearSlow(audio.lines, { rate: rate * 0.75, onLine }),
    noVoice() ? silent('Se preferir, pule esta atividade: ela fica guardada nas pendências.') : h('p', { class: 'small' }, audio.title ? en(audio.title) : 'Ouça quantas vezes quiser.'));
}

export function readingBox({ title, paragraphs }, env) {
  return tapWords(h('div', { class: 'text', lang: 'en' }, h('h3', {}, title), paragraphs.map(p => h('p', {}, p))), env.word);
}

function context(a, env) {
  const c = a.ctx, out = [];
  if (c.idea) {
    const pt = more('Em português', h('p', { class: 'pt' }, mixed(c.idea.pt)));
    const places = (c.idea.from ?? []).map(t => sectionAt(env.books, t)).filter(Boolean);
    out.push(Object.assign(h('div', { class: 'idea' }, en(c.idea.en, 'p'), pt, places.length > 0 && h('div', { class: 'row small' }, h('span', { class: 'muted' }, 'No livro:'), places.map(x => h('button', { type: 'button', class: 'linkish', on: { click: () => env.openBook(x.book, x.page, x.y) } }, x.name)))), { explain: () => { pt.open = true; } }));
  }
  if (c.pt) out.push(h('p', {}, h('span', { class: 'muted' }, 'Em português: '), mixed(c.pt)));
  if (c.clue) out.push(h('p', {}, h('span', { class: 'muted' }, 'A palavra quer dizer: '), en(c.clue)));
  if (c.text) out.push(readingBox(c.text, env));
  if (c.audio) out.push(audioBar(c.audio));
  return out;
}

/** The sentence, with its clues set apart from what is said. */
const clued = (text, a) => cluesIn(text).map(p => (Array.isArray(p) ? h('span', { class: 'clue', lang: tongueOf(p[0], a.clueLang) }, `(${p[0]})`) : p));

/** A gap is as wide as the longest answer, and grows with what is typed: a longer answer is seen whole. */
const gapInput = (accepted, i, n) => {
  const least = Math.max(3, ...accepted.map(s => s.replace(/^~/, '').length)), width = letters => `${Math.min(28, Math.max(least, letters) + 2)}ch`;
  return h('input', {
    class: 'gap', type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', lang: 'en', enterkeyhint: 'done',
    'aria-label': n > 1 ? `lacuna ${i + 1} de ${n}` : 'lacuna', style: `width:${width(0)}`, on: { input: e => { e.currentTarget.style.width = width(e.currentTarget.value.length); } },
  });
};

/** What touches a gap, like the full stop after it or a dollar sign before it, goes to the next line with it. A longer piece may break. */
const touching = (text, edge) => { const t = Array.isArray(text) ? '' : edge.exec(text ?? '')?.[0] ?? ''; return t.length <= 12 ? t : ''; };
const hugged = (parts, gap, a) => parts.map((p, i) => {
  if (Array.isArray(p)) { const [pre, post] = [touching(parts[i - 1], /\S+$/), touching(parts[i + 1], /^\S+/)], el = gap(p); return pre || post ? h('span', { class: 'hug' }, pre, el, post) : el; }
  const from = Array.isArray(parts[i - 1]) ? touching(p, /^\S+/).length : 0, to = Array.isArray(parts[i + 1]) ? touching(p.slice(from), /\S+$/).length : 0;
  return clued(p.slice(from, p.length - to), a);
});

/** An option in English. A part of it that takes no word says so in Portuguese. */
const optionText = o => shownOption(o).split(NOTHING).flatMap((p, i) => [i > 0 && nothing(), p]);
const nothing = () => h('span', { class: 'clue', lang: 'pt-BR' }, NOTHING);

let noted = 0;
/** Each control: {el, read(), focus(), paint(attempt), lock()} */
const CONTROL = {
  gap(a) {
    const answers = a.q.stem.filter(Array.isArray), n = answers.length;
    const inputs = [], notes = [];
    /** With more than one gap, the letters and the answer of each one are under it. */
    const put = part => {
      const i = gapInput(part, inputs.length, n);
      inputs.push(i);
      if (n === 1) return i;
      notes.push(h('span', { class: 'under', id: `sob-${++noted}`, hidden: true }));
      return h('span', { class: 'slot' }, i, notes.at(-1));
    };
    const { table } = a.ctx;
    const el = table
      ? formTable(table.head, table.cells, c => [{ lang: 'en' }, hugged(c, put, a)], 'en')
      : h('p', { class: 'stem', lang: 'en' }, hugged(a.q.stem, put, a));
    return {
      el, inputs, notes: n > 1,
      read: () => inputs.map(i => i.value),
      focus: () => take(inputs.find(i => !i.value.trim()) ?? inputs.find(i => !i.classList.contains('right')) ?? inputs[0]),
      paint(at) {
        const over = at.status === 'revealed', masks = at.hints.find(x => x.masks)?.masks;
        inputs.forEach((i, k) => {
          const good = at.gaps?.[k] === 'right', note = notes[k], text = good || at.status === 'right' ? '' : over ? answers[k][0] : masks?.[k] ?? '';
          i.classList.toggle('right', good);
          i.classList.toggle('wrong', at.gaps?.[k] === 'wrong');
          i.classList.toggle('aside', at.gaps?.[k] === 'aside');
          if (!note) return;
          note.textContent = text;
          note.hidden = !text;
          note.classList.toggle('told', over);
          if (text) i.setAttribute('aria-describedby', note.id); else i.removeAttribute('aria-describedby');
        });
      },
      lock: () => inputs.forEach(i => { i.readOnly = true; }),
    };
  },
  pick(a, check) {
    const { q, ctx } = a, pt = a.stemLang === 'pt';
    const pieces = q.stem.split('__'), n = pieces.length - 1;
    const blanks = Array.from({ length: n }, (_, i) => h('span', { class: 'blank', role: 'img', 'aria-label': n > 1 ? `lacuna ${i + 1} de ${n}` : 'lacuna' }));
    let stem = clued(q.stem, a);
    if (n) stem = pieces.flatMap((p, i) => [i > 0 && blanks[i - 1], clued(p, a)]);
    else if (ctx.target && q.stem.includes(ctx.target)) { const i = q.stem.indexOf(ctx.target); stem = [q.stem.slice(0, i), h('mark', {}, ctx.target), q.stem.slice(i + ctx.target.length)]; }
    const options = optionsOf(a).map(o => [o, h('button', { type: 'button', class: `option ${q.optLang === 'pt' ? 'pt' : ''}`.trim(), lang: q.optLang === 'pt' ? 'pt-BR' : 'en', on: { click: () => check(o) } }, h('span', {}, q.optLang === 'pt' ? mixed(o) : optionText(o)))]);
    return {
      el: h('div', { class: 'act' }, h('p', { class: pt ? 'stem pt' : 'stem', lang: pt ? 'pt-BR' : 'en' }, stem), h('div', { class: 'options' }, options.map(o => o[1]))),
      auto: true,
      read: () => '',
      focus: () => take(options[0][1]),
      paint(at) {
        const over = at.status !== 'open';
        for (const [o, b] of options) {
          const out = at.ruledOut.includes(o), good = over && at.mode === 'learn' && o === q.options[0], picked = at.status === 'answered' && o === at.answer;
          b.disabled = out || over;
          b.classList.toggle('out', out);
          b.classList.toggle('right', good);
          b.setAttribute('aria-pressed', picked || good);
          b.lastChild.className === 'mark' && b.lastChild.remove();
          if (good || out || picked) b.append(h('span', { class: 'mark' }, icon(out ? 'cross' : 'check'), h('span', { class: 'visually-hidden' }, out ? 'descartada' : good ? 'certa' : 'escolhida')));
        }
        if (over && at.mode === 'learn') partsOf(q.options[0], n).slice(0, n).forEach((word, i) => { blanks[i].replaceChildren(word || nothing()); blanks[i].removeAttribute('role'); blanks[i].removeAttribute('aria-label'); });
      },
      lock() {},
    };
  },
  full(a, check) {
    const pt = (a.stemLang ?? a.q.lang) === 'pt';
    const field = textbox({ lang: 'en', 'aria-label': 'Sua resposta em inglês', enterkeyhint: 'done' });
    const mic = dictate(field, { onEnd: () => { if (!coarse() && !field.readOnly) take(field); } });
    field.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!e.repeat) check(); } });
    return {
      el: h('div', { class: 'act' }, a.q.stem && h('p', { class: `stem ${pt ? 'pt' : ''} ${a.wrongStem ? 'wrong' : ''}`.trim(), lang: pt ? 'pt-BR' : 'en' }, clued(a.q.stem, a)), field),
      mic,
      read: () => field.value,
      focus: () => take(field),
      paint() {},
      lock: () => { field.readOnly = true; if (mic) { mic.drop(); mic.hidden = true; } },
    };
  },
  order(a) {
    const left = a.q.pieces.map((w, i) => ({ w, i })), chosen = [];
    const answer = h('div', { class: 'pieces answer', 'aria-label': 'Sua frase', role: 'group' }), bank = h('div', { class: 'pieces', 'aria-label': 'Palavras disponíveis', role: 'group' });
    let locked = false;
    const draw = focusOn => {
      const make = (p, from, to) => h('button', { type: 'button', class: 'piece', lang: 'en', disabled: locked, on: { click: () => { from.splice(from.indexOf(p), 1); to.push(p); draw(from === left ? bank : answer); } } }, p.w);
      answer.replaceChildren(...(chosen.length ? chosen.map(p => make(p, chosen, left)) : [h('span', { class: 'muted small' }, 'Toque nas palavras na ordem certa.')]));
      left.sort((x, y) => x.i - y.i);
      bank.replaceChildren(...left.map(p => make(p, left, chosen)));
      focusOn?.querySelector('button')?.focus();
    };
    draw();
    return {
      el: h('div', { class: 'act' }, answer, bank),
      read: () => (chosen.length ? `${chosen.map(p => p.w).join(' ')}${a.q.end ?? ''}` : ''),
      focus: () => take(bank.querySelector('button')),
      paint() {},
      lock: () => { locked = true; draw(); },
    };
  },
};

/**
 * @param {object} a activity
 * @param {object} env what the lesson offers: finish, word, learn, miss, settle
 * @param {{practice?: boolean}} [opts] practice repeats the question without counting it again
 */
export function question(a, env, { practice = false } = {}) {
  const { q } = a, test = a.mode === 'test';
  /** `miss` is the first answer the app did not recognise. `judged` is on it when Aspen said that it is wrong. */
  let at = startAttempt(q, { mode: test ? 'test' : 'learn', isWord }), miss = null, closed = false, asking = null;
  const top = context(a, env);
  const control = CONTROL[q.k](a, q.k === 'full' ? () => read(check) : check);
  const feedback = h('div', { 'aria-live': 'polite' }), tools = h('div', { class: 'row' }), body = h('div', { class: 'act' }, top, control.el, tools, feedback);
  const tell = (...said) => { feedback.replaceChildren(...said); if (said.length) bring(feedback); };
  body.start = () => { if (!coarse() && !control.auto && !a.ctx.audio) control.focus(); };
  control.inputs?.forEach((input, i) => input.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.repeat) return;
    e.preventDefault();
    const next = control.inputs.slice(i + 1).find(x => !x.value);
    if (next) next.focus(); else check(control.read());
  }));

  let reading = false;
  /** What was being said when the button was pressed is part of the answer: it is read when the microphone has closed. */
  async function read(then) {
    if (reading) return;
    const last = control.mic?.close();
    if (last) { reading = true; await last; reading = false; }
    then(control.read());
  }

  function check(answer) {
    if (closed) return;
    at = submit(at, answer);
    if (at.last.verdict === 'wrong' && !miss) miss = { answer, target: at.last.target };
    paint();
    if (at.status === 'open' && !coarse()) control.focus();
  }

  /** An answer goes to the notebook when it was a try at this very sentence. The app cannot tell whether it is wrong or only another way to say it, so that is up to Aspen or to the learner. */
  const worthKeeping = () => miss && !practice && ownWords(q) && !a.settle && !a.ctx.audio && shared(miss.answer, miss.target, fromOf(q)) >= 0.5;
  function keepMistake() {
    const why = miss.why ?? whyOf(a);
    env.miss({ mine: miss.answer, fix: miss.target, why: typeof why === 'string' ? why : why?.pt ?? '', tag: a.mem ?? a.id });
  }
  const keepButton = () => button('Guardar meu erro para revisar', { icon: 'pen', kind: 'quiet', on: e => {
    keepMistake();
    const said = h('span', { class: 'muted', tabIndex: -1 }, 'Guardado no caderno.');
    e.currentTarget.replaceWith(said);
    take(said);
  } });

  function close(code) {
    if (closed) return;
    closed = true;
    control.lock();
    if (practice) return;
    if (worthKeeping() && miss.judged) keepMistake();
    if (a.settle) env.settle(a.settle, code === '1');
    if (a.after?.word) env.learn(a.after.word.w);
    env.finish(code, { said: feedback, ...(test && { mine: at.answer }) });
  }

  function drawTools() {
    if (at.status !== 'open' || closed) { tools.replaceChildren(); return; }
    tools.replaceChildren(...[
      !control.auto && button(at.tries ? 'Conferir de novo' : test ? 'Responder' : 'Conferir', { kind: 'main', on: () => read(check) }),
      control.mic,
      hintLeft(at) && button('Pista', { icon: 'hint', on: () => { at = askHint(at); paint(); } }),
      !test && at.tries > 0 && button('Ver a resposta', { on: () => { at = reveal(at); paint(); } }),
      !test && at.tries > 0 && q.k !== 'pick' && button('Minha resposta também vale', { kind: ownWords(q) ? '' : 'quiet', on: () => read(dispute) }),
    ].filter(Boolean));
  }

  function after() {
    const solution = solutionOf(q), last = at.last, own = typeof at.answer === 'string' ? at.answer : '';
    const over = at.status === 'revealed', nearest = q.k === 'full' && last?.target ? last.target : solution, why = whyOf(a);
    return [
      over && q.k !== 'pick' && !a.ctx.table && fixList([['Seu texto', q.k === 'full' && own ? marked(own, nearest, 'a', fromOf(q)) : ''], ['Resposta', nearest]]),
      a.ctx.table && over && h('p', {}, 'A resposta de cada lacuna está embaixo dela.'),
      q.k === 'full' && (nearest !== solution || last?.alike) && fixList([['Também se diz', solution]]),
      a.ctx.item && h('p', {}, en(a.ctx.item.en, 'strong'), mixed(`: ${a.ctx.item.pt}${/[.?!]\*?$/.test(a.ctx.item.pt) ? '' : '.'}`)),
      whyNode(why),
      a.say && !noVoice() && h('div', { class: 'row' }, hear(a.say, { label: 'Ouvir a frase' })),
      a.say && speechNotes(a.say),
      a.after?.word && wordCard(a.after.word),
      worthKeeping() && !miss.judged && h('div', { class: 'row' }, keepButton()),
      h('div', { class: 'row' }, over && q.k !== 'pick' && button('Tentar de novo sem olhar', { icon: 'again', on: () => { const again = question(a, env, { practice: true }); body.replaceWith(again); bring(again); again.start?.(); } }), at.status === 'revealed' && env.openRoot && button('Por que é assim?', { icon: 'root', on: env.openRoot })),
    ];
  }

  const lines = () => at.hints.filter(x => !x.masks);
  /** How many gaps are right, and where the letters of the others are. */
  function tally() {
    if (!control.notes) return null;
    const right = at.gaps?.filter(g => g === 'right').length ?? 0, letters = at.hints.some(x => x.masks);
    const aside = at.last?.verdict === 'wrong' ? at.gaps.flatMap((g, i) => (g === 'aside' ? [i + 1] : [])) : [];
    return h('p', {}, right > 0 && (right === 1 ? '1 lacuna certa. ' : `${right} lacunas certas. `), aside.length > 0 && `${aside.length > 1 ? `As lacunas ${aside.slice(0, -1).join(', ')} e ${aside.at(-1)} têm` : `A lacuna ${aside[0]} tem`} inglês certo, mas não a forma que se treina aqui. `, letters && (right > 0 ? 'Embaixo das outras estão as primeiras letras.' : 'As primeiras letras estão embaixo de cada lacuna.'));
  }

  function paint() {
    asking?.abort();
    asking = null;
    control.paint(at);
    drawTools();
    const { last } = at;
    const hints = lines().map(hintLine);
    if (at.status === 'open') {
      if (last?.verdict === 'empty') { tell(verdict('', last.left < control.inputs?.length ? (last.left === 1 ? 'Falta uma lacuna.' : `Faltam ${last.left} lacunas.`) : q.k === 'order' ? 'Monte a frase antes de conferir.' : 'Escreva uma resposta antes de conferir.')); return; }
      if (last?.verdict === 'digits') { tell(verdict('', 'Escreva o número por extenso, do jeito que se fala.')); return; }
      if (last?.verdict === 'aside') { tell(verdict('near', 'Também é inglês certo', h('p', {}, test ? `Aqui a pergunta é sobre a ${q.k === 'order' ? 'ordem que a unidade treina: monte' : 'forma que a unidade treina: escreva'} de novo com ela.` : `Não conta como erro. Aqui o treino é com ${a.after?.word ? 'a palavra da unidade' : q.k === 'order' ? 'outra ordem' : 'outra forma'}: tente de novo.`), tally())); return; }
      if (!last) { tell(...(at.hints.length ? [verdict('', 'Pista', ...lines().map(t => h('p', { class: /_/.test(t) ? 'mask' : '' }, mixed(t))), at.hints.some(x => x.masks) && tally())] : [])); return; }
      top.forEach(t => t.explain?.());
      const near = q.k !== 'pick' && q.k !== 'gap' && shared(at.answer, last.target, fromOf(q)) >= 0.4, own = ownWords(q);
      tell(verdict(last.close ? 'near' : own ? '' : 'miss', last.close ? 'Quase: só uma palavra difere' : own ? 'Ainda não bate com a resposta esperada' : 'Ainda não',
        near && h('p', {}, marked(at.answer, last.target, 'a', fromOf(q))),
        near && h('p', { class: 'small muted' }, 'O sublinhado é o que difere da resposta esperada. O traço mostra onde falta uma palavra.'),
        own && h('p', { class: 'small muted' }, 'Se a sua frase também está certa, toque em "Minha resposta também vale".'), tally(), hints));
      return;
    }
    if (test) { tell(verdict('', 'Resposta registrada. O resultado aparece no fim.')); close(evidence(at)); return; }
    if (at.status === 'right') {
      const typo = last.verdict === 'typo', rows = new Map(last.typos?.map(t => [t.got, t.want]));
      tell(verdict(typo ? 'near' : 'right', !typo ? PRAISE[a.id.length % PRAISE.length] : last.typos.every(t => t.spoken) ? 'Certo, do jeito que se fala' : 'Certo, com um deslize de grafia',
        typo && fixList([...rows].map(([got, want]) => [en(got), want])), last.caps && h('p', {}, mixed(`Com maiúscula em inglês: ${last.caps.map(w => `*${w}*`).join(', ')}.`)), after()));
    } else tell(verdict(ownWords(q) ? '' : 'miss', q.k === 'pick' ? 'A resposta era a outra' : ownWords(q) ? 'Compare com a resposta esperada' : 'Esta ainda não saiu', after()));
    if (evidence(at) === '1') leaffall(feedback.firstChild);
    close(evidence(at));
  }

  /** What is judged is the answer on the screen. One that changed after the last check may be known to the app already. */
  async function dispute(now) {
    if (JSON.stringify(now) !== JSON.stringify(at.answer)) { check(now); if (at.status !== 'open' || at.last.verdict !== 'wrong') return; }
    const answer = q.k === 'gap' ? solutionWith(now) : now;
    const accept = (code, title, ...notes) => { at = { ...at, status: 'right', gaps: at.gaps?.map(() => 'right') }; control.paint(at); control.lock(); tools.replaceChildren(); tell(verdict('right', title, ...notes, whyNode(whyOf(a)))); close(code); };
    if (!aiReady()) {
      tell(verdict('', 'O app não reconheceu esta resposta',
        h('p', {}, 'Compare com a pista e com a regra. Se você tem certeza de que ela está certa, conte como certa: isso fica registrado como avaliação sua.'),
        h('div', { class: 'row' }, button('Contar como certa', { on: () => accept('s', 'Registrada como certa por você', fixList([['Sua resposta', answer], ['Resposta do app', solutionOf(q)]])) }), button('Tentar de novo', { on: () => { paint(); control.focus(); } }))));
      return;
    }
    asking?.abort();
    const stopper = asking = env.stopper();
    tell(waiting('A Aspen está avaliando a sua resposta', () => stopper.abort()));
    try {
      const j = await askFor(readJudge, judgePrompt({ q, answer, unit: env.unit, shown: a.ctx }), { signal: stopper.signal });
      if (asking !== stopper) return;
      if (j.accept) accept(at.tries === 1 && !at.helped ? '1' : '2', 'Aceita: também está certa', j.why && h('p', {}, mixed(j.why)), j.better && fixList([['Mais natural', j.better]]));
      else {
        if (!miss?.judged && ownWords(q)) miss = { answer, target: at.last.target, judged: true, why: j.why };
        tell(verdict('miss', 'Ainda não', h('p', {}, mixed(j.why)), lines().map(hintLine)));
      }
    } catch (e) { if (asking === stopper) tell(verdict('', explainAi(e))); }
  }
  const solutionWith = values => { let i = 0; return q.stem.map(p => (Array.isArray(p) ? values[i++] : p)).join(''); };

  drawTools();
  return body;
}
