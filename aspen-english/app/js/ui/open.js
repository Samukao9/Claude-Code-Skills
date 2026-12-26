// Free production: writing, speaking freely, translating into Portuguese and role play.
import { h, button, textbox, coarse, toast, copyText, bring, take } from './dom.js';
import { en, mixed, hear, micButton, verdict, fixList, correctionCard, copyForClaude, more, waiting, noVoice, soundWaits } from './parts.js';
import { readingBox } from './question.js';
import { tokens } from '../core/check.js';
import { correctionPrompt, readCorrection, translationPrompt, reasonPrompt, readJudge, rolePrompt } from '../core/prompts.js';
import { aiReady, ask, askFor, explainAi } from '../ai.js';
import { speak, stop } from '../voice.js';

const BASICS = ['Toda frase tem sujeito: *It is..., There is...*', '*He, she* e *it* levam *-s* no presente.', 'Idade, fome, frio e medo usam *be*, e não *have*.', 'O adjetivo vem antes do substantivo e não vai para o plural.'];
const FINE = ['Os tempos verbais combinam entre si.', 'Cada conectivo faz o que eu quis dizer.', 'As palavras andam juntas como no inglês de verdade (collocations).', 'O tom combina com a situação.'];
const listFor = unit => (/^[BC]2|^C/.test(unit?.level) ? FINE : BASICS);
/** What a good answer has. The criteria of a writing task are in English, and the others in Portuguese. */
const criterion = (c, lang) => (lang === 'en' ? en(c) : mixed(c));

/** The natural version belongs to one mistake only when the whole text is one short sentence. */
const missesOf = (c, text) => c.errors.map(e => ({ mine: e.mine, fix: e.fix, why: e.why, tag: e.tag, ...(c.natural && c.errors.length === 1 && tokens(text).length <= 20 && { natural: c.natural }) }));

export const codeOf = c => (c.errors.length === 0 ? '1' : c.errors.length <= 2 ? '2' : '0');

const says = (text, part) => {
  const a = tokens(text).map(w => w.toLowerCase()), b = tokens(part).map(w => w.toLowerCase());
  return b.length > 0 && a.some((_, i) => b.every((w, k) => a[i + k] === w));
};

/** Correction without AI: criteria the learner checks one by one, and the text ready to take elsewhere. */
function selfCheck({ checks, checksLang, unit, make, onDone }) {
  const boxes = [...checks.map(c => criterion(c, checksLang)), ...listFor(unit).map(mixed)].map(c => h('label', {}, h('input', { type: 'checkbox' }), h('span', {}, c)));
  return verdict('', 'Confira você mesmo',
    h('p', {}, 'Leia o que escreveu procurando uma coisa de cada vez. Marque o que já está certo e ajuste o resto.'),
    h('div', { class: 'checks' }, boxes),
    h('div', { class: 'row' },
      button('Está como eu queria', { kind: 'main', on: () => onDone(boxes.every(b => b.firstChild.checked) ? 's' : '2') }),
      button('Preciso voltar nisto', { on: () => onDone('n') }),
      copyForClaude(make, 'Copiar o pedido de correção')));
}

/** A text field that keeps what was written and can be filled by voice. `send`, by button or shortcut, runs one at a time. */
function composer(env, { key, rows, lang = 'en', label, onSend }) {
  let before = '', spoken = false, sending = false;
  async function send() {
    if (sending) return;
    sending = true;
    try { await onSend(); } finally { sending = false; }
  }
  const field = textbox({ rows, lang, 'aria-label': label, onInput: v => key && env.draft(key, v) });
  if (key && typeof env.draftOf(key) === 'string') field.value = env.draftOf(key);
  const mic = lang === 'en' ? micButton({ onText: t => { spoken = true; field.put(`${before} ${t}`.trim()); } }) : null;
  mic?.addEventListener('click', () => { before = field.value; }, { capture: true });
  field.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } });
  requestAnimationFrame(() => field.fit());
  return { field, mic, send, get spoken() { return spoken; }, text: () => field.value.trim() };
}

