// The bench of the helper verbs. Each helper rides a chair of the lift, and the chosen one comes down into the sentence.
import { h, button } from './dom.js';
import { en, mixed, hear, hearSlow, noVoice } from './parts.js';
import { choice } from './page.js';
import { lit } from './root.js';
import { s, horizon } from './art.js';
import { VERBS, WHO, helpersFor, helpersOnPage, sentence, written, spoken, answering } from '../core/helpers.js';

const FORMS = [['+', 'afirma'], ['-', 'nega'], ['?', 'pergunta'], ['a', 'responde'], ['!', 'insiste']];
/** What the sign at the start of each stretch of the cable says. The rest are the modals. */
const STRETCH = { present: 'Tempo', past: 'Tempo', now: 'Tempo', then: 'Tempo', have: 'Tempo', had: 'Tempo', going: 'Com *to*', 'have-to': 'Com *to*', 'used-to': 'Com *to*' };
/** The open action has no place with be, where the present and the past are be itself. */
const TWIN = { now: 'present', then: 'past' }, AGAIN = { present: 'now', past: 'then' };

/** The sentence as the learner left it. */
const at = { helper: 'present', form: '+', who: 'She', verb: 'work' };

/** The learner, on the chair that was chosen: the helmet behind it and the skis below. */
const rider = () => s('svg', { class: 'rider', viewBox: '0 0 84 130', 'aria-hidden': 'true' },
  s('path', { class: 'coat', d: 'M5 60c0-15 6-22 16-22s16 7 16 22z' }), s('circle', { class: 'hat', cx: 21, cy: 26, r: 12.5 }), s('path', { class: 'glass', d: 'M12 26c0-4 3-6 9-6s9 2 9 6c0 5-3 6-5 6-2 0-2-2-4-2s-2 2-4 2-5-1-5-6z' }),
  s('path', { class: 'boots', d: 'M13 100v13h6M28 100v13h6' }), s('path', { class: 'skis', d: 'M0 118h38q6 0 8-6M10 124h38q6 0 8-6' }));

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const middle = el => { const b = el.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };

/** The pieces, each with a name, so that it can be followed from one sentence to the next. */
function words(pieces) {
  const out = [];
  for (const p of pieces) {
    if (p.k === 'stop') out.at(-1).append(p.t);
    else out.push(h('span', { class: `w w-${p.k}${p.strong ? ' strong' : ''}`, data: { piece: p.k } }, p.t, p.end && h('span', { class: 'end', data: { piece: 'end' } }, p.end)));
  }
  return out;
}

/**
 * Changes the sentence and lets the eye follow: what stays slides to its new place, the ending flies from the verb to the helper, and a new helper comes down from its chair.
 * @param {HTMLElement} box @param {() => void} change @param {() => HTMLElement} chair where a helper that was not in the sentence comes from
 */
function glide(box, change, chair) {
  const parts = () => [...box.querySelectorAll('[data-piece]')], before = new Map(parts().map(el => [el.dataset.piece, middle(el)]));
  change();
  if (calm() || !box.isConnected) return;
  const shift = new Map();
  for (const el of parts()) {
    const { piece } = el.dataset, was = before.get(piece) ?? (piece === 'aux' ? middle(chair()) : null), now = middle(el), home = el.parentElement.dataset.piece;
    if (!was) { el.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); continue; }
    const [dx, dy] = [was[0] - now[0], was[1] - now[1]];
    shift.set(piece, [dx, dy]);
    // An ending moves inside its word, which is moving too.
    const [ox, oy] = shift.get(home) ?? [0, 0], x = dx - ox, y = dy - oy;
    if (Math.hypot(x, y) > 1) el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], { duration: before.has(piece) ? 340 : 420, easing: 'cubic-bezier(.2, .85, .25, 1)' });
  }
}

/**
 * @param {{page?: string}} opts `page`: only the helpers of one page of the guide
 * @returns {HTMLElement & {ride: (key: string) => void}} `ride` puts a helper on the bench
 */
