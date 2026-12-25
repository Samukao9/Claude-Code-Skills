// The mountain: four runs, one aspen for each unit, the lift, the village and the point where the learner is.
import { h, runSign } from './dom.js';
import { s, dice, tree, closeTrunk, bough } from './art.js';
import { RUNS } from '../core/plan.js';
import { unmarked } from '../core/markup.js';

const W = 1440, H = 700;
/** The way down of each run, and where its name stands at the bottom. */
const WAY = {
  green: { d: 'M880 344C806 344 786 380 838 402S924 440 868 474 738 482 728 524 776 570 716 612', sign: [628, 628] },
  blue: { d: 'M974 200C938 230 998 256 958 302S890 352 944 396 976 470 912 502 858 562 838 612', sign: [768, 628] },
  black: { d: 'M1064 104C1036 156 1090 198 1060 256S1022 340 1062 398 1048 500 1006 540 976 590 966 612', sign: [908, 628] },
  double: { d: 'M1220 152C1240 200 1184 238 1208 288S1266 360 1216 414 1150 500 1160 540 1112 592 1094 612', sign: [1034, 628] },
};
const TREELINE = [[420, 652], [560, 548], [640, 486], [720, 436], [800, 398], [880, 356], [960, 326], [1040, 336], [1120, 330], [1200, 318], [1280, 340], [1360, 402], [1440, 430]];
const lineAt = x => { const i = TREELINE.findIndex(p => p[0] >= x), [a, b] = [TREELINE[Math.max(0, i - 1)], TREELINE[i]]; return a === b ? b[1] : a[1] + ((x - a[0]) / (b[0] - a[0])) * (b[1] - a[1]); };

const MASS = 'M300 700C400 640 470 606 540 560L610 502 668 472 720 410 772 374 806 330 858 300 900 244 946 212 980 160 1020 118 1064 66 1092 96 1130 126 1152 172 1186 150 1222 116 1262 168 1296 226 1340 262 1386 330 1440 372V700Z';
const SHADE = [
  'M1064 66 1092 96 1130 126 1152 172 1134 226 1148 286 1112 344 1090 290 1102 232 1078 186 1084 130Z',
  'M980 160 1004 200 986 262 962 322 944 396 902 446 926 366 930 300 954 240Z',
  'M1222 116 1262 168 1296 226 1340 262 1386 330 1440 372V486L1384 424 1330 364 1292 332 1264 262 1242 214Z',
  'M772 374 804 420 782 470 738 524 700 546 730 470 744 420Z', 'M1186 150 1196 200 1172 250 1180 310 1156 330 1158 260 1152 172Z', 'M858 300 872 340 846 372 822 420 828 360Z',
];

function lodge() {
  const win = (x, y, w = 9, h = 11) => s('rect', { class: 'window', x, y, width: w, height: h, rx: 1 });
  const cabin = (x, y, w, h) => s('g', {}, s('rect', { class: 'log', x, y: y - h, width: w, height: h }), win(x + w / 2 - 4, y - h * 0.68, 8, 9), s('path', { class: 'log-dark', d: `M${x - 5} ${y - h + 2}L${x + w / 2} ${y - h - w * 0.5}L${x + w + 5} ${y - h + 2}Z` }), s('path', { class: 'roof', d: `M${x - 8} ${y - h + 1}L${x + w / 2} ${y - h - w * 0.62}L${x + w + 8} ${y - h + 1}L${x + w + 3} ${y - h + 2}L${x + w / 2} ${y - h - w * 0.42}L${x - 3} ${y - h + 2}Z` }));
  return s('g', { class: 'village' },
    cabin(664, 618, 30, 20), cabin(1130, 622, 28, 19), cabin(1170, 632, 34, 22),
    s('g', {},
      s('rect', { class: 'log', x: 862, y: 574, width: 84, height: 48 }), s('rect', { class: 'log-dark', x: 862, y: 596, width: 84, height: 3 }),
      ...[870, 886, 912, 928].map(x => win(x, 581)), ...[870, 928].map(x => win(x, 603)), s('rect', { class: 'log-dark', x: 896, y: 602, width: 15, height: 20 }),
      s('path', { class: 'log-dark', d: 'M854 576 904 536 954 576Z' }), win(899, 555, 10, 12),
      s('rect', { class: 'log-dark', x: 926, y: 538, width: 9, height: 20 }), s('path', { class: 'roof', d: 'M848 577 904 530 960 577 954 581 904 541 854 581Z' })));
}