async function correct(env, box, { task, text, checks, idea, spoken }, onOk) {
  const stopper = env.stopper();
  box.replaceChildren(waiting('A Aspen está lendo o seu texto', () => stopper.abort()));
  bring(box);
  try {
    const c = await askFor(readCorrection, correctionPrompt({ unit: env.unit, task, text, checks, idea, learner: env.learner, spoken }), { signal: stopper.signal });
    onOk(c);
  } catch (e) {
    box.replaceChildren(verdict('', explainAi(e)));
    return false;
  } finally { bring(box); }
  return true;
}

/** Answers in Portuguese are compared with a model: a translation by its meaning, an explanation by its reason. */
const COMPARE = {
  translation: {
    field: 'Sua tradução em português', wait: 'A Aspen está comparando os sentidos', yes: 'O sentido está certo', no: 'O sentido mudou', mine: 'Sua tradução', model: 'Uma versão possível',
    title: 'Compare o sentido', note: 'As palavras podem mudar. O que importa é dizer a mesma coisa, do jeito que se fala no Brasil.', ok: 'Diz a mesma coisa', off: 'O sentido mudou',
    prompt: (a, unit, text) => translationPrompt({ en: a.prompt, model: a.model, text }),
  },
  reason: {
    field: 'Sua explicação', wait: 'A Aspen está lendo a sua explicação', yes: 'É essa a razão', no: 'A razão é outra', mine: 'Sua explicação', model: 'A explicação',
    title: 'Compare a razão', note: 'Você não precisa usar as mesmas palavras. Veja se o motivo principal apareceu.', ok: 'Diz a mesma coisa', off: 'Faltou o principal',
    prompt: (a, unit, text) => reasonPrompt({ unit, question: a.prompt, model: a.model, text }),
  },
};

