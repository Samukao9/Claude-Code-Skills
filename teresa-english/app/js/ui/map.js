// The trail map: four runs down the mountain, a mark where the learner is, and the list of every unit.
import { h, icon, button, runSign, dialog } from './dom.js';
import { en } from './parts.js';
import { stepList } from './report.js';
import { printed, refPages, span, chapterName } from '../core/books.js';
import { stepOf, stepIndex, STEPS } from '../core/plan.js';
import { place, stepStatus } from '../core/session.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...kids) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  el.append(...kids.filter(Boolean));
  return el;
};

export const RUNS = {
  green: { name: 'Pista verde', level: 'A1 e A2', about: 'A base inteira, na ordem do Essential. Cada unidade tem a página equivalente do Basic, a edição americana.', d: 'M902 262C850 284 912 300 852 336S728 344 742 402 652 440 652 492 696 546 612 588', tag: [548, 606] },
  blue: { name: 'Pista azul', level: 'B1 e B2', about: 'Tempos, condicionais, relativas e phrasal verbs, na ordem do Intermediate.', d: 'M1004 160C988 200 1012 216 974 266S902 330 924 386 846 450 868 506 852 572 818 598', tag: [778, 612] },
  black: { name: 'Pista preta', level: 'C1', about: 'O sistema por dentro, com os capítulos do Azar.', d: 'M1084 96C1076 150 1102 190 1068 256S1038 350 1062 410 1022 510 1036 600', tag: [1002, 612] },
  double: { name: 'Diamante duplo', level: 'C2', about: 'O que os quatro livros não cobrem: ênfase, tom, ironia, persuasão, fala rápida. Unidades criadas pela Teresa.', d: 'M1118 116C1156 166 1148 214 1190 270S1176 370 1232 430 1232 530 1272 598', tag: [1222, 612] },
};
export const numberIn = u => Number(u.id.slice(1));
export const nameOf = u => `Unidade ${numberIn(u)} da ${{ green: 'pista verde', blue: 'pista azul', black: 'pista preta', double: 'pista de diamante duplo' }[u.run]}`;

function trees(paths) {
  const near = paths.flatMap(p => { const n = p.getTotalLength(); return Array.from({ length: 40 }, (_, i) => p.getPointAtLength((n * i) / 39)); });
  const out = [];
  let r = 7;
  const next = () => { r = (r * 16807) % 2147483647; return r / 2147483647; };
  const top = x => (x < 1085 ? 640 - ((x - 430) / 655) * 588 : 52 + ((x - 1085) / 355) * 318);
  for (let i = 0; i < 2600 && out.length < 420; i++) {
    const x = 470 + next() * 970, y = 150 + next() * 440;
    if (y < top(x) + 40 || (x > 668 && x < 752 && y > 556) || near.some(p => Math.hypot(p.x - x, p.y - y) < 27 + y / 60)) continue;
    const size = 5 + (y / 640) * 12;
    out.push([x, y, size, next() > 0.5 ? 'tree-a' : 'tree-b']);
  }
  return out.sort((a, b) => a[1] - b[1]).map(([x, y, z, c]) => s('path', { class: c, d: `M${x} ${y - z * 1.7}L${x + z * 0.62} ${y - z * 0.5}H${x + z * 0.3}L${x + z * 0.8} ${y + z * 0.4}H${x - z * 0.8}L${x - z * 0.3} ${y - z * 0.5}H${x - z * 0.62}Z` }));
}