const skier = (x, y, flip, cls) => s('g', { class: `skier ${cls}`, transform: `translate(${x} ${y}) scale(${flip ? -1 : 1} 1)` }, s('path', { class: 'ski', d: 'M-8 3 7 7M-6 1 9 5' }), s('path', { class: 'suit', d: 'M-1 4-3-2 1-8 5-6 3-1 4 5Z' }), s('circle', { class: 'head', cx: 4, cy: -10, r: 2.6 }), s('path', { class: 'ski', d: 'M4-5 9-2 8 4' }));

/** The cable, its towers and the chairs, which only move when motion is welcome. */
function lift([x1, y1], [x2, y2], chairs, towers) {
  const dx = (x2 - x1) / chairs, dy = (y2 - y1) / chairs;
  const at = t => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
  return s('g', { class: 'lift' }, s('path', { class: 'cable', d: `M${x1} ${y1}L${x2} ${y2}` }),
    towers.map(t => { const [x, y] = at(t); return s('path', { class: 'tower', d: `M${x} ${y}v26M${x - 6} ${y}h12` }); }),
    s('g', { class: 'chairs', style: `--dx:${dx}px;--dy:${dy}px` }, Array.from({ length: chairs }, (_, i) => { const [x, y] = at(i / chairs); return s('path', { class: 'chair', d: `M${x} ${y}v9h-5v5h8` }); })));
}

/** Pines, close together but never on a run. */
function pines(near) {
  const roll = dice(11), out = [], taken = [];
  for (let i = 0; i < 5200 && out.length < 700; i++) {
    const x = 430 + roll() * 1020, y = 322 + roll() * 322, size = (15 + ((y - 320) / 320) * 17) * (0.8 + roll() * 0.45);
    if (y < lineAt(Math.min(1439, Math.max(421, x))) + roll() * 34 || (x > 640 && x < 1216 && y > 588)) continue;
    if (near.some(p => Math.hypot(p.x - x, (p.y - y + size * 0.24) * 1.25) < 25 + y / 90) || taken.some(t => Math.hypot(t[0] - x, (t[1] - y) * 1.5) < size * 0.52)) continue;
    taken.push([x, y]);
    out.push([y, tree('pine-s', x, y, size)]);
  }
  return out;
}

/**
 * @param {{index: object, store: object}} app
 * @param {{unit: string}} here
 * @param {(key: string) => void} onSegment
 */