export function open(a, env) {
  const test = a.mode === 'test', pt = a.answerLang === 'pt', cmp = COMPARE[a.reason ? 'reason' : 'translation'];
  let sent = false;
  const out = h('div', { class: 'act', 'aria-live': 'polite' });
  const pen = composer(env, { key: a.id, rows: a.mini ? 2 : 4, lang: pt ? 'pt-BR' : 'en', label: pt ? cmp.field : 'Seu texto em inglês', onSend: () => send() });
  const main = button(test ? 'Entregar' : pt ? 'Comparar' : 'Corrigir', { kind: 'main', on: pen.send });
  const tools = h('div', { class: 'row' }, ...(a.voiceFirst && pen.mic ? [pen.mic, main] : [main, pen.mic]).filter(Boolean));
  const body = h('div', { class: 'act' },
    a.ctx.text && more('Ver o texto', readingBox(a.ctx.text, env)),
    a.reason || a.promptLang === 'pt' ? h('p', { class: 'stem pt' }, mixed(a.prompt)) : en(a.prompt, 'p', 'stem'),
    a.reason && h('p', { class: 'muted small' }, 'Responda em português ou em inglês, como se explicasse a um amigo. Depois você compara.'),
    a.checks.length > 0 && h('ul', { class: 'aim', 'aria-label': 'O que uma boa resposta tem' }, a.checks.map(c => h('li', {}, criterion(c, a.checksLang)))),
    a.voiceFirst && pen.mic && h('p', { class: 'muted small' }, 'Fale primeiro, sem planejar demais. Se preferir, escreva.'),
    pen.field, tools, out);
  body.start = () => { if (!coarse() && !a.voiceFirst) take(pen.field); };

  const tell = (...said) => { out.replaceChildren(...said); bring(out); };
  const finish = code => { if (sent) env.extra(code); else { sent = true; env.finish(code, { said: out }); } };

  async function send() {
    const text = pen.text();
    if (!text) { tell(verdict('', 'Escreva ou fale alguma coisa antes.')); take(pen.field); return; }
    if (a.saveAs) env.keep(a.saveAs, text);
    if (pt) { await compare(text); return; }
    const request = { task: a.task ?? a.prompt, text, checks: a.checks, idea: a.idea, spoken: pen.spoken };
    const self = () => tell(selfCheck({ checks: a.checks, checksLang: a.checksLang, unit: env.unit, make: () => correctionPrompt({ unit: env.unit, learner: env.learner, ...request }), onDone: selfDone }));
    if (!aiReady()) { self(); return; }
    main.disabled = true;
    const ok = await correct(env, out, request, c => corrected(c, text));
    main.disabled = false;
    if (!ok) out.append(h('div', { class: 'row' }, button('Conferir eu mesmo', { on: self })));
  }

  function selfDone(code) {
    out.replaceChildren(verdict(code === 'n' ? 'near' : 'right', code === 'n' ? 'Anotado: volta na revisão desta etapa' : 'Registrado como avaliação sua'));
    finish(code);
  }

  function corrected(c, text) {
    missesOf(c, text).forEach(env.miss);
    const card = correctionCard(c, text);
    const again = a.rewrite && c.errors.length ? rewrite(c, text, card) : c.retry && !test ? retry(c.retry) : null;
    out.replaceChildren(card, ...[a.own && takeAway(c), again].filter(Boolean));
    main.firstChild.textContent = 'Corrigir de novo';
    finish(codeOf(c));
  }

  /** A text of the learner's own is going somewhere: the finished versions can be taken there. */
  function takeAway(c) {
    const all = [!c.ok && ['Copiar a correção', c.corrected], c.natural && c.natural !== c.corrected && ['Copiar a mais natural', c.natural]].filter(Boolean);
    return all.length > 0 && h('div', { class: 'row' }, all.map(([name, words]) => button(name, { icon: 'copy', on: async () => toast((await copyText(words)) ? 'Copiado.' : 'O navegador não deixou copiar. Selecione o texto e copie.') })));
  }

  /** One new sentence that needs the corrected point in another situation. */
  function retry(task) {
    const answer = h('div', { class: 'act', 'aria-live': 'polite' });
    const p = composer(env, { rows: 1, label: 'Sua nova tentativa em inglês', onSend: async () => {
      const text = p.text();
      if (text) await correct(env, answer, { task, text, checks: [], spoken: p.spoken }, c => { answer.replaceChildren(correctionCard(c, text)); env.extra(codeOf(c)); });
    } });
    return h('div', { class: 'card' }, h('h3', {}, 'Nova tentativa'), en(task, 'p', 'stem'), p.field, h('div', { class: 'row' }, button('Conferir', { kind: 'main', on: p.send }), p.mic), answer);
  }

  /** The corrected version leaves the screen and the learner fixes the text from memory. */
  function rewrite(c, text, card) {
    const answer = h('div', { 'aria-live': 'polite' });
    const p = composer(env, { rows: 3, label: 'Sua versão reescrita', onSend: () => go() });
    p.field.value = text;
    const look = button('Ver a correção', { on: () => { card.hidden = !card.hidden; look.firstChild.textContent = card.hidden ? 'Ver a correção' : 'Esconder a correção'; bring(card.hidden ? box : card); } });
    function go() {
      const left = c.errors.filter(e => !says(p.text(), e.fix));
      env.extra(left.length === 0 ? '1' : left.length < c.errors.length ? '2' : '0');
      bring(answer);
      answer.replaceChildren(left.length === 0 ? verdict('right', 'Todos os pontos foram resolvidos')
        : verdict('near', `Olhe de novo para ${left.length === 1 ? 'este trecho' : 'estes trechos'}`, h('ul', { class: 'lines-why' }, left.map(e => h('li', {}, en(e.mine), h('p', { class: 'muted' }, mixed(e.why))))),
          h('div', { class: 'row' }, button('Escrevi de outro jeito: conferir', { on: () => correct(env, answer, { task: a.prompt, text: p.text(), checks: a.checks }, again => answer.replaceChildren(correctionCard(again, p.text()))) }))));
    }
    const hide = button('Reescrever sem olhar', { icon: 'again', kind: 'main', on: () => { card.hidden = true; box.replaceChildren(h('h3', {}, 'Reescreva os trechos difíceis'), p.field, h('div', { class: 'row' }, button('Conferir a reescrita', { kind: 'main', on: go }), look), answer); p.field.fit(); bring(box); if (!coarse()) take(p.field); } });
    const box = h('div', { class: 'card' }, h('p', {}, 'Leia a correção com calma. Depois ela sai da tela e você refaz o texto.'), h('div', { class: 'row' }, hide));
    return box;
  }

  async function compare(text) {
    const model = fixList([[cmp.model, mixed(a.model), true]]);
    const self = () => tell(verdict('', cmp.title, fixList([[cmp.mine, text, true], [cmp.model, mixed(a.model), true]]), h('p', {}, cmp.note),
      h('div', { class: 'row' }, button(cmp.ok, { kind: 'main', on: () => selfDone('s') }), button(cmp.off, { on: () => selfDone('n') }))));
    if (!aiReady()) { self(); return; }
    const stopper = env.stopper();
    tell(waiting(cmp.wait, () => stopper.abort()));
    try {
      const j = await askFor(readJudge, cmp.prompt(a, env.unit, text), { signal: stopper.signal });
      out.replaceChildren(verdict(j.accept ? 'right' : 'miss', j.accept ? cmp.yes : cmp.no, j.why && h('p', {}, mixed(j.why)), j.better && fixList([['Mais natural', j.better, true]]), model));
      finish(j.accept ? '1' : '0');
    } catch (e) { if (e?.code !== 'cancelled') toast(explainAi(e)); self(); }
  }
  return body;
}

