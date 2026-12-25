// What the drawings share: the trees, the horizon and the wood. Shapes only; every color comes from the style sheet.
const NS = 'http://www.w3.org/2000/svg';

export function s(tag, attrs = {}, ...kids) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) el.setAttribute(k, v);
  el.append(...kids.flat(Infinity).filter(x => x != null && x !== false));
  return el;
}

/** The same numbers every time, so that a drawing looks the same on every visit. */
export function dice(seed) {
  let r = (seed * 48271) % 2147483647 || 1;
  return () => (r = (r * 16807) % 2147483647) / 2147483647;
}
const n1 = x => Math.round(x * 10) / 10;

/** Leaves of an aspen seen from far: dots inside an oval, lighter where the sun is. */
function leaves(roll, count, [cx, cy, rx, ry], size) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = roll() * Math.PI * 2, d = Math.sqrt(roll()), x = Math.cos(a) * d, y = Math.sin(a) * d;
    const light = -x * 0.5 - y * 0.8 + (roll() - 0.5) * 0.7;
    out.push([light, s('circle', { class: light > 0.35 ? 'leaf-c' : light > -0.25 ? 'leaf-b' : 'leaf-a', cx: n1(cx + x * rx), cy: n1(cy + y * ry), r: n1(size * (0.75 + roll() * 0.5)) })]);
  }
  return out.sort((p, q) => p[0] - q[0]).map(p => p[1]);
}
const trunk = h => [
  s('path', { class: 'bark', d: `M-1.7 .4C-1.3-10-1.6-${h * 0.55}-.5-${h}H.5C1.4-${h * 0.55} 1.2-10 1.8 .4Z` }),
  s('path', { class: 'bark-shade', d: `M.5 .4C.4-10 .5-${h * 0.55} .2-${h}H.5C1.4-${h * 0.55} 1.2-10 1.8 .4Z` }),
  s('path', { class: 'bark-line', d: `M-1.4-4h1.3M-.2-9h1.4M-1.3-13.5h1M0-18h.9` }),
];
const BRANCH = ['M0-17C-2-21-5-23-8-25M0-20C2-24 5-26 8.4-28M0-24C-2-28-4-31-6-34M0-26C1-31 3-34 5-38M0-28C0-33-.6-37-1-41M-4.6-23C-6-25-6.4-28-6.6-30M4.6-26C6-28 6.2-31 6.4-33'];
const OVALS = [[[0, -28, 10.5, 13.5]], [[-2, -27, 9.5, 11.5], [2.4, -33, 7.6, 8.8]], [[0, -25, 11.2, 10], [0, -34, 7.4, 9]]];

function aspen(kind, v) {
  const roll = dice(31 + v * 17 + kind.length), h = 34;
  if (kind === 'bare') return [trunk(h), s('path', { class: 'twig', d: BRANCH[0] })];
  if (kind === 'part') return [trunk(h), s('path', { class: 'twig', d: BRANCH[0] }), leaves(roll, 15, [0, -29, 9.6, 12], 1.7)];
  return [trunk(h), OVALS[v].map(o => s('ellipse', { class: 'leaf-a', cx: o[0], cy: o[1], rx: o[2] * 0.84, ry: o[3] * 0.84 })), OVALS[v].map(o => leaves(roll, v ? 26 : 46, o, 2.3))];
}

function pine(v) {
  const w = [9.4, 7.8, 8.6][v], h = [43, 38, 32][v], tiers = [4, 4, 3][v];
  const out = [s('path', { class: 'pine-trunk', d: 'M-1.1 0h2.2v-6h-2.2z' })];
  for (let i = 0; i < tiers; i++) {
    const base = -3 - (i * (h - 14)) / tiers, half = w * (1 - i / (tiers + 0.7)), top = base - (h - 6) / tiers - 5;
    out.push(s('path', { class: i % 2 ? 'pine-b' : 'pine-a', d: `M0 ${n1(top)}L${n1(half)} ${n1(base)}Q${n1(half * 0.55)} ${n1(base - 1.8)} ${n1(half * 0.3)} ${n1(base + 0.6)}Q0 ${n1(base - 1.4)} ${n1(-half * 0.36)} ${n1(base + 0.6)}Q${n1(-half * 0.6)} ${n1(base - 1.8)} ${n1(-half)} ${n1(base)}Z` }));
    out.push(s('path', { class: 'pine-snow', d: `M0 ${n1(top)}L${n1(-half * 0.62)} ${n1(base - (base - top) * 0.36)}Q${n1(-half * 0.3)} ${n1(base - (base - top) * 0.5)} 0 ${n1(base - (base - top) * 0.42)}Q${n1(half * 0.08)} ${n1(top + (base - top) * 0.4)} 0 ${n1(top)}Z` }));
  }
  return out;
}

