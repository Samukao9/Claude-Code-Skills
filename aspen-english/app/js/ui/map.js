// The map: the mountain, the sign where the learner stands, and one grove of aspens for each stretch of the runs.
import { h, icon, button, runSign, dialog } from './dom.js';
import { en } from './parts.js';
import { stepList } from './report.js';
import { probeTag } from './probe.js';
import { mountain } from './scene.js';
import { s, dice, tree, SKY } from './art.js';
import { printed, refPages, span, chapterName } from '../core/books.js';
import { stepOf, stepIndex, STEPS, RUNS, numberIn, nameOf } from '../core/plan.js';
import { place, stepStatus } from '../core/session.js';
import { probeStatus } from '../core/probe.js';

/** Where in the books a unit comes from, one line for each. */
export const refLines = (app, u) => u.refs.map(r => {
  const b = app.books[r.book];
  return b && `${b.name}, ${r.unit ? `unidade ${r.unit}` : chapterName(b, r.chapter)}, ${span(...refPages(b, r), p => printed(b, p))}`;
}).filter(Boolean);

/** What is known about a unit before opening it, and the ways in. */
export function openUnit(app, id, study) {
  const u = app.index.byId[id], state = app.store.get(), now = place(state, app.index.units), refs = refLines(app, u);
  const begin = step => { d.close(); study(id, step); };
  const d = dialog(nameOf(u),
    h('div', { class: 'part' }, en(u.title, 'p', 'stem'), h('p', {}, u.pt[0].toUpperCase() + u.pt.slice(1), '.'), en(u.goal, 'p')),
    h('ul', { class: 'aim' }, (refs.length ? refs : ['Unidade criada pela Aspen, sem página de livro']).map(t => h('li', {}, t))),
    h('div', { class: 'row' }, button(u.id === now.unit ? 'Continuar daqui' : 'Estudar esta unidade', { kind: 'main', on: () => begin() }),
      h('a', { class: 'btn', href: `#guia/gramatica/${id}`, on: { click: () => d.close() } }, icon('root'), 'Ver o porquê antes'),
      state.closed.includes(id) && h('span', { class: 'tag solid' }, icon('check'), 'Encerrada')),
    probeStatus(state, id) !== 'none' && h('p', { class: 'row' }, h('span', { class: 'muted' }, 'Na sondagem:'), probeTag(probeStatus(state, id))),
    u.id !== now.unit && !now.fresh && h('p', { class: 'small muted' }, `Seu ponto de retomada passa para cá. O que você já fez em "${app.index.byId[now.unit].title}" continua guardado.`),
    h('details', { class: 'more' }, h('summary', {}, icon('down'), 'Ir direto para uma etapa'), h('div', { class: 'rail' }, stepList(state, id, stepStatus, null, begin))));
  d.dataset.run = u.run;
}

export function unitRow(app, u, here, study) {
  const state = app.store.get(), steps = STEPS.filter(x => stepStatus(state, u.id, x.key) === 'done').length, closed = state.closed.includes(u.id);
  return h('li', {}, h('a', { href: '#mapa', 'aria-current': u.id === here.unit && !here.fresh ? 'true' : null, on: { click: e => { e.preventDefault(); openUnit(app, u.id, study); } } },
    h('span', { class: 'n' }, String(numberIn(u))), en(u.title), h('span', { class: `state ${closed ? 'done' : ''}` }, closed ? [icon('check'), 'Encerrada'] : steps ? `${steps} de 13 etapas` : ''), h('span', { class: 'pt' }, u.pt)));
}