/** A scene with someone else. Corrections wait until the learner ends it. */
export function role(a, env) {
  const { role: r } = a, saved = env.draftOf(a.id);
  const turns = Array.isArray(saved) ? saved.map(t => [...t]) : [];
  const name = (([first]) => first[0].toUpperCase() + first.slice(1))(r.they.split(/,| who | from | at /));
  let aloud = !noVoice(), spoken = false, busy = false, over = false, halfway = turns.length > 0;

  const list = h('div', { class: 'scene-chat', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversa' });
  const out = h('div', { class: 'act', 'aria-live': 'polite' }), bar = h('div', { class: 'act' });
  const bubble = (who, text) => h('div', { class: `bubble ${who === 'you' ? 'me' : ''}`.trim(), lang: 'en' }, h('span', { class: 'who' }, who === 'you' ? 'Você' : name), h('span', {}, text));
  const add = (who, text) => { const b = bubble(who, text); list.append(b); b.scrollIntoView({ block: 'nearest' }); return b; };
  const keep = () => env.draft(a.id, turns);
  const mine = () => turns.filter(t => t[0] === 'you');
  const body = h('div', { class: 'act' },
    h('div', { class: 'card' }, a.scene ? en(a.scene, 'p') : a.lead && h('p', {}, a.lead), h('dl', { class: 'fix' }, r.you !== 'yourself' && [h('dt', {}, 'Você é'), h('dd', { lang: 'en' }, r.you)], h('dt', {}, 'Do outro lado'), h('dd', { lang: 'en' }, r.they), h('dt', {}, 'Seu objetivo'), h('dd', { lang: 'en' }, r.goal))),
    list, bar, out);

  /** After the learner stops the voice, claude.ai only gives it back at a click of theirs. The box stays as they left it, and ticking it again is that click. */
  const say = text => speak([{ who: name, text }], { onWait: soundWaits }).catch(e => { if (e?.code !== 'no_gesture') aloud = false; });

  async function theirTurn() {
    busy = true; draw();
    let text;
    if (aiReady()) {
      const b = add('they', '…'), { signal } = env.stopper();
      try { text = (await ask(rolePrompt({ unit: env.unit, role: r, turns, learner: env.learner }), { signal, onText: t => { b.lastChild.textContent = t; } })).trim(); b.lastChild.textContent = text; } catch (e) {
        if (signal.aborted) return;
        b.remove();
        toast(explainAi(e));
      }
    }
    const said = turns.filter(t => t[0] === 'they').length;
    if (!text && said < r.lines.length) { text = r.lines[said]; add('they', text); }
    busy = false;
    if (text) { turns.push(['they', text]); keep(); if (aloud && body.isConnected) say(text); } else over = true;
    draw();
    bring(list.lastElementChild ?? bar, bar);
  }

  function draw() {
    if (!turns.length && !busy) { bar.replaceChildren(h('div', { class: 'row' }, button('Começar a cena', { kind: 'main', on: theirTurn }))); return; }
    if (busy) { bar.replaceChildren(h('p', { class: 'muted', role: 'status' }, `${name} está respondendo.`)); return; }
    const pen = composer(env, { rows: 1, label: 'Sua fala em inglês', onSend: () => reply() });
    pen.field.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); reply(); } });
    function reply() {
      if (busy) return;
      const text = pen.text();
      if (!text) { pen.field.focus(); return; }
      stop();
      spoken ||= pen.spoken;
      halfway = false;
      turns.push(['you', text]); keep(); add('you', text);
      theirTurn();
    }
    const last = turns.findLast(t => t[0] === 'they')?.[1];
    bar.replaceChildren(
      over && h('p', { class: 'muted' }, 'A cena chegou ao fim. Encerre para ver a correção das suas falas.') || '',
      over ? '' : pen.field,
      h('div', { class: 'row' }, ...[!over && button('Responder', { icon: 'send', kind: 'main', on: reply }), !over && pen.mic, last && hear([[name, last]], { label: 'Ouvir de novo' }),
        mine().length >= 2 && button('Encerrar e corrigir', { icon: 'flag', kind: over ? 'main' : '', on: end }), halfway && button('Começar do zero', { kind: 'quiet', on: afresh })].filter(Boolean)),
      over || noVoice() ? '' : h('div', { class: 'checks' }, h('label', {}, h('input', { type: 'checkbox', checked: aloud, on: { change: e => { aloud = e.target.checked; if (aloud) say(last); else stop(); } } }), h('span', {}, 'Ouvir as falas em voz alta'))));
    if (!coarse() && !over) take(pen.field);
  }

  async function end() {
    stop();
    const text = mine().map(t => t[1]).join('\n'), request = { task: ['Role play.', a.scene, r.goal].filter(Boolean).join(' '), text, checks: [r.goal], spoken };
    const self = () => selfCheck({ checks: ['Cumpri o objetivo da cena.', 'Reagi ao imprevisto em vez de fugir dele.'], unit: env.unit, make: () => correctionPrompt({ unit: env.unit, learner: env.learner, ...request }), onDone: code => { out.replaceChildren(verdict(code === 'n' ? 'near' : 'right', 'Registrado como avaliação sua')); close(code); } });
    bar.replaceChildren();
    if (!aiReady()) { out.replaceChildren(self()); return; }
    const ok = await correct(env, out, request, c => {
      missesOf(c, text).forEach(env.miss);
      out.replaceChildren(correctionCard(c, text));
      close(codeOf(c));
    });
    if (!ok) out.append(self());
  }
  function afresh() { stop(); turns.length = 0; over = halfway = false; keep(); list.replaceChildren(); out.replaceChildren(); draw(); }
  function close(code) {
    if (a.once) env.draft(a.id, null); else keep();
    out.append(h('div', { class: 'row' }, button('Fazer a cena de novo', { icon: 'again', on: afresh })));
    env.finish(code, { said: out });
  }

  turns.forEach(([who, text]) => list.append(bubble(who, text)));
  draw();
  // The learner left before the other person answered: the answer comes now.
  body.start = () => { if (turns.at(-1)?.[0] === 'you') theirTurn(); };
  return body;
}