/** Small versions for the big map, where there are hundreds of them. */
const SMALL = {
  gold: () => [s('path', { class: 'bark', d: 'M-1.6 0h3.2l-.8-26h-1.6z' }), s('ellipse', { class: 'leaf-a', cx: 0, cy: -27, rx: 11, ry: 14 }), s('circle', { class: 'leaf-b', cx: -3, cy: -24, r: 7 }), s('circle', { class: 'leaf-b', cx: 3.4, cy: -31, r: 6.4 }), s('circle', { class: 'leaf-c', cx: -3.4, cy: -33, r: 5.4 })],
  part: () => [s('path', { class: 'bark', d: 'M-1.6 0h3.2l-.8-34h-1.6z' }), s('path', { class: 'twig heavy', d: BRANCH[0] }), s('circle', { class: 'leaf-b', cx: -5, cy: -26, r: 4 }), s('circle', { class: 'leaf-c', cx: 4, cy: -33, r: 4.2 })],
  bare: () => [s('path', { class: 'bark', d: 'M-1.6 0h3.2l-.8-34h-1.6z' }), s('path', { class: 'twig heavy', d: BRANCH[0] })],
  pine: () => [s('path', { class: 'pine-a', d: 'M0-40 9.5-17H5L11.5-2H-11.5L-5-17H-9.5Z' }), s('path', { class: 'pine-snow', d: 'M0-40-7.4-22Q-4-26-1-23ZM-4.8-16.4-9.6-6Q-5-11-1.4-8.4Z' })],
};

const BOX = '-16 -46 32 48';
/** The shapes every drawing uses. They live once in the page. */
export function symbols() {
  const sym = (id, kids) => s('symbol', { id, viewBox: BOX, overflow: 'visible' }, kids);
  return s('svg', { class: 'symbols', width: 0, height: 0, 'aria-hidden': 'true' },
    s('defs', {}, s('radialGradient', { id: 'sun-glow' }, s('stop', { offset: '0.1', class: 'sun-in' }), s('stop', { offset: '0.4', class: 'sun-mid' }), s('stop', { offset: '1', class: 'sun-out' })), ['snow', 'shade', 'stone', 'stone-dark'].map(k => s('linearGradient', { id: `hill-${k}`, x1: 0, y1: 0, x2: 0, y2: 1 }, s('stop', { offset: 0.62, class: `hill-${k}` }), s('stop', { offset: 0.97, class: 'hill-foot' }))), s('marker', { id: 'tip', viewBox: '0 0 8 8', refX: 5, refY: 4, markerWidth: 5, markerHeight: 5, orient: 'auto' }, s('path', { class: 'tip-head', d: 'M0 0 8 4 0 8z' }))),
    ['gold', 'part', 'bare'].flatMap(k => [0, 1, 2].map(v => sym(`t-${k}-${v}`, aspen(k, v)))),
    [0, 1, 2].map(v => sym(`t-pine-${v}`, pine(v))),
    Object.entries(SMALL).map(([k, make]) => sym(`t-${k}-s`, make())));
}

/** One tree standing at (x, y), `h` tall. */
export const tree = (kind, x, y, h, cls) => s('use', { href: `#t-${kind}`, class: cls, x: n1(x - h / 3), y: n1(y - (h * 46) / 48), width: n1((h * 2) / 3), height: n1(h) });

/** A soft line of hills between x 0 and `w`, closed at the bottom. */
function ridge(roll, w, top, deep, step, bottom, sharp = false) {
  let d = `M0 ${n1(top + roll() * deep)}`;
  for (let x = step; x < w + step; x += step) {
    const y = top + roll() * deep, back = x - step / 2;
    d += sharp ? `L${n1(back + (roll() - 0.5) * step * 0.3)} ${n1(top + roll() * deep * 0.7)}L${n1(x)} ${n1(y)}` : `S${n1(back)} ${n1(y)} ${n1(x)} ${n1(y)}`;
  }
  return `${d}V${bottom}H0Z`;
}

/** The northern lights: ribbons that end in a point. Each pair is the distance from the middle and the part of the height. */
const AURORA = [
  'M-150,.5C-20,.02 90,.44 230,.14S430,.34 590,.04S820,.16 1000,-.02C850,.3 760,.24 640,.27S420,.58 260,.38S20,.52 -150,.5Z',
  'M-900,.34C-800,.06 -720,.3 -610,.1S-440,.22 -330,.05C-420,.32 -520,.26 -610,.27S-800,.4 -900,.34Z',
];