export function lift({ page } = {}) {
  const chairs = () => (page ? helpersOnPage(page, at.verb) : helpersFor(at.verb)), verbs = Object.keys(VERBS).filter(v => !page || helpersOnPage(page, v).length);
  if (!verbs.includes(at.verb)) at.verb = verbs[0];
  // Do only shows itself when the sentence denies, asks or insists.
  if (page === 'do' && at.form === '+') at.form = '-';
  const settle = () => { const list = chairs(); if (!list.some(x => x.key === at.helper)) at.helper = list.find(x => x.key === (TWIN[at.helper] ?? AGAIN[at.helper]))?.key ?? list[0].key; };
  const cable = h('div', { class: 'cable', role: 'radiogroup', 'aria-label': 'Ajudante' });
  const box = h('div', { class: 'said-box', role: 'status' }), aloud = h('p', { class: 'aloud', role: 'status' }), note = h('p', { class: 'said-note', role: 'status' }), sound = h('div', { class: 'row' }), who = rider();
  const chosen = () => cable.querySelector('[aria-checked="true"]');

  function hang() {
    settle();
    const list = chairs(), rides = [];
    for (const x of list) {
      const name = STRETCH[x.key] ?? 'Modais', chair = h('button', { type: 'button', role: 'radio', class: 'chair', data: { helper: x.key }, on: { click: () => pick(x.key) } }, h('span', { class: 'seat en', lang: 'en' }, x.name));
      if (rides.at(-1)?.dataset.name !== name) rides.push(h('div', { class: 'ride', data: { name } }, !page && h('span', { class: 'post' }, h('span', {}, mixed(name)))));
      rides.at(-1).append(chair);
    }
    cable.replaceChildren(...rides);
  }
  function mark(focus) {
    for (const c of cable.querySelectorAll('.chair')) { const on = c.dataset.helper === at.helper; c.setAttribute('aria-checked', String(on)); c.tabIndex = on ? 0 : -1; }
    const c = chosen();
    if (who.parentNode !== c) c.prepend(who);
    if (focus) c.focus({ preventScroll: true });
    if (cable.isConnected) cable.scrollTo({ left: c.getBoundingClientRect().left - cable.getBoundingClientRect().left + cable.scrollLeft - (cable.clientWidth - c.offsetWidth) / 2, behavior: calm() ? 'auto' : 'smooth' });
  }
  function tell() {
    const s = sentence(at), say = s.en ? spoken(s) ?? written(s.en) : [['', s.ask], ['', s.yes], ['', s.no]];
    glide(box, () => box.replaceChildren(...(s.en
      ? [h('p', { class: 'visually-hidden', lang: 'en' }, written(s.en)), h('p', { class: `said-now en${at.helper === 'can' && at.form === '-' ? ' joined' : ''}`, 'aria-hidden': 'true' }, words(s.en)), h('p', { class: 'said-pt' }, s.pt.map(x => (Array.isArray(x) ? h('mark', {}, x[0]) : x)))]
      : [h('p', { class: 'said-ask' }, en(s.ask), h('span', { class: 'pt' }, s.askPt)), h('ul', { class: 'replies' }, [[s.yes, s.yesPt], [s.no, s.noPt]].map(([short, pt]) => h('li', {}, en(lit(answering(short))), h('span', { class: 'pt' }, pt))))])), () => chosen().lastChild);
    note.replaceChildren(mixed(s.note));
    aloud.replaceChildren(...(s.en ? ['Na fala: ', en(say)] : ['A pergunta e as duas respostas']));
    sound.replaceChildren(...(noVoice() ? [] : [hear(say, { only: true }), hearSlow(say, { only: true })]));
  }
  function pick(helper, focus) { at.helper = helper; mark(focus); tell(); }

  cable.addEventListener('keydown', e => {
    const list = chairs(), i = list.findIndex(x => x.key === at.helper), to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: list.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    pick(list[(to + list.length) % list.length].key, true);
  });
  const set = (what, value) => { at[what] = value; if (what === 'verb') hang(); mark(); tell(); };
  const control = (name, options, what) => h('div', { class: 'said-pick' }, h('span', { 'aria-hidden': 'true' }, name), choice(name, options, at[what], v => set(what, v)));

  hang();
  // For a mouse. With the keyboard the arrows do it, and a finger just pulls the cable.
  const pull = (by, name) => button('', { icon: name, kind: `only pull ${name}`, tabIndex: -1, 'aria-hidden': 'true', on: () => cable.scrollBy({ left: by * cable.clientWidth * 0.6, behavior: calm() ? 'auto' : 'smooth' }) });
  const scene = h('div', { class: 'lift-scene' }, horizon({ sky: document.documentElement.dataset.sky, seed: 27, h: 200 }), cable, !page && [pull(-1, 'back'), pull(1, 'next')]);
  const all = h('section', { class: 'lift', 'aria-label': 'Bancada dos verbos auxiliares' }, scene, box,
    h('div', { class: 'said-picks' }, control('A frase', FORMS, 'form'), control('Quem', WHO.map(x => [x, en(x)]), 'who'), control('Verbo', verbs.map(x => [x, en(x)]), 'verb')), h('div', { class: 'said-aloud' }, sound, aloud), note);
  mark();
  tell();
  // The place of the chosen chair is only known once the cable is on the page.
  requestAnimationFrame(() => { if (cable.isConnected) mark(); });
  return Object.assign(all, { ride: pick });
}
