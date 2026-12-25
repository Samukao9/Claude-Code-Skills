// Questions with an answer the app can check: gaps, options, whole sentences, word order, dictation.
import { h, icon, button, textbox, coarse } from './dom.js';
import { en, hear, hearSlow, noVoice, silent, micButton, verdict, hintLine, fixList, marked, wordCard, speechNotes, more, waiting, tapWords } from './parts.js';
import { startAttempt, submit, askHint, reveal, evidence, solutionOf } from '../core/attempt.js';
import { optionsOf } from '../core/steps.js';
import { diffWords } from '../core/check.js';
import { cluesIn, tongueOf } from '../core/markup.js';
import { judgePrompt, readJudge } from '../core/prompts.js';
import { aiReady, askFor, explainAi } from '../ai.js';
import { isWord } from '../data.js';
import { sectionAt } from '../core/books.js';
import { leaffall } from './art.js';

const PRAISE = ['Certo', 'Isso mesmo', 'Perfeito', 'Boa'];
const whyOf = a => a.q.why ?? a.why;
const whyNode = why => why && (typeof why === 'string' ? h('p', {}, why) : h('div', { class: 'whybox' }, en(why.en, 'p'), h('p', { class: 'muted' }, why.pt)));

/** How much of the answer is already in the expected sentence, from 0 to 1. */
function shared(answer, target) {
  const d = diffWords(answer, target);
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
    const pt = more('Em português', h('p', { class: 'pt' }, c.idea.pt));
    const places = (c.idea.from ?? []).map(t => sectionAt(env.books, t)).filter(Boolean);
    out.push(Object.assign(h('div', { class: 'idea' }, en(c.idea.en, 'p'), pt, places.length > 0 && h('div', { class: 'row small' }, h('span', { class: 'muted' }, 'No livro:'), places.map(x => h('button', { type: 'button', class: 'linkish', on: { click: () => env.openBook(x.book, x.page, x.y) } }, x.name)))), { explain: () => { pt.open = true; } }));
  }
  if (c.pt) out.push(h('p', {}, h('span', { class: 'muted' }, 'Em português: '), c.pt));
  if (c.clue) out.push(h('p', {}, h('span', { class: 'muted' }, 'A palavra quer dizer: '), en(c.clue)));
  if (c.text) out.push(readingBox(c.text, env));
  if (c.audio) out.push(audioBar(c.audio));
  return out;
}

/** The sentence, with its clues set apart from what is said. */
const clued = (text, a) => cluesIn(text).map(p => (Array.isArray(p) ? h('span', { class: 'clue', lang: tongueOf(p[0], a.clueLang) }, `(${p[0]})`) : p));

const gapInput = (accepted, i, n) => h('input', {
  class: 'gap', type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', lang: 'en', enterkeyhint: 'done',
  'aria-label': n > 1 ? `lacuna ${i + 1} de ${n}` : 'lacuna', style: `width:${Math.min(28, Math.max(5, ...accepted.map(s => s.length + 2)))}ch`,
});