/**
 * The horizon that opens every page: sky, far mountains, a line of trees, and snow that becomes the page.
 * It is drawn long enough for a wide and low window to show it from the snow to the sky, and a narrow one shows the middle, where the sun is.
 * @param {{sky: string, seed?: number, w?: number, h?: number, gold?: number, clear?: number, deep?: number, behind?: Element[], front?: Element[]}} opts
 *   `gold`: how many of the aspens have leaves, 0 to 1. `clear`: how far from the middle the wood begins, to leave room for a scene, which stands on flat snow `deep` above the bottom.
 */
export function horizon({ sky, seed = 7, w = innerWidth < 700 ? 1440 : 2400, h = 170, gold = 1, clear, deep = 34, behind, front }) {
  const flat = x => (clear === undefined ? 1 : Math.min(1, Math.max(0, (Math.abs(x - w / 2) - clear) / 130)));
  const roll = dice(seed), ground = x => h - deep + (Math.sin(x / 210 + seed) * 9 + Math.sin(x / 77) * 3) * flat(x);
  const middle = kids => (kids ? [s('g', { transform: `translate(${w / 2} ${h - deep})` }, kids)] : []);
  const el = s('svg', { class: 'horizon', viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'xMidYMax slice', 'aria-hidden': 'true' });
  const sun = { cx: w / 2 + 403, cy: h * 0.42 }, stars = Array.from({ length: Math.round(w / 24) }, () => s('circle', { class: 'star', cx: n1(roll() * w), cy: n1(roll() * h * 0.55), r: n1(0.5 + roll() * 0.9) }));
  el.append(...stars,
    s('circle', { class: 'sun-halo', ...sun, r: h * 0.9 }), s('circle', { class: 'sun', ...sun, r: h * 0.12 }),
    ...AURORA.map(ribbon => s('path', { class: 'aurora', d: ribbon.replace(/(-?\d+),(-?[\d.]+)/g, (_, x, y) => `${w / 2 + +x} ${n1(y * h)}`) })),
    s('path', { class: 'far', d: ridge(roll, w, h * 0.3, h * 0.26, 96, h, true) }),
    s('path', { class: 'near', d: ridge(roll, w, h * 0.52, h * 0.16, 180, h) }), ...middle(behind));
  const wood = [];
  for (let x = -6; x < w + 10; x += 11 + roll() * 9) {
    const open = Math.sin(x / 170 + seed * 2) > 0.62; // clearings, so that the line breathes
    if (open || (clear !== undefined && Math.abs(x - w / 2) < clear)) continue;
    const pineHere = roll() < 0.62, y = ground(x) + 2 - roll() * 8, size = (pineHere ? 30 : 34) + roll() * 24;
    wood.push([y, tree(pineHere ? `pine-${Math.floor(roll() * 3)}` : `${roll() < gold ? 'gold' : 'bare'}-${Math.floor(roll() * 3)}`, x, y, size)]);
  }
  el.append(...wood.sort((a, b) => a[0] - b[0]).map(x => x[1]));
  let d = `M0 ${n1(ground(0))}`;
  for (let x = 40; x <= w; x += 40) d += `L${x} ${n1(ground(x))}`;
  el.append(s('path', { class: 'snow', d: `${d}V${h}H0Z` }), ...middle(front));
  return el;
}

/** The hour of the day of each run: the day goes by as the level goes up. */
export const SKY = { green: 'morning', blue: 'midday', black: 'sunset', double: 'night' };