function scene(app, here) {
  const { segments, byId } = app.index, state = app.store.get(), narrow = matchMedia('(max-width: 899px)');
  const svg = s('svg', { class: 'scene', role: 'group', 'aria-label': 'Mapa das pistas' });
  const frame = () => svg.setAttribute('viewBox', narrow.matches ? '520 24 860 616' : '0 0 1440 640');
  frame();
  narrow.addEventListener('change', frame);
  svg.append(
    s('defs', {}, s('radialGradient', { id: 'lamp' }, s('stop', { offset: '0', class: 'lamp-in' }), s('stop', { offset: '1', class: 'lamp-out' }))),
    s('path', { class: 'far', d: 'M0 430 110 372 214 408 330 318 432 366 560 268 668 330 760 250 880 330H1440V640H0Z' }),
    s('path', { class: 'mid', d: 'M400 640 560 520 640 470 724 384 806 300 846 280 908 214 962 158 1010 118 1046 70 1085 50 1122 78 1160 134 1204 160 1262 214 1300 268 1366 306 1440 372V640Z' }),
    s('path', { class: 'far', opacity: '.55', d: 'M1085 50 1122 78 1160 134 1204 160 1262 214 1300 268 1366 306 1440 372V640H1380L1310 470 1262 392 1230 300 1176 230 1150 150Z' }),
    s('path', { class: 'slope', d: 'M0 640V596C180 566 330 566 520 590S820 616 1010 604 1300 590 1440 566V640Z' }),
  );
  const layer = { cut: s('g'), wood: s('g'), run: s('g'), stops: s('g') };
  const paths = {};
  for (const [run, r] of Object.entries(RUNS)) {
    layer.cut.append(s('path', { class: 'cut', d: r.d }));
    layer.run.append(paths[run] = s('path', { class: `run run-${run}`, d: r.d }));
    if (run === 'double') layer.run.append(s('path', { class: 'run-double-gap', d: r.d }));
  }
  const lift = s('g', { class: 'lift' }, s('path', { d: 'M722 588 1064 66' }), ...[0.12, 0.3, 0.48, 0.66, 0.84].flatMap(t => { const x = 722 + 342 * t, y = 588 - 522 * t; return [s('path', { d: `M${x} ${y}v34` }), s('path', { d: `M${x + 30} ${y - 46}v14m-6 0h12v7h-12z` })]; }));
  const hut = s('g', {}, s('path', { class: 'hut', d: 'M684 572h52v30h-52z' }), s('path', { class: 'roof', 'stroke-width': '2', d: 'M676 574 710 550 744 574Z' }));
  svg.append(layer.cut, layer.wood, lift, layer.run, hut, layer.stops);

  // Lengths and points are only known once the drawing is on the page.
  requestAnimationFrame(() => {
    layer.wood.append(...trees(Object.values(paths)));
    // Night skiing: in the dark theme the runs are lit.
    for (const p of Object.values(paths)) for (let t = 0.06; t < 1; t += 0.15) { const { x, y } = p.getPointAtLength(p.getTotalLength() * t); layer.wood.append(s('circle', { class: 'glow', cx: x + 22, cy: y - 6, r: 44, fill: 'url(#lamp)' }), s('circle', { class: 'lamp', cx: x + 22, cy: y - 6, r: 2.6 })); }
    let pin = null;
    for (const [run, path] of Object.entries(paths)) {
      const mine = segments.filter(x => x.run === run), length = path.getTotalLength();
      mine.forEach((seg, i) => {
        const p = path.getPointAtLength(mine.length === 1 ? length * 0.12 : length * (0.04 + (0.92 * i) / (mine.length - 1)));
        const closed = seg.units.filter(id => state.closed.includes(id)).length, full = closed === seg.units.length;
        const a = s('a', { href: '#mapa', class: `g-${run}`, 'aria-label': `${seg.pt}, ${RUNS[run].level}, ${closed} de ${seg.units.length} unidades encerradas` }, s('title', {}, `${seg.en}\n${seg.pt}`), s('circle', { class: `stop ${full ? 'full' : ''}`, cx: p.x, cy: p.y, r: 10 }), s('circle', { cx: p.x, cy: p.y, r: 22, fill: 'transparent' }));
        a.addEventListener('click', e => { e.preventDefault(); const d = document.getElementById(`seg-${seg.key}`); d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); d.querySelector('summary').focus({ preventScroll: true }); });
        layer.stops.append(a);
        if (seg.key === byId[here.unit].segment) pin = p;
      });
    }
    for (const [run, r] of Object.entries(RUNS)) {
      const [x, y] = r.tag, text = r.level, w = 46 + text.length * 10.5;
      const g = s('g', { class: 'trail-name', 'aria-hidden': 'true', transform: `translate(${x} ${y - 14})` }, s('rect', { class: 'plate', width: w, height: 32, rx: 5 }), s('text', { x: 38, y: 22 }, text));
      const sign = runSign(run);
      for (const [k, v] of Object.entries({ x: 8, y: 4, width: 24, height: 24 })) sign.setAttribute(k, v);
      g.append(sign);
      svg.append(g);
    }
    if (pin) {
      svg.append(s('g', { 'aria-hidden': 'true' },
        s('path', { class: 'pin', d: `M${pin.x} ${pin.y - 6}c-16-22-20-28-20-38a20 20 0 1 1 40 0c0 10-4 16-20 38z` }), s('circle', { cx: pin.x, cy: pin.y - 44, r: 7, fill: '#fff' }),
        s('g', { transform: `translate(${pin.x - 186} ${pin.y - 62})` }, s('rect', { class: 'pin-tag', width: 158, height: 34, rx: 6 }), s('text', { class: 'pin-label', x: 12, y: 24 }, 'Você está aqui'))));
    }
  });
  return svg;
}