export function mountain(app, here, onSegment) {
  const { segments, byId } = app.index, state = app.store.get(), narrow = matchMedia('(max-width: 899px)');
  // Three sheets, one over the other: moving the chairs redraws only the thin one in the middle, and the woods stay as they are.
  const sheet = (attrs, ...kids) => s('svg', { preserveAspectRatio: 'xMaxYMax slice', ...attrs }, ...kids);
  const land = sheet({ 'aria-hidden': 'true' }), cables = sheet({ class: 'cables', 'aria-hidden': 'true' }, lift([884, 600], [1040, 108], 13, [0.16, 0.34, 0.52, 0.7, 0.88]), lift([1128, 604], [1206, 148], 11, [0.2, 0.42, 0.64, 0.86]));
  const svg = sheet({ role: 'group', 'aria-label': 'Mapa das pistas' }), scene = h('div', { class: 'scene' }, land, cables, svg);
  const frame = () => { for (const x of [land, cables, svg]) x.setAttribute('viewBox', narrow.matches ? '604 14 800 672' : `0 0 ${W} ${H}`); };
  frame();
  narrow.addEventListener('change', frame);
  // A finger is thicker than a stop: what it touches opens the nearest one.
  scene.addEventListener('click', e => {
    if (e.target.closest('.stop')) return;
    const far = a => { const r = a.lastElementChild.getBoundingClientRect(); return Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY); };
    const near = [...stops.children].map(a => [far(a), a]).sort((a, b) => a[0] - b[0])[0];
    if (near?.[0] < 32) near[1].dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
  new IntersectionObserver(([e]) => scene.classList.toggle('unseen', !e.isIntersecting)).observe(scene);
  const roll = dice(5), front = s('g', {}), runs = s('g', { 'clip-path': 'url(#mass-edge)' }), wood = s('g'), stops = s('g'), lamps = s('g', { class: 'lamps' });
  const paths = Object.fromEntries(Object.entries(WAY).map(([run, w]) => {
    runs.append(s('path', { class: 'cut-edge', d: w.d }), s('path', { class: 'cut', d: w.d }));
    return [run, s('path', { class: `way way-${run}`, d: w.d, pathLength: 100 })];
  }));
  land.append(
    s('defs', {}, s('clipPath', { id: 'mass-edge' }, s('path', { d: MASS })), s('radialGradient', { id: 'glow' }, s('stop', { offset: '0', class: 'glow-in' }), s('stop', { offset: '1', class: 'glow-out' }))),
    ...Array.from({ length: 90 }, () => s('circle', { class: 'star', cx: Math.round(roll() * W), cy: Math.round(roll() * 330), r: (0.6 + roll() * 1.1).toFixed(1) })),
    s('circle', { class: 'sun-halo', cx: 640, cy: 150, r: 300 }), s('circle', { class: 'sun', cx: 640, cy: 150, r: 34 }),
    s('path', { class: 'cloud', d: 'M690 214c14-24 46-26 60-8 20-16 50-6 52 12 26-4 38 14 34 24H676c-12-8-6-26 14-28zM250 120c10-18 36-20 46-6 16-12 38-4 40 10 20-4 30 10 26 18H240c-10-6-6-20 10-22z' }),
    s('path', { class: 'far', d: 'M0 420 76 372 130 396 214 318 286 372 352 340 430 268 494 336 560 306 640 352 730 290 800 340 900 300 1440 360V700H0Z' }),
    s('path', { class: 'far-snow', d: 'M214 318 246 342 226 352 206 344 188 350ZM430 268 462 302 438 316 420 304 396 312ZM76 372 100 383 82 392 62 384ZM730 290 756 314 734 322 712 314Z' }),
    s('path', { class: 'near', d: 'M0 520C120 470 220 500 330 476S520 470 640 520V700H0Z' }),
    s('path', { class: 'mass', d: MASS }), ...SHADE.map(d => s('path', { class: 'mass-shade', d })),
    s('path', { class: 'near', d: 'M0 588C140 548 300 560 460 590S760 640 900 640V700H0Z' }),
    runs, wood, lamps);
  svg.append(...Object.values(paths), stops, lodge(),
    s('path', { class: 'snow', d: 'M0 700V640C180 606 340 640 520 648S860 652 1010 660 1290 640 1440 652V700Z' }),
    front);
  front.append(closeTrunk(1404, 42, H, 9), closeTrunk(1352, 24, H, 4), closeTrunk(16, 40, H, 3), bough(1380, 26, 150, 74, 60, 21), bough(1430, 150, 60, 60, 20, 8), bough(30, 14, 150, 62, 48, 14),
    s('path', { class: 'snow', d: 'M1290 700C1326 676 1364 668 1402 670S1430 672 1440 674V700ZM0 700V672C22 670 48 678 78 700Z' }));

  // Lengths and points are only known once the drawing is on the page.
  requestAnimationFrame(() => {
    if (!svg.isConnected) return;
    const near = [], trees = [], real = p => p.getTotalLength();
    for (const [run, path] of Object.entries(paths)) {
      const len = real(path), units = segments.filter(x => x.run === run).flatMap(x => x.units);
      for (let i = 0; i <= 60; i++) near.push(path.getPointAtLength((len * i) / 60));
      units.forEach((id, i) => {
        const t = (len * (i + 0.5)) / units.length, p = path.getPointAtLength(t), q = path.getPointAtLength(Math.min(len, t + 2)), a = Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2;
        const side = i % 2 ? 1 : -1, off = 21 + (i % 3) * 5 + roll() * 4, x = p.x + Math.cos(a) * off * side, y = p.y + Math.sin(a) * off * side + 6;
        const st = state.closed.includes(id) ? 'gold' : state.units[id] ? 'part' : 'bare';
        trees.push([y, tree(`${st}-s`, x, y, 19 + (y / H) * 9, `unit-tree ${st}`)]);
        if (id === here.unit) near.pin = p;
      });
      const mine = segments.filter(x => x.run === run), done = units.filter(id => state.closed.includes(id)).length;
      path.parentNode.insertBefore(s('path', { class: `way done way-${run}`, d: WAY[run].d, pathLength: 100, 'stroke-dasharray': `${(100 * done) / Math.max(1, units.length)} 200` }), stops);
      for (let t = 0.07; t < 1; t += 0.13) { const p = path.getPointAtLength(len * t); lamps.append(s('circle', { cx: p.x, cy: p.y, r: 46, fill: 'url(#glow)' })); }
      mine.forEach((seg, i) => {
        const p = path.getPointAtLength(mine.length === 1 ? len * 0.12 : len * (0.03 + (0.94 * i) / (mine.length - 1)));
        const closed = seg.units.filter(id => state.closed.includes(id)).length, full = closed === seg.units.length;
        const a = s('a', { href: '#mapa', class: `stop way-${run} ${full ? 'full' : ''}`, 'aria-label': `${unmarked(seg.pt)}, ${RUNS[run].level}, ${closed} de ${seg.units.length} unidades encerradas` }, s('title', {}, `${seg.en}\n${unmarked(seg.pt)}`), s('circle', { cx: p.x, cy: p.y, r: 6.5 }), s('circle', { class: 'hit', cx: p.x, cy: p.y, r: 20 }));
        a.addEventListener('click', e => { e.preventDefault(); onSegment(seg.key); });
        stops.append(a);
      });
    }
    wood.append(...[...trees, ...pines(near)].sort((a, b) => a[0] - b[0]).map(x => x[1]));
    for (const [run, w] of Object.entries(WAY)) {
      const [x, y] = w.sign, text = RUNS[run].level, wide = 44 + text.length * 9.4, g = s('g', { class: 'run-name', 'aria-hidden': 'true', transform: `translate(${x} ${y})` }, s('rect', { class: 'plank', width: wide, height: 30, rx: 4 }), s('text', { x: 36, y: 20.5 }, text));
      const sign = runSign(run);
      for (const [k, v] of Object.entries({ x: 6, y: 3, width: 24, height: 24 })) sign.setAttribute(k, v);
      g.append(sign);
      svg.insertBefore(g, front);
    }
    svg.insertBefore(s('g', { 'aria-hidden': 'true' }, skier(840, 424, true, 'a'), skier(944, 364, false, 'b'), skier(1050, 300, true, 'c'), skier(1212, 330, false, 'a'), skier(770, 556, true, 'c')), front);
    if (near.pin) {
      const { x, y } = near.pin;
      svg.insertBefore(s('g', { class: 'pin', 'aria-hidden': 'true' }, s('path', { d: `M${x} ${y - 4}c-14-20-18-25-18-34a18 18 0 1 1 36 0c0 9-4 14-18 34z` }), s('circle', { class: 'eye', cx: x, cy: y - 38, r: 6.5 })), front);
    }
  });
  return scene;
}