/** One aspen for each unit. The list under it says the same in words, so the drawing is only a shortcut. */
function grove(app, seg, here, onUnit, seed) {
  const w = 380, tall = 128, state = app.store.get(), roll = dice(seed), n = seg.units.length, step = (w - 44) / n;
  const ground = x => 104 + Math.sin(x / 70 + seed) * 5;
  let floor = `M0 ${ground(0)}`;
  for (let x = 20; x <= w; x += 20) floor += `L${x} ${ground(x).toFixed(1)}`;
  const hills = [0.2, 0.42, 0.7, 0.94].map((t, i) => `${i ? 'L' : 'M0 92L'}${Math.round(w * t)} ${Math.round(34 + roll() * 34)}L${Math.round(w * (t + 0.09))} ${Math.round(66 + roll() * 16)}`).join('');
  const back = Array.from({ length: 13 }, (_, i) => [i * 32 + roll() * 20, roll()]).map(([x, r]) => tree(`pine-${Math.floor(r * 3)}`, x, ground(x) - 3, 24 + r * 16));
  return s('svg', { class: 'wood-line', viewBox: `0 0 ${w} ${tall}`, 'aria-hidden': 'true' },
    Array.from({ length: 16 }, () => s('circle', { class: 'star', cx: Math.round(roll() * w), cy: Math.round(roll() * 54), r: 0.8 })),
    s('path', { class: 'far', d: `${hills}L${w} 80V${tall}H0Z` }), back, s('path', { class: 'snow', d: `${floor}V${tall}H0Z` }),
    seg.units.map((id, i) => {
      const x = 22 + step * (i + 0.5) + (roll() - 0.5) * step * 0.3, y = ground(x) + 5 + roll() * 7, size = 70 + roll() * 16, u = app.index.byId[id];
      const kind = state.closed.includes(id) ? 'gold' : state.units[id] ? 'part' : 'bare', mine = id === here.unit && !here.fresh;
      const g = s('g', { class: 'tree' }, s('title', {}, `${u.title}\n${u.pt}`), s('rect', { class: 'hit', x: x - step / 2, y: 20, width: step, height: 108 }), tree(`${kind}-${i % 3}`, x, y, size),
        mine && s('g', {}, s('path', { class: 'pole', d: `M${x + 11} ${y + 1}v-34` }), s('path', { class: 'flag', d: `M${x + 12} ${y - 33}l15 5-15 6z` })));
      g.addEventListener('click', () => onUnit(id));
      return g;
    }));
}

/** @param {{study: (id: string, step?: string) => void, paste: () => void}} act */
export function mapScreen(app, { study, paste }) {
  const { segments, units, byId } = app.index, state = app.store.get(), here = place(state, units), u = byId[here.unit];
  const show = key => { const d = document.getElementById(`seg-${key}`); d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'center' }); d.querySelector('summary').focus({ preventScroll: true }); };
  const sign = h('div', { class: 'here' }, h('div', { class: 'board wood' },
    h('p', { class: 'where' }, runSign(u.run), here.fresh ? `Pista verde, unidade 1 de ${units.length} até o topo do C2` : `${nameOf(u)}, etapa ${stepIndex(here.step) + 1} de 13: ${stepOf(here.step).en}`),
    h('h1', { lang: 'en' }, u.title), en(u.goal, 'p'),
    button(here.fresh ? 'Começar a primeira aula' : 'Continuar', { kind: 'main', on: () => study() }),
    here.fresh && h('p', {}, 'Já estudou com a Aspen antes? ', h('button', { type: 'button', class: 'linkish', on: { click: paste } }, 'Cole seu último registro'), '. Já usa um pouco de inglês? ', h('a', { href: '#guia/sondagem' }, 'Faça uma sondagem'), '.')));

  const blocks = Object.entries(RUNS).map(([run, r], k) => {
    const mine = segments.filter(x => x.run === run), all = mine.flatMap(x => x.units);
    if (!all.length) return null;
    const closed = all.filter(id => state.closed.includes(id)).length;
    return h('section', { class: 'runblock', data: { run, sky: SKY[run] } },
      h('header', {}, h('h2', { class: 'wood' }, runSign(run), `${r.name}, ${r.level}`), h('p', { class: 'muted about' }, r.about), h('span', { class: 'count' }, `${closed} de ${all.length} encerradas`)),
      h('div', { class: 'groves' }, mine.map((seg, i) => {
        const list = h('ul', { class: 'units' }), done = seg.units.filter(id => state.closed.includes(id)).length;
        const fill = () => { if (!list.children.length) list.append(...seg.units.map(id => unitRow(app, byId[id], here, study))); };
        const d = h('details', { class: 'seg', id: `seg-${seg.key}`, on: { toggle: fill } }, h('summary', {}, h('span', {}, seg.pt, en(seg.en)), h('span', { class: 'count' }, `${done} de ${seg.units.length}`), icon('down')), list);
        return h('div', { class: 'grove' }, h('div', { class: 'band' }, grove(app, seg, here, id => openUnit(app, id, study), k * 40 + i + 3)), d);
      })));
  }).filter(Boolean);
  const mark = (kind, text) => h('li', {}, s('svg', { viewBox: '-15 -46 30 48', 'aria-hidden': 'true' }, tree(`${kind}-0`, 0, 1, 46)), text);
  return h('div', {}, h('div', { class: 'hill', data: { sky: SKY[u.run] } }, mountain(app, here, show), sign),
    h('div', { class: 'report' }, h('ul', { class: 'legend' }, mark('bare', 'Por fazer'), mark('part', 'Começada'), mark('gold', 'Encerrada'), h('li', {}, 'Cada árvore é uma unidade. Toque em uma para abrir.')), blocks));
}