/** Each control: {el, read(), focus(), paint(attempt), lock()} */
const CONTROL = {
  gap(a) {
    const n = a.q.stem.filter(Array.isArray).length;
    const inputs = [];
    const put = part => { if (!Array.isArray(part)) return clued(part, a); const i = gapInput(part, inputs.length, n); inputs.push(i); return i; };
    const { table } = a.ctx;
    const el = table
      ? h('div', { class: 'tablewrap' }, h('table', { class: 'forms' }, h('thead', {}, h('tr', {}, table.head.map(x => h('th', { scope: 'col', lang: 'en' }, x)))),
        h('tbody', {}, table.cells.map(r => h('tr', {}, r.map(c => h('td', { lang: 'en' }, c.map(put))))))))
      : h('p', { class: 'stem', lang: 'en' }, a.q.stem.map(put));
    return {
      el, inputs,
      read: () => inputs.map(i => i.value),
      focus: () => (inputs.find(i => !i.classList.contains('right')) ?? inputs[0]).focus(),
      paint: at => inputs.forEach((i, k) => { i.classList.toggle('right', at.gaps?.[k] === 'right'); i.classList.toggle('wrong', at.gaps?.[k] === 'wrong'); }),
      lock: () => inputs.forEach(i => { i.readOnly = true; }),
    };
  },
  pick(a, check) {
    const { q, ctx } = a;
    const [before, after] = q.stem.split('__');
    const blank = h('span', { class: 'blank', role: 'img', 'aria-label': 'lacuna' });
    let stem = clued(q.stem, a);
    if (after !== undefined) stem = [clued(before, a), blank, clued(after, a)];
    else if (ctx.target && q.stem.includes(ctx.target)) { const i = q.stem.indexOf(ctx.target); stem = [q.stem.slice(0, i), h('mark', {}, ctx.target), q.stem.slice(i + ctx.target.length)]; }
    const options = optionsOf(a).map(o => [o, h('button', { type: 'button', class: `option ${q.optLang === 'pt' ? 'pt' : ''}`.trim(), lang: q.optLang === 'pt' ? 'pt-BR' : 'en', on: { click: () => check(o) } }, h('span', {}, o))]);
    return {
      el: h('div', { class: 'act' }, h('p', { class: 'stem', lang: 'en' }, stem), h('div', { class: 'options' }, options.map(o => o[1]))),
      auto: true,
      read: () => '',
      focus: () => options[0][1].focus(),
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
        if (over && at.mode === 'learn') { blank.textContent = q.options[0]; blank.removeAttribute('role'); blank.removeAttribute('aria-label'); }
      },
      lock() {},
    };
  },
  full(a, check) {
    const pt = (a.stemLang ?? a.q.lang) === 'pt';
    const field = textbox({ lang: 'en', 'aria-label': 'Sua resposta em inglês', enterkeyhint: 'done' });
    const typed = () => { let before = ''; return { start() { before = field.value; }, put: t => field.put(`${before} ${t}`.trim()) }; };
    const hold = typed();
    const mic = micButton({ onText: t => hold.put(t), onEnd: () => field.focus() });
    mic?.addEventListener('click', () => hold.start(), { capture: true });
    field.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (!e.repeat) check(field.value); } });
    return {
      el: h('div', { class: 'act' }, a.q.stem && h('p', { class: `stem ${pt ? 'pt' : ''} ${a.wrongStem ? 'wrong' : ''}`.trim(), lang: pt ? 'pt-BR' : 'en' }, clued(a.q.stem, a)), field),
      mic,
      read: () => field.value,
      focus: () => field.focus(),
      paint() {},
      lock: () => { field.readOnly = true; if (mic) mic.hidden = true; },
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
      focus: () => bank.querySelector('button')?.focus(),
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
  let at = startAttempt(q, { mode: test ? 'test' : 'learn', isWord }), miss = null, closed = false, asking = null;
  const top = context(a, env);
  const control = CONTROL[q.k](a, check);
  const feedback = h('div', { 'aria-live': 'polite' }), tools = h('div', { class: 'row' }), body = h('div', { class: 'act' }, top, control.el, tools, feedback);
  body.start = () => { if (!coarse() && !control.auto && !a.ctx.audio) control.focus(); };
  control.inputs?.forEach((input, i) => input.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || e.repeat) return;
    e.preventDefault();
    const next = control.inputs.slice(i + 1).find(x => !x.value);
    if (next) next.focus(); else check(control.read());
  }));

  function check(answer) {
    if (closed) return;
    at = submit(at, answer);
    if (at.last.verdict === 'wrong' && !miss) miss = { answer, target: at.last.target };
    paint();
    if (at.status === 'open' && at.last.verdict !== 'empty' && !coarse()) control.focus();
  }

  function close(code) {
    if (closed) return;
    closed = true;
    control.lock();
    if (practice) return;
    if (miss && code !== '1' && q.k === 'full' && !a.settle && !q.spell && a.skill !== 'listening' && !a.ctx.audio && shared(miss.answer, miss.target) >= 0.5) {
      const why = whyOf(a);
      env.miss({ mine: miss.answer, fix: miss.target, why: typeof why === 'string' ? why : why?.pt ?? '', tag: a.mem ?? a.id });
    }
    if (a.settle) env.settle(a.settle, code === '1');
    if (a.after?.word) env.learn(a.after.word.w);
    env.finish(code, test ? { mine: at.answer } : {});
  }

  function drawTools() {
    if (at.status !== 'open' || closed) { tools.replaceChildren(); return; }
    const canHint = !test && (q.k !== 'pick' || q.hint) && at.hints.length < 2;
    tools.replaceChildren(...[
      !control.auto && button(at.tries ? 'Conferir de novo' : test ? 'Responder' : 'Conferir', { kind: 'main', on: () => check(control.read()) }),
      control.mic,
      canHint && button('Pista', { icon: 'hint', on: () => { at = askHint(at); paint(); } }),
      !test && at.tries > 0 && button('Ver a resposta', { on: () => { at = reveal(at); paint(); } }),
      !test && at.tries > 0 && q.k !== 'pick' && button('Minha resposta também vale', { kind: 'quiet', on: dispute }),
    ].filter(Boolean));
  }

  function after() {
    const solution = solutionOf(q), last = at.last, own = typeof at.answer === 'string' ? at.answer : '';
    const other = at.status === 'right' && q.k === 'full' && last.target !== solution && last.verdict === 'right';
    const why = whyOf(a);
    return [
      at.status === 'revealed' && q.k !== 'pick' && !a.ctx.table && fixList([['Seu texto', miss && q.k === 'full' ? marked(own, last.target, 'a') : ''], ['Resposta', solution]]),
      a.ctx.table && at.status === 'revealed' && fixList(q.stem.filter(Array.isArray).map((g, i) => [`Lacuna ${i + 1}`, g[0]])),
      other && fixList([['Também se diz', solution]]),
      a.ctx.item && h('p', {}, en(a.ctx.item.en, 'strong'), `: ${a.ctx.item.pt}${/[.?!]$/.test(a.ctx.item.pt) ? '' : '.'}`),
      whyNode(why),
      a.say && !noVoice() && h('div', { class: 'row' }, hear(a.say, { label: 'Ouvir a frase' })),
      a.say && speechNotes(a.say),
      a.after?.word && wordCard(a.after.word),
      h('div', { class: 'row' }, at.status === 'revealed' && q.k !== 'pick' && button('Tentar de novo sem olhar', { icon: 'again', on: () => { const again = question(a, env, { practice: true }); body.replaceWith(again); again.start?.(); } }), at.status === 'revealed' && env.openRoot && button('Por que é assim?', { icon: 'root', on: env.openRoot })),
    ];
  }

  function paint() {
    asking?.abort();
    asking = null;
    control.paint(at);
    drawTools();
    const { last } = at;
    const hints = at.hints.map(hintLine);
    if (at.status === 'open') {
      if (last?.verdict === 'empty') { feedback.replaceChildren(verdict('', 'Escreva uma resposta antes de conferir.')); return; }
      if (last?.verdict === 'digits') { feedback.replaceChildren(verdict('', 'Escreva o número por extenso, do jeito que se fala.')); return; }
      if (!last) { feedback.replaceChildren(...(hints.length ? [verdict('', 'Pista', ...at.hints.map(t => h('p', { class: /_/.test(t) ? 'mask' : '' }, t)))] : [])); return; }
      top.forEach(t => t.explain?.());
      const near = q.k !== 'pick' && q.k !== 'gap' && shared(at.answer, last.target) >= 0.4;
      feedback.replaceChildren(verdict(last.close ? 'near' : 'miss', last.close ? 'Quase: falta um detalhe' : 'Ainda não',
        near && h('p', {}, marked(at.answer, last.target, 'a')),
        near && h('p', { class: 'small muted' }, 'O sublinhado precisa mudar. O traço mostra onde falta uma palavra.'), hints));
      return;
    }
    if (test) { feedback.replaceChildren(verdict('', 'Resposta registrada. O resultado aparece no fim.')); close(evidence(at)); return; }
    if (at.status === 'right') {
      const typo = last.verdict === 'typo';
      feedback.replaceChildren(verdict(typo ? 'near' : 'right', typo ? 'Certo, com um deslize de grafia' : PRAISE[a.id.length % PRAISE.length],
        typo && fixList(last.typos.map(t => [t.got, t.want])), after()));
    } else feedback.replaceChildren(verdict('miss', q.k === 'pick' ? 'A resposta era a outra' : 'Esta ainda não saiu', after()));
    if (evidence(at) === '1') leaffall(feedback.firstChild);
    close(evidence(at));
  }

  async function dispute() {
    const answer = q.k === 'gap' ? solutionWith(control.read()) : at.answer;
    const accept = (code, title, ...notes) => { at = { ...at, status: 'right' }; control.lock(); tools.replaceChildren(); feedback.replaceChildren(verdict('right', title, ...notes, whyNode(whyOf(a)))); close(code); };
    if (!aiReady()) {
      feedback.replaceChildren(verdict('', 'O app não reconheceu esta resposta',
        h('p', {}, 'Compare com a pista e com a regra. Se você tem certeza de que ela está certa, conte como certa: isso fica registrado como avaliação sua.'),
        h('div', { class: 'row' }, button('Contar como certa', { on: () => accept('s', 'Registrada como certa por você', fixList([['Sua resposta', answer], ['Resposta do app', solutionOf(q)]])) }), button('Tentar de novo', { on: () => { paint(); control.focus(); } }))));
      return;
    }
    asking?.abort();
    const stopper = asking = env.stopper();
    feedback.replaceChildren(waiting('A Aspen está avaliando a sua resposta', () => stopper.abort()));
    try {
      const j = await askFor(readJudge, judgePrompt({ q, answer, unit: env.unit }), { signal: stopper.signal });
      if (asking !== stopper) return;
      if (j.accept) accept(at.tries === 1 && !at.helped ? '1' : '2', 'Aceita: também está certa', j.why && h('p', {}, j.why), j.better && fixList([['Mais natural', j.better]]));
      else feedback.replaceChildren(verdict('miss', 'Ainda não', h('p', {}, j.why), at.hints.map(hintLine)));
    } catch (e) { if (asking === stopper) feedback.replaceChildren(verdict('', explainAi(e))); }
  }
  const solutionWith = values => { let i = 0; return q.stem.map(p => (Array.isArray(p) ? values[i++] : p)).join(''); };

  drawTools();
  return body;
}