function openUnit(app, id, study) {
  const u = app.index.byId[id], state = app.store.get(), now = place(state, app.index.units);
  const refs = u.refs.map(r => {
    const b = app.books[r.book];
    if (!b) return '';
    return `${b.name}, ${r.unit ? `unidade ${r.unit}` : chapterName(b, r.chapter)}, ${span(...refPages(b, r), p => printed(b, p))}`;
  }).filter(Boolean);
  const begin = step => { d.close(); study(id, step); };
  const d = dialog(nameOf(u),
    h('div', { class: 'part' }, en(u.title, 'p', 'stem'), h('p', {}, u.pt[0].toUpperCase() + u.pt.slice(1), '.'), en(u.goal, 'p')),
    h('ul', { class: 'aim' }, (refs.length ? refs : ['Unidade criada pela Teresa, sem página de livro']).map(t => h('li', {}, t))),
    h('div', { class: 'row' }, button(u.id === now.unit ? 'Continuar daqui' : 'Estudar esta unidade', { kind: 'main', on: () => begin() }), state.closed.includes(id) && h('span', { class: 'tag solid' }, icon('check'), 'Encerrada')),
    u.id !== now.unit && !now.fresh && h('p', { class: 'small muted' }, `Seu ponto de retomada passa para cá. O que você já fez em "${app.index.byId[now.unit].title}" continua guardado.`),
    h('details', { class: 'more' }, h('summary', {}, icon('down'), 'Ir direto para uma etapa'), h('div', { class: 'rail' }, stepList(state, id, stepStatus, null, begin))));
  d.dataset.run = u.run;
}

function unitRow(app, u, here, study) {
  const state = app.store.get(), steps = STEPS.filter(x => stepStatus(state, u.id, x.key) === 'done').length, closed = state.closed.includes(u.id);
  return h('li', {}, h('a', { href: '#mapa', 'aria-current': u.id === here.unit && !here.fresh ? 'true' : null, on: { click: e => { e.preventDefault(); openUnit(app, u.id, study); } } },
    h('span', { class: 'n' }, String(numberIn(u))), en(u.title), h('span', { class: `state ${closed ? 'done' : ''}` }, closed ? [icon('check'), 'Encerrada'] : steps ? `${steps} de 13 etapas` : ''), h('span', { class: 'pt' }, u.pt)));
}

/** @param {{study: (id: string, step?: string) => void, paste: () => void}} act */
export function mapScreen(app, { study, paste }) {
  const { segments, units, byId } = app.index, state = app.store.get(), here = place(state, units), u = byId[here.unit];
  document.documentElement.dataset.run = u.run;
  const hero = h('div', { class: 'here' },
    h('p', { class: 'where' }, runSign(u.run), here.fresh ? `Pista verde, unidade 1 de ${units.length} até o topo do C2` : `${nameOf(u)}, etapa ${stepIndex(here.step) + 1} de 13: ${stepOf(here.step).en}`),
    h('h1', { lang: 'en' }, u.title),
    en(u.goal, 'p', 'stem small'),
    button(here.fresh ? 'Começar a primeira aula' : 'Continuar', { kind: 'main', on: () => study() }),
    here.fresh && h('p', {}, 'Já estudou com a Teresa antes? ', h('button', { type: 'button', class: 'linkish', on: { click: paste } }, 'Cole seu último registro'), '.'));

  const results = h('ul', { class: 'units', hidden: true });
  const blocks = Object.entries(RUNS).map(([run, r]) => {
    const mine = segments.filter(x => x.run === run), all = mine.flatMap(x => x.units);
    if (!all.length) return null;
    const closed = all.filter(id => state.closed.includes(id)).length;
    return h('section', { class: 'runblock', data: { run } },
      h('header', {}, runSign(run), h('h2', {}, `${r.name}, ${r.level}`), h('span', { class: 'count' }, `${closed} de ${all.length} encerradas`)),
      h('p', { class: 'muted about' }, r.about),
      mine.map(seg => {
        const list = h('ul', { class: 'units' });
        const done = seg.units.filter(id => state.closed.includes(id)).length;
        const fill = () => { if (!list.children.length) list.append(...seg.units.map(id => unitRow(app, byId[id], here, study))); };
        const d = h('details', { class: 'seg', id: `seg-${seg.key}`, on: { toggle: fill } }, h('summary', {}, h('span', {}, seg.pt, h('br'), en(seg.en)), h('span', { class: 'count' }, `${done} de ${seg.units.length}`), icon('down')), list);
        if (seg.units.includes(here.unit)) { d.open = true; fill(); }
        return d;
      }));
  }).filter(Boolean);
  const plain = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const none = h('p', { class: 'muted', role: 'status' });
  const search = h('input', { class: 'field', type: 'search', placeholder: 'Por exemplo: passado, conditionals, although', on: { input: () => {
    const q = plain(search.value.trim()), found = q.length < 2 ? [] : units.filter(x => plain(`${x.title} ${x.pt} ${x.goal}`).includes(q));
    results.hidden = !found.length;
    blocks.forEach(b => { b.hidden = q.length >= 2; });
    results.replaceChildren(...found.map(x => unitRow(app, x, here, study)));
    none.textContent = q.length >= 2 && !found.length ? 'Nenhuma unidade com esse assunto. Tente outra palavra, em português ou em inglês.' : '';
  } } });
  return h('div', {}, h('div', { class: 'hill' }, scene(app, here), hero), h('div', { class: 'report' }, h('label', { class: 'lab' }, 'Buscar um assunto', search), none, results, blocks));
}