/** A trunk seen from close, with the dark eyes that aspens keep where branches fell. */
export function closeTrunk(x, w, h, seed) {
  const roll = dice(seed), marks = [], lean = (roll() - 0.5) * w * 0.7;
  const at = y => x + lean * (y / h);
  for (let y = 26; y < h - 20; y += 26 + roll() * 46) {
    const side = roll(), cx = at(y);
    if (roll() < 0.42) {
      const r = w * (0.17 + roll() * 0.1), ex = cx + (side - 0.5) * w * 0.34;
      marks.push(s('path', { class: 'bark-mark', d: `M${n1(ex - r * 1.7)} ${n1(y - r * 0.5)}Q${n1(ex)} ${n1(y - r * 2)} ${n1(ex + r * 1.7)} ${n1(y - r * 0.5)}Q${n1(ex)} ${n1(y - r * 1.2)} ${n1(ex - r * 1.7)} ${n1(y - r * 0.5)}Z` }), s('ellipse', { class: 'bark-mark', cx: n1(ex), cy: n1(y + r * 0.2), rx: n1(r), ry: n1(r * 0.72) }));
    } else {
      const left = side < 0.5, len = w * (0.2 + roll() * 0.34), from = left ? cx - w / 2 : cx + w / 2 - len;
      marks.push(s('path', { class: 'bark-mark', d: `M${n1(from)} ${n1(y)}q${n1(len / 2)} ${n1(1.5 + roll() * 3)} ${n1(len)} 0q${n1(-len / 2)} ${n1(-2.4)} ${n1(-len)} 0Z` }));
    }
  }
  const half = w / 2, sh = `M${n1(x + half * 0.2)} 0L${n1(at(h) + half * 0.3)} ${h}H${n1(at(h) + half * 1.16)}L${n1(x + half)} 0Z`;
  return s('g', {}, s('path', { class: 'bark', d: `M${n1(x - half)} 0L${n1(at(h) - half * 1.16)} ${h}H${n1(at(h) + half * 1.16)}L${n1(x + half)} 0Z` }), s('path', { class: 'bark-shade', d: sh }), marks);
}

export const LEAF = 'M0 9.5C-7 7.5-10 2.5-8.4-2.4-7-6.6-3-7.6 0-11 3-7.6 7-6.6 8.4-2.4 10 2.5 7 7.5 0 9.5Z';
/** A bough of golden leaves, near enough to see their shape. */
export function bough(cx, cy, rx, ry, count, seed) {
  const roll = dice(seed), out = [];
  for (let i = 0; i < count; i++) {
    const a = roll() * Math.PI * 2, d = roll() ** 0.6, x = cx + Math.cos(a) * d * rx, y = cy + Math.sin(a) * d * ry, r = 7 + roll() * 8;
    const c = ['leaf-a', 'leaf-b', 'leaf-b', 'leaf-c'][Math.floor(roll() * 4)];
    out.push(s('path', { class: c, transform: `translate(${n1(x)} ${n1(y)}) rotate(${Math.round(roll() * 360)}) scale(${n1(r / 10)})`, d: LEAF }));
  }
  return s('g', {}, out);
}

/** A few golden leaves that fall once over `host`, after an answer that came without help. */
export function leaffall(host, seed = 5) {
  const roll = dice(seed + performance.now() % 997 | 1), el = s('svg', { class: 'leaffall', 'aria-hidden': 'true' });
  for (let i = 0; i < 9; i++) el.append(s('svg', { x: `${Math.round(8 + roll() * 84)}%`, y: 0, overflow: 'visible' }, s('g', { style: `--dx:${Math.round((roll() - 0.5) * 90)}px;--r:${Math.round((roll() - 0.5) * 520)}deg;--w:${(roll() * 0.5).toFixed(2)}s` }, s('path', { class: ['leaf-a', 'leaf-b', 'leaf-c'][i % 3], d: 'M0 9.5C-7 7.500-10 2.500-8.400-2.400-7-6.600-3-7.600 0-11 3-7.600 7-6.600 8.400-2.400 10 2.500 7 7.500 0 9.500Z' }))));
  host.append(el);
  setTimeout(() => el.remove(), 3200);
}

/** A book seen a little from the side, with the sign of its run. The page gives it the color of the run, or leaves it blank while it is not open here. */
export function bookCover(run) {
  const mark = { green: s('circle', { cx: 23, cy: 27, r: 6 }), blue: s('rect', { x: 17.5, y: 21.5, width: 11, height: 11 }), black: s('path', { d: 'M23 19.5 30.500 27 23 34.500 15.500 27Z' }), double: s('path', { d: 'M18 20 24 27 18 34 12 27ZM28 20 34 27 28 34 22 27Z' }) }[run];
  return s('svg', { class: 'cover', viewBox: '0 0 48 60', 'aria-hidden': 'true' },
    s('path', { class: 'pages', d: 'M7 53.500Q7 57.500 11 57.500H43.500V50.500H11Q7 50.500 7 53.500Z' }), s('path', { class: 'leaf-line', d: 'M12 52.600H43M12 54.200H43M12 55.800H43' }),
    s('path', { class: 'board', d: 'M11 2.500H41Q43.500 2.500 43.500 5V50.500H11Q7 50.500 7 54V6.500Q7 2.500 11 2.500Z' }), s('path', { class: 'spine', d: 'M11 2.500Q7 2.500 7 6.500V54Q7 50.500 11 50.500H12.500V2.500Z' }),
    s('rect', { class: 'plate', x: 13.5, y: 17.5, width: 19, height: 19, rx: 2.5 }), s('g', { class: `sign-${run}` }, mark));
}
