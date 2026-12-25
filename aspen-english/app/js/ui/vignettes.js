// The places of the mountain: one for each step of a unit, and one for each page of the guide and of the learner.
// Every place stands on the same snow and under the same sky as the run, and shows what is done there. y goes up from the snow.
import { s, dice, tree, horizon, LEAF } from './art.js';

const p = (c, d, more) => s('path', { class: c, d, ...more });
const o = (c, cx, cy, r, ry) => (ry ? s('ellipse', { class: c, cx, cy, rx: r, ry }) : s('circle', { class: c, cx, cy, r }));
const box = (c, x, y, width, height, rx) => s('rect', { class: c, x, y, width, height, rx });
const line = (c, d, width, more) => s('path', { class: `l ${c}`, d, 'stroke-width': width, ...more });
const at = (x, y, kids, { k = 1, turn = 0, flip } = {}) => s('g', { transform: `translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${k !== 1 || flip ? ` scale(${flip ? -k : k} ${k})` : ''}` }, kids);
const times = (n, f) => Array.from({ length: n }, (_, i) => f(i));

/* Who is on the mountain. Everyone is seen from a distance: a suit, a hat and what they are doing. */

/** On skis, from the side, going down to the right. */
const skier = (x, y, suit, opts) => at(x, y, [
  line('l-ink', 'M-19 1H17Q22 1 24-3', 2.4), line('l-ink', 'M-13 4H22Q27 4 29 0', 2.4), line('l-pants', 'M-3-1-7-11 3-17', 6.5), line(`l-${suit}`, 'M2-18 9-29', 10),
  line(`l-${suit}`, 'M8-28 17-20', 4.4), line('l-ink', 'M17-21-12-6', 1.4), o('m-skin', 14.5, -36, 4.6), p('m-ink', 'M8.500-36C8-43 18-45 20-38L14-37Z')], opts);
/** Walking to the right, with a pack. */
const walker = (x, y, suit, opts) => at(x, y, [
  line('l-pants', 'M0-15-6-1M1-15 6-8 7-1', 5), box('m-green', -11, -34, 9, 15, 3), line(`l-${suit}`, 'M0-18 1-31', 9), line(`l-${suit}`, 'M2-30 9-22', 3.6), o('m-skin', 2, -40, 4.8), p('m-gold', 'M-4-41C-4-48 8-48 8-41Z')], opts);
/** Seated, looking to the right. */
const seated = (x, y, suit, hat, opts) => at(x, y, [
  line('l-pants', 'M0-5 18-6 20 12', 8), line('l-ink', 'M20 13H26', 5), line(`l-${suit}`, 'M0-8 3-26', 14), o('m-skin', 7, -42, 7), p(`m-${hat}`, 'M-1.500-42C-3-54 16-55 16-43 10-46 4-45-1.500-42Z')], opts);

/** Loops of handwriting that follow the ground. `tall` says how high each letter goes. */
function handwriting(x0, x1, ground, tall) {
  const n = tall.length, out = [];
  for (let t = 0; t <= n * Math.PI * 2; t += 0.22) {
    const k = tall[Math.min(n - 1, Math.floor(t / (Math.PI * 2)))], x = x0 + ((x1 - x0) * t) / (n * Math.PI * 2) - 7 * Math.sin(t);
    out.push(`${x.toFixed(1)} ${(ground(x) - k + k * Math.cos(t)).toFixed(1)}`);
  }
  return `M${out.join('L')}`;
}
/** A row of clouds seen from above. */
function clouds(c, y, seed) {
  const roll = dice(seed);
  let d = `M-1300 60V${y}`;
  for (let x = -1300; x < 1300;) { const w = 34 + roll() * 40; d += `a${(w * 0.56).toFixed(1)} ${(w * 0.5).toFixed(1)} 0 0 1 ${w.toFixed(1)} ${((roll() - 0.5) * 6).toFixed(1)}`; x += w; }
  return p(c, `${d}V60Z`);
}
/** The bird that stays all winter. */
const cardinal = (x, y, opts) => at(x, y, [
  p('m-red-dark', 'M-10-3-29 9-25 12-6 3Z'), p('m-red', 'M-13-3C-13-14-4-19 3-20 3-27 7-32 13-37 12-31 18-28 18-20 18-8 8 1-3 1-9 1-13 0-13-3Z'), p('m-red-dark', 'M-13-3C-11-12-1-14 6-10 4-4-4 1-13-3Z'),
  p('m-black', 'M12-25C17-26 19-22 18.500-18 15-16 11-18 10.500-22Z'), p('m-gold', 'M17.500-24 25-20 17.500-17Z'), o('m-cream', 13, -26.5, 1.2), line('l-ink', 'M-2 1V7M3 1V7', 1.6)], opts);
const flame = () => [p('m-red', 'M0 0C-15 0-23-8-23-20-23-32-13-35-11-49-4-44 0-51-1-62 9-53 22-43 22-22 22-8 13 0 0 0Z'), p('m-orange', 'M0-1C-10-1-15-7-15-16-15-25-7-28-6-37 0-33 2-37 1-45 8-38 15-30 15-17 15-7 9-1 0-1Z'), p('m-glow', 'M0-2C-6-2-8-6-8-11-8-17-2-19 0-27 5-21 9-17 9-11 9-6 6-2 0-2Z')];

const PLACES = {
  /* Grammar: what cannot be seen from above, and holds everything up. */
  roots: { look: [-6, -104, 168], clear: 122, deep: 58, front: () => [
    p('m-earth', 'M-150 6C-118-3-84 3-52 1S-8-3 24 1 86-3 116 1 146 2 152 9C152 28 128 42 92 46S34 50-2 49-74 50-108 43-150 26-150 6Z'),
    p('m-earth-dark', 'M-143 24C-104 15-52 26-4 21S98 17 146 26C137 36 118 43 92 46S34 50-2 49-74 50-108 43-136 34-143 24Z'),
    line('l-root', 'M-118 29C-80 19-42 31-2 25S82 20 118 29', 5.2),
    line('l-root', 'M-88 1C-88 13-78 19-66 24M-34 1C-35 13-27 20-15 25M24 1C24 12 14 20 3 25M80 1C80 12 68 18 54 22', 4.2),
    line('l-root', 'M-78 24C-86 30-96 31-106 35M-46 27C-51 34-45 38-44 44M-12 26C-15 34-6 38-4 45M32 24C37 32 48 34 52 42M74 22C86 28 96 27 104 35M-60 24C-66 32-62 36-66 42M10 25C14 32 12 38 18 43', 1.8),
    ...[[-88, 104, 0], [-34, 92, 1], [24, 110, 2], [80, 90, 0]].map(([x, h, v]) => tree(`gold-${v}`, x, 5, h))] },
  /* Vocabulary: one leaf at a time. */
  leaves: { look: [-28, -112, 150], front: () => {
    const leaf = (x, y, r, turn, i) => at(x, y, [p(`leaf-${'bcba'[i % 4]}`, LEAF), line('l-vein', 'M0 13V-7M0 4-4.800-.4M0 4 4.800-.4M0-1.200-3.600-4.600M0-1.200 3.600-4.600', 0.8)], { k: r / 10, turn });
    return [p('m-twig', 'M-1300-190C-700-176-300-150-200-132S-108-107-52-101 56-107 116-84C56-103-2-95-52-95S-140-104-200-122-700-158-1300-160Z'), line('l-twig', 'M-120-111C-108-96-96-92-84-90M-30-98C-24-84-12-78 0-74M44-100C56-90 62-84 76-80M-76-100C-78-88-84-80-92-74', 2.4),
      ...[[-166, -104, 17, 200], [-132, -92, 21, 168], [-96, -60, 23, 196], [-70, -78, 17, 150], [-40, -70, 21, 186], [4, -56, 24, 172], [28, -82, 18, 205], [62, -66, 20, 160], [88, -62, 22, 190], [118, -72, 18, 156], [-20, -88, 14, 214]].map((x, i) => leaf(...x, i)),
      leaf(-62, -14, 12, 48, 1), leaf(46, -20, 13, -36, 3), leaf(96, 4, 12, 96, 2), leaf(-110, 8, 11, 120, 0), leaf(-4, 12, 12, 70, 1)];
  } },
  /* PDF Exercises: the four books, on the shelf of the cabin. */
  cabin: { look: [4, -116, 150], clear: 104, front: () => {
    const spine = ['green', 'gold', 'blue', 'ink', 'red', 'green', 'cream', 'blue', 'gold'], roll = dice(9);
    const shelf = (x, y, n, from) => { let left = x; return times(n, i => { const w = 5 + Math.round(roll() * 2), h = 9 + Math.round(roll() * 4), b = box(`m-${spine[(i + from) % 9]}`, left, y - h, w, h, 0.6); left += w + 0.8; return b; }); };
    return [box('m-wood-dark', 30, -112, 15, 34), box('m-snow', 27, -115, 21, 6, 2.5), o('v-smoke', 42, -124, 6), o('v-smoke', 53, -132, 8), box('m-wood', -62, -54, 124, 56), p('m-wood', 'M-68-52 0-104 68-52Z'),
      line('l-wood-dark', 'M-62-42H62M-62-31H62M-62-20H62M-62-9H62M-50-64H50M-34-76H34M-18-88H18', 1.5), p('m-snow', 'M-80-49 0-112 80-49 71-42 0-97-71-42Z'), p('m-snow-shade', 'M0-112 80-49 71-42 0-97Z'),
      box('m-wood-dark', -52, -46, 70, 38, 2), box('m-glow', -49, -43, 64, 32, 1), box('m-wood-dark', -49, -28, 64, 2.2), ...shelf(-46, -28, 9, 0), ...shelf(-46, -11, 8, 4), box('m-wood-dark', 27, -40, 25, 42, 2), o('m-gold', 47, -18, 1.8), box('m-snow', 21, -1, 38, 6, 3)];
  } },
  /* Listening: the bell is heard before anyone is seen. */
  bell: { look: [-6, -120, 128], clear: 92, front: () => [
    p('m-wood', 'M-44 3V-116H-32V3Z'), p('m-wood-dark', 'M-36 3V-116H-32V3Z'), line('l-wood', 'M-34-74-10-98', 6), box('m-wood', -52, -110, 82, 11, 2), box('m-wood-dark', -52, -102, 82, 3), p('m-snow', 'M-54-109C-46-118-30-119-12-116S22-118 32-109C10-107-30-107-54-109Z'),
    line('l-red', 'M8-99V-86', 5.5), at(8, -86, [o('m-steel', 0, 49, 5.5), p('m-gold', 'M-10 0H10C13 0 14 2 15 5L25 40C26 45 23 48 19 48H-19C-23 48-26 45-25 40L-15 5C-14 2-13 0-10 0Z'), p('m-gold-dark', 'M4 0H10C13 0 14 2 15 5L25 40C26 45 23 48 19 48H10Z'), line('l-gold-dark', 'M-22.500 36H22.500', 2)], { turn: 9 }),
    ...[[0, 1], [1, 0.72], [2, 0.42]].flatMap(([i, op]) => { const r = 44 + i * 21, dy = 19 + i * 11; return [line('l-ink', `M${46 + i * 19}${-62 - dy}A${r} ${r} 0 0 1 ${46 + i * 19}${-62 + dy}`, 3.4, { opacity: op }), line('l-ink', `M${-58 - i * 19}${-62 - dy}A${r} ${r} 0 0 0 ${-58 - i * 19}${-62 + dy}`, 3.4, { opacity: op })]; })] },
  /* Speaking: nineteen minutes on the lift, side by side. */
  chair: { look: [0, -108, 118], clear: 84, deep: 22, front: () => {
    const rider = (x, suit, hat, turn) => at(x, 0, [line('l-pants', 'M-6-34-7-10M7-34 7-10', 9), line('l-ink', 'M-17-5H4Q8-5 10-9M-2-1H19Q23-1 25-5', 2.8), p(`m-${suit}`, 'M-17-32V-52C-17-64-10-68 0-68S17-64 17-52V-32Z'), line(`l-${suit}-dark`, 'M-14-57-15-44M14-57 15-44', 5.500),
      at(0, -79, [o('m-skin', 0, 0, 9), p(`m-${hat}`, 'M-10-1C-11-15 11-15 10-1Z'), box('m-cream', -11, -4, 22, 4.6, 2.3), o('m-cream', 0, -13, 3.2)], { turn })]);
    return [line('l-steel', 'M-1300-146-160-134 0-130 1300-128', 2.6), p('m-steel', 'M-172 30V-138H-163V30Z'), line('l-steel', 'M-182-136H-152', 5), line('l-steel', 'M0-130V-104M0-104C-34-104-56-98-56-78V-38M0-104C34-104 56-98 56-78V-38', 3.6),
      box('m-wood', -52, -66, 104, 30, 6), box('m-wood-dark', -58, -37, 116, 8, 4), rider(-24, 'red', 'blue', 8), rider(24, 'blue', 'red', -8), line('l-steel', 'M-56-46H56', 3.4),
      p('m-snow', 'M-112-118H-78A8 8 0 0 1-70-110V-104A8 8 0 0 1-78-96L-66-88-90-96H-112A8 8 0 0 1-120-104V-110A8 8 0 0 1-112-118Z'), line('l-snow-shade', 'M-111-110H-80M-111-103H-90', 2.4), p('m-gold', 'M78-108H106A8 8 0 0 1 114-100V-95A8 8 0 0 1 106-87H92L68-79 78-87A8 8 0 0 1 70-95V-100A8 8 0 0 1 78-108Z'), line('l-gold-dark', 'M79-101H104M79-94H96', 2.4)];
  } },
  /* Pronunciation: in the cold, the sound can be seen leaving the mouth. */
  breath: { look: [-22, -126, 140], clear: 104, front: () => [
    p('m-red', 'M-116 36C-114 4-96-18-66-23L-26-22C-10-14-2 6 0 36Z'), p('m-red-dark', 'M-46 36C-46 16-40-4-28-21C-10-14-2 6 0 36Z'),
    p('m-hair', 'M-74-66C-78-44-72-30-62-22L-44-34-42-66Z'), p('m-skin', 'M-62-70C-60-46-56-34-50-24H-26C-26-31-26-33-23-35-15-34-8-35-6-40-5-43-7-45-6-47L-11-50.500C-8-52-3-53-3-56L-6-59C-4-61 2-62 1-65 0-69-6-74-7-82Z'),
    p('m-gold', 'M-72-34C-56-26-36-25-22-31L-17-18C-34-10-60-11-76-20Z'), p('m-gold-dark', 'M-40-15-34 18-46 22-54-13Z'),
    p('m-blue', 'M-76-72C-80-104-54-122-32-118-10-114 0-100-3-80-28-88-56-84-76-72Z'), p('m-blue-dark', 'M-79-73C-56-88-24-90-1-82L-2-70C-26-78-54-74-76-61Z'), o('m-cream', -40, -122, 8), line('l-ink', 'M-19-66q3.500 3 7 .5', 2),
    ...[[8, -54, 4], [20, -57, 7], [36, -61, 10], [56, -59, 13], [78, -66, 16], [98, -58, 12], [66, -74, 11]].map(([x, y, r]) => o('v-breath', x, y, r)),
    line('l-ink', 'M112-86A46 46 0 0 1 112-40', 3, { opacity: 0.7 }), line('l-ink', 'M128-96A64 64 0 0 1 128-30', 3, { opacity: 0.4 })] },
  /* Shadowing: the same line, a moment later. */
  tracks: { look: [78, -84, 130], clear: 226, front: () => {
    const way = 'M-196-106C-176-98-150-108-138-94S-106-86-94-72-58-70-46-54-8-54 4-38 40-34 50-22';
    return [p('m-snow', 'M-480 8C-392-22-322-110-226-121S-84-72-26-48 118-8 250 4V40H-480Z'), p('m-snow-shade', 'M-480 8C-392-22-322-110-226-121-262-84-292-36-318 12Z'),
      line('l-track', way, 3.4), at(26, 1, [line('l-track', `${way}L96-6`, 3.4)]), skier(48, -27, 'red', { turn: 14 }), skier(120, -8, 'blue', { turn: 8 }), tree('pine-0', -206, -100, 46), tree('gold-1', -182, -92, 40), tree('pine-2', 178, 6, 62), tree('gold-0', 204, 10, 54)];
  } },
  /* Reading: a page, a fire and nobody in a hurry. */
  fire: { look: [4, -92, 150], clear: 104, front: () => [
    o('v-fireglow', 42, 2, 96, 26), line('l-wood-dark', 'M20 3 66-9', 9), line('l-wood', 'M20-9 66 3', 9), at(43, -2, flame()), ...[[30, -78, 1.8], [52, -88, 1.4], [46, -70, 1.6], [62, -72, 1.2]].map(x => o('m-orange', ...x)),
    box('m-wood', -92, -15, 62, 17, 8), o('m-wood-light', -84, -6.5, 8), o('m-wood', -84, -6.5, 4), seated(-58, -12, 'blue', 'red', { k: 1.25 }), p('m-red', 'M-34-44-13-60-7-47-28-31Z'), p('m-cream', 'M-34-47-22-56-16-43-28-34ZM-21-56-10-61-5-49-16-43Z'), line('l-blue-dark', 'M-53-40-40-31-26-38', 6)] },
  /* Writing: a line of one's own on snow that nobody has touched. */
  script: { look: [66, -104, 128], clear: 236, front: () => {
    const ground = x => -26 - 46 * Math.exp(-((x + 6) ** 2) / 26000) + x * 0.02;
    return [p('m-snow', 'M-460 8C-350-8-250-58-130-78S90-90 200-44 360-4 460 6V40H-460Z'), p('m-snow-shade', 'M118-80C168-66 214-40 262-24S380-2 460 6H330C250 2 176-40 118-80Z', { opacity: 0.6 }),
      line('l-track', handwriting(-128, 100, ground, [8, 8, 17, 8, 8, 8, 16, 8, 17, 8, 8, 12]), 3.4), skier(112, ground(112) - 4, 'red', { turn: 6 }), tree('pine-1', -224, -26, 58), tree('gold-0', 226, -14, 60)];
  } },
  /* Translation: from one side to the other and back. */
  bridge: { look: [0, -104, 150], clear: 252, front: () => {
    const deck = x => -58 + 20 * (1 - (x / 92) ** 2), rope = x => -92 + 26 * (1 - (x / 92) ** 2), side = flip => at(0, 0, [p('m-stone', 'M-420 10C-360-30-290-58-206-62L-96-60-86-34-94-10-82 10Z'), p('m-stone-dark', 'M-128-58-96-60-86-34-94-10-82 10H-120L-112-20Z'), p('m-snow', 'M-440 10C-360-36-290-66-206-70L-90-66C-86-60-92-54-100-54-122-58-140-46-164-50-224-60-300-34-360 6Z')], { flip });
    return [p('v-ice', 'M-110 12C-40-6 40-6 110 12Z'), side(false), side(true), line('l-wood-dark', `M-92 ${deck(92)}Q0 ${deck(0) + 20} 92 ${deck(92)}`, 6.500), line('l-wood-light', `M-92 ${deck(92)}Q0 ${deck(0) + 20} 92 ${deck(92)}`, 4, { 'stroke-dasharray': '6 2.4' }),
      line('l-ink', `M-92 ${rope(92)}Q0 ${rope(0) + 26} 92 ${rope(92)}`, 2), line('l-ink', times(9, i => { const x = -72 + i * 18; return `M${x} ${rope(x).toFixed(1)}V${deck(x).toFixed(1)}`; }).join(''), 1.2), box('m-wood-dark', -98, -96, 8, 40, 2), box('m-wood-dark', 90, -96, 8, 40, 2),
      line('l-steel', 'M-94-94V-128M94-94V-128', 2.4), p('m-green', 'M-93-128C-80-133-72-124-58-128V-120H-93Z'), p('m-gold', 'M-93-120H-58V-112C-72-108-80-117-93-112Z'), p('m-blue', 'M95-128C108-133 116-124 130-128V-120H95Z'), p('m-red', 'M95-120H130V-112C116-108 108-117 95-112Z'), walker(6, deck(6) - 3, 'red')];
  } },
  /* Thinking in English: above the clouds there is nobody to translate for. */
  above: { look: [0, -132, 150], clear: 1300, behind: () => [clouds('v-cloud-far', -28, 3)], front: () => [
    p('m-snow', 'M-190 40-96-24-66-28-22-76 2-94 24-72 44-46 76-36 180 40Z'), p('m-snow-shade', 'M2-94 24-72 44-46 76-36 180 40H60L34-20 12-42Z'), p('m-stone', 'M-66-28-22-76-28-46-48-16ZM24-72 44-46 40-28 26-46Z'),
    at(0, -92, [line('l-pants', 'M0-2 10-3 13 6', 4.6), line('l-red', 'M0-4 0-15', 7.5), o('m-skin', 1.5, -23, 4.4), p('m-blue', 'M-4-23C-4-30 7-31 7-24Z')]), clouds('v-cloud', 6, 8), clouds('snow', 22, 14)] },
  /* Review: back over one's own tracks. */
  fox: { look: [82, -46, 118], clear: 128, deep: 42, front: () => {
    const prints = times(26, i => { const a = 0.32 + (i / 25) * 5.3, r = i % 2 ? 1 : 0.94, x = -18 + Math.cos(a) * 100 * r, y = 4 + Math.sin(a) * 25 * r, k = 0.8 + (y + 22) / 60; return o('m-print', x.toFixed(1), y.toFixed(1), (3.6 * k).toFixed(1), (2 * k).toFixed(1)); });
    return [...prints, tree('pine-0', -26, 6, 104), tree('pine-2', 4, 10, 66), at(62, -30, [
      p('m-orange', 'M54 16C74 2 92 12 96 28 84 38 64 34 52 28Z'), p('m-cream', 'M84 13C92 17 95 22 96 28 90 32 84 34 78 34 84 28 86 20 84 13Z'),
      p('m-orange-dark', 'M20 32 17 52H23L30 34ZM48 32 47 52H53L58 30Z'), p('m-orange', 'M16 14C28 6 46 8 56 16 62 22 62 32 54 36H24C14 32 10 22 16 14Z'), p('m-orange', 'M28 32 27 53H33L38 34ZM54 28 57 53H63L62 26Z'), p('m-sock', 'M17.500 46 17 52.500H23L24 46ZM27.300 46 27 53.500H33L34 46ZM47.200 46 47 52.500H53L53.500 46ZM56.200 46 57 53.500H63V46Z'),
      p('m-orange', 'M30 14C26 2 18-4 12-4L10-16 2-5C-6-2-10 6-20 10-12 18 0 20 10 20 18 22 28 24 30 14Z'), p('m-orange-dark', 'M12-4 20-14 22 2Z'), p('m-cream', 'M-20 10C-10 10-2 8 6 12 6 18 0 20-6 18-12 17-16 14-20 10Z'), o('m-ink', -19, 10, 2.6), o('m-ink', -1, 4, 1.7)])];
  } },
  /* Final Assessment: the top, reached on foot. */
  summit: { clear: 262, look: [-14, -112, 118], front: () => [at(0, 4, [
    p('m-snow', 'M-290 10-190-34-150-34-92-80-62-74 0-104 36-78 70-78 134-36 176-32 290 10Z'), p('m-snow-shade', 'M0-104 36-78 70-78 134-36 176-32 290 10H120L64-40 26-62Z'), p('m-stone', 'M-92-80-62-74-70-54-96-40-124-54ZM70-78 134-36 98-46 74-62Z'),
    line('l-run', 'M-168 8C-120-6-52-8-34-22S-68-46-44-58 2-68-14-84-2-100 0-102', 4, { 'stroke-dasharray': '.1 7.500' }), line('l-ink', 'M2-102V-134', 2.6), p('m-red', 'M3-134C14-139 22-129 36-134V-116C22-111 14-121 3-116Z'),
    at(-14, -96, [line('l-pants', 'M-1-8-4 2M1-8 5 1', 4.6), line('l-blue', 'M0-10V-20', 8), line('l-blue', 'M-2-19-10-29M2-19 9-29', 3.4), o('m-skin', 0, -28, 4.4), p('m-gold', 'M-5-28C-5-36 5-36 5-28Z')])], { k: 0.86 })] },

  /* The guide: where the trails meet. */
  signs: { look: [6, -122, 138], clear: 88, front: () => [
    box('m-wood-dark', -6, -120, 12, 124, 2), p('m-snow', 'M-9-119C-9-128 9-128 9-119Z'), p('m-wood', 'M-34-112H54L66-101 54-90H-34Z'), p('m-wood-light', 'M34-82H-52L-64-71-52-60H34Z'), p('m-wood', 'M-28-52H46L58-41 46-30H-28Z'),
    line('l-cream', 'M-10-101H42M-38-71H4M-4-41H32', 4.4), o('m-green', -22, -101, 5.6), box('m-blue', 14, -76.500, 11, 11, 1), p('m-ink', 'M-16-48-9.500-41-16-34-22.500-41Z'), p('m-snow', 'M-36-112C-20-117 30-118 56-112ZM36-82C10-87-40-87-54-82ZM-30-52C-10-57 30-57 48-52Z')] },
  /* The helper verbs: each word on a chair of its own. */
  words: { look: [-4, -112, 158], clear: 128, front: () => [line('l-steel', 'M-1300-132-160-124 0-120 1300-116', 2.6),
    ...[['be', -78, 'm-green'], ['do', 0, 'm-red'], ['to', 78, 'm-blue']].flatMap(([word, x, c], i) => { const y = -122 + i * 2; return [line('l-steel', `M${x} ${y}V-104M${x - 30}-50V-86C${x - 30}-99 ${x - 20}-104 ${x}-104S${x + 30}-99 ${x + 30}-86V-50`, 3), box('m-wood', x - 27, -78, 54, 28, 4), box('m-wood-dark', x - 32, -51, 64, 7, 3), box(c, x - 27, -78, 54, 5, 2),
      s('text', { class: 'chair-word', x, y: -56, 'text-anchor': 'middle' }, word)]; })] },
  /* The tenses: the same sun, before, now and later. */
  days: { look: [0, -136, 212], clear: 172, behind: () => [line('l-gold', 'M-176 0C-150-58-74-84 0-84S150-58 176 0', 2.6, { 'stroke-dasharray': '.1 8' }), ...[[-154, -28, 0.45], [-88, -68, 0.7]].map(([x, y, op]) => s('g', { opacity: op }, o('m-gold', x, y, 12))), o('v-fireglow', 0, -82, 34), o('m-gold', 0, -82, 17), ...[[88, -68], [154, -28]].map(([x, y]) => s('circle', { class: 'l l-gold', cx: x, cy: y, r: 11, 'stroke-width': 3 }))] },
  /* The verbs: piles that keep the same shape. */
  logs: { look: [-18, -106, 140], clear: 116, front: () => {
    const log = (x, y, i) => [o('m-wood-dark', x, y, 14.5), o('m-wood-light', x, y, 12), s('circle', { class: 'l l-wood', cx: x + (i % 3) - 1, cy: y, r: 7.5, 'stroke-width': 1.5 }), s('circle', { class: 'l l-wood', cx: x + (i % 3) - 1, cy: y, r: 3, 'stroke-width': 1.5 })];
    return [...[[6, -92, -12], [5, -77, -37], [4, -62, -62], [2, -33, -87]].flatMap(([n, x, y]) => times(n, i => log(x + i * 29, y, i))), p('m-snow', 'M-50-92C-46-106-30-104-18-104S10-106 14-92C8-98-2-94-8-97S-40-90-50-92ZM-78-68C-76-78-66-78-52-76-54-70-70-72-78-68ZM14-76C28-80 42-76 42-66 34-72 22-70 14-76Z'),
      box('m-wood', 92, -28, 36, 30, 3), o('m-wood-light', 110, -28, 18, 6), line('l-wood-light', 'M112-34 142-88', 5), p('m-steel', 'M102-38 118-46 122-30 104-26Z')];
  } },
  /* The lists: the board at the base, with everything that is open. */
  board: { look: [0, -124, 176], clear: 112, front: () => [
    box('m-wood-dark', -76, -60, 10, 64), box('m-wood-dark', 66, -60, 10, 64), box('m-wood', -96, -118, 192, 72, 7), s('rect', { class: 'l l-cream', x: -90, y: -112, width: 180, height: 60, rx: 4, 'stroke-width': 1.4, opacity: 0.6 }), p('m-snow', 'M-102-116C-70-128 70-128 102-116 80-112-80-112-102-116Z'),
    ...[-101, -82, -63].flatMap((y, i) => [box('m-plate', -80, y - 7.5, 15, 15, 2), [o('m-green', -72.5, y, 4.8), box('m-blue', -77, y - 4.5, 9, 9), p('m-black', `M-72.500 ${y - 5.5}L-67 ${y}-72.500 ${y + 5.5}-78 ${y}Z`)][i], line('l-cream', `M-54 ${y}H${[34, 12, 44][i]}M${[50, 30, 60][i]} ${y}H${[74, 62, 76][i]}`, 4)])] },
  /* The places: on the roof, in the house, under it. */
  birds: { look: [26, -132, 140], clear: 84, front: () => [
    box('m-wood-dark', -5, -48, 10, 52), box('m-wood', -30, -92, 60, 46, 2), line('l-wood-dark', 'M-30-80H30M-30-68H30M-30-57H30', 1.2), p('m-wood-dark', 'M-42-86 0-118 42-86 36-79 0-106-36-79Z'), p('m-snow', 'M-46-87 0-123 46-87 40-83 0-113-40-83Z'), o('m-black', 0, -68, 13), at(-3, -58, [p('m-red', 'M-8 3C-9-8-4-14 2-15 3-20 6-24 10-27 9-22 14-19 14-12 14-5 10 1 6 4Z'), p('m-steel', 'M9-16C13-17 15-13 14-10 11-8 8-10 7.500-13Z'), p('m-gold', 'M13.500-15 20-12 13.500-9Z')], { k: 0.9 }),
    cardinal(20, -106, { flip: true, k: 0.74 }), cardinal(66, -5, { flip: true, k: 1.1 })] },
  /* The check of what is already known: the snow is measured before anyone goes up. */
  probe: { look: [-24, -120, 150], clear: 128, deep: 38, front: () => {
    const wave = (y, k) => `M-128 ${y}C-90 ${y - k} -46 ${y + k} 0 ${y}S90 ${y - k} 128 ${y}`;
    return [p('m-snow', `${wave(-76, 7)}V20H-128Z`), ...[-58, -42, -27, -13, 2].map((y, i) => p('m-snow-shade', `${wave(y, 5 - i)}V20H-128Z`, { opacity: 0.32 })), p('snow', 'M-150 24C-90 6-30 12 10 9S110 4 150 24V40H-150Z'),
      ...times(9, i => box(i % 2 ? 'm-cream' : 'm-red', 10, -126 + i * 15, 8, 15)), line('l-ink', times(8, i => `M22 ${-111 + i * 15}h${i % 2 ? 6 : 10}`).join(''), 1.8), line('l-wood', 'M-64-8-84-94', 5), line('l-wood', 'M-93-92-75-96', 5), p('m-blue', 'M-76-12-54-17-48 8C-54 14-62 14-68 12Z')];
  } },
  /* The notebook: the table outside the cabin. */
  desk: { look: [8, -104, 150], clear: 128, front: () => [
    line('l-wood-dark', 'M-88-30-104 3M88-30 104 3', 9), p('m-wood-light', 'M-108-46H108L124-34H-124Z'), box('m-wood', -124, -34, 248, 8, 2), p('m-snow', 'M-124-34C-122-40-112-39-106-36L-108-34ZM124-34C120-42 104-41 96-36L98-34Z'),
    p('m-red', 'M-58-42-2-36 58-42 54-92-2-86-56-92Z'), p('m-cream', 'M-54-46C-36-50-14-46-2-40V-88C-14-94-36-97-52-94ZM54-46C36-50 10-46-2-40V-88C10-94 36-97 50-94Z'), line('l-snow-shade', 'M-45-84C-32-86-18-84-10-81M-46-74C-32-76-18-74-10-71M-46-64C-32-66-22-65-16-63M8-81C18-84 32-86 43-84M8-71C18-74 32-76 44-74M8-61C18-64 24-65 30-65', 2.2), line('l-red', 'M14-52C24-55 34-56 42-55', 2.6),
    at(82, -42, [box('m-gold', -3.5, -58, 7, 48), p('m-skin', 'M-3.500-10H3.500L0 1Z'), p('m-ink', 'M-1.300-3H1.300L0 1Z'), box('m-red', -3.5, -64, 7, 7, 2)], { turn: 24 }), box('m-blue', -102, -66, 26, 26, 4), s('path', { class: 'l l-blue', d: 'M-102-60C-114-60-114-46-102-46', 'stroke-width': 4 }), line('l-breath', 'M-94-74C-98-82-88-86-93-95M-84-74C-88-82-78-86-83-95', 3)] },
  /* The settings: the bench where the skis are set for whoever rides them. */
  bench: { look: [24, -100, 150], clear: 138, front: () => [
    at(-116, 0, [p('m-blue', 'M-6 4V-104C-6-114 4-116 5-106V4Z'), p('m-gold', 'M9 4V-104C9-114 19-116 20-106V4Z'), box('m-ink', -8, -48, 14, 7, 2), box('m-ink', 7.5, -48, 14, 7, 2)], { turn: -5 }), box('m-wood-dark', -84, -40, 11, 44), box('m-wood-dark', 88, -40, 11, 44), box('m-wood', -96, -48, 206, 11, 3), line('l-wood-dark', 'M-78-14H93', 5),
    box('m-ink', -52, -60, 20, 13, 2), box('m-ink', 44, -60, 20, 13, 2), p('m-red', 'M-92-66H88C104-66 116-71 126-82L131-79C122-64 108-59 90-59H-92C-97-59-97-66-92-66Z'), line('l-cream', 'M-78-62.500H-36M38-62.500H82', 1.8), p('m-steel', 'M-22-66V-74H-12L-8-66ZM10-66 14-76H26V-66Z'), box('m-ink', -25, -68, 54, 3),
    at(1, -68, [line('l-steel', 'M0-1V-24', 3.4), p('m-gold', 'M-5.500-24H5.500L4.500-46C4.500-52-4.500-52-4.500-46Z'), line('l-gold-dark', 'M-1.800-28V-44M2-28V-44', 1.2)], { turn: 12 })] },
  /* The free practice: the gate in the rope, and snow that nobody has marked. */
  gate: { look: [-22, -124, 156], clear: 300, deep: 38, front: () => {
    const rope = 'M-900-30C-760-14-640-14-520-28S-300-8-204-34-92-24-54-46M66-46C104-26 158-22 214-24S330-4 420-16 640-10 900-24', flags = [[-462, -20], [-402, -18], [-266, -18], [-158, -32], [-108, -32], [108, -28], [160, -24], [272, -14], [326, -10]];
    return [p('m-snow', 'M-460 44C-360 12-220-8-110-12S62-14 118 0 230 34 340 44Z'), p('m-snow-shade', 'M78-10C96-8 108-4 118 0 170 14 230 34 340 44H196C150 26 104 10 78-10Z', { opacity: 0.6 }), tree('pine-2', -240, 2, 88), tree('pine-0', -156, -4, 78), tree('gold-0', -130, -4, 58), tree('gold-1', 184, 20, 72), tree('pine-0', 212, 30, 96), tree('pine-2', 250, 36, 80),
      line('l-track', 'M-330 32C-250 8-150-2-60-5S62-6 108 6', 3), line('l-track', 'M-318 37C-240 14-146 4-60 1S58 0 102 12', 3),
      box('m-wood-dark', -207, -46, 7, 50, 2), box('m-wood-dark', 211, -36, 7, 40, 2), line('l-red', rope, 2.4), ...flags.map(([x, y]) => p('m-orange', `M${x - 6} ${y}H${x + 6}L${x} ${y + 13}Z`)),
      box('m-wood', -58, -90, 8, 90, 2), box('m-wood', 62, -62, 8, 58, 2), box('m-wood-dark', -94, -114, 80, 38, 5), box('gate-board', -90, -110, 72, 30, 3), s('text', { class: 'gate-word', x: -54, y: -89, 'text-anchor': 'middle' }, 'OPEN'), p('m-snow', 'M-97-113C-82-123-26-123-11-113Z'),
      skier(132, 6, 'red', { turn: 15 })];
  } },
  /* Progress: from the first hill to the last peak. */
  climb: { look: [40, -112, 170], clear: 290, front: () => [at(0, 4, [
    p('m-snow', 'M-330 10C-280-6-250-34-206-36S-150-8-118-12-84-62-50-64-14-22 8-26L58-92 78-84 106-44 130-60 176-122 204-104 262-30 330 10Z'), p('m-snow-shade', 'M-206-36C-184-36-166-22-150-14L-176 6ZM-50-64C-34-60-14-22 8-26L-14 6ZM58-92 78-84 106-44 116-52 92 6ZM176-122 204-104 262-30 330 10H230Z'),
    line('l-ink', 'M-286 2C-252-14-240-38-206-38S-150-10-118-14-84-64-50-66-14-24 8-28L58-94 106-46 130-62 176-124', 3, { 'stroke-dasharray': '.1 7' }),
    ...[[-206, -38, [o('m-green', 0, 0, 5.4)]], [-50, -66, [box('m-blue', -5, -5, 10, 10)]], [58, -94, [p('m-black', 'M0-6.500 6 0 0 6.500-6 0Z')]], [176, -124, [p('m-black', 'M-4-5.500.5 0-4 5.500-8.500 0ZM4-5.500 8.500 0 4 5.500-.5 0Z')]]].map(([x, y, mark]) => at(x, y, [line('l-ink', 'M0 0V-10', 2.4), at(0, -18, [box('m-plate', -10, -9.5, 20, 19, 3), mark])]))], { k: 0.8 })] },
};

/** Where each step of a unit takes place. */
export const STEP_PLACE = { grammar: 'roots', vocab: 'leaves', book: 'cabin', listening: 'bell', speaking: 'chair', pron: 'breath', shadowing: 'tracks', reading: 'fire', writing: 'script', translation: 'bridge', thinking: 'above', review: 'fox', final: 'summit' };
export const placeNames = Object.keys(PLACES);
/** Where each page, each part of the guide and each practice takes place. */
const PAGE_PLACE = { guia: 'signs', gramatica: 'roots', auxiliares: 'words', tempos: 'days', verbos: 'logs', listas: 'board', sons: 'breath', lugares: 'birds', conversas: 'chair', livre: 'gate', palavras: 'leaves', sondagem: 'probe', livros: 'cabin', caderno: 'desk', progresso: 'climb', ajustes: 'bench' };
/** @param {string} address of the page, like "#guia/verbos" */
export const placeAt = address => { const [page, part = ''] = address.replace('#', '').split('/'); return Object.hasOwn(PAGE_PLACE, part) ? PAGE_PLACE[part] : PAGE_PLACE[page]; };
/** The learner on the way through a step. */
export const rider = () => s('svg', { class: 'on-way', viewBox: '-22 -46 54 50', 'aria-hidden': 'true' }, skier(0, 0, 'red'));

/** The whole landscape around one place, as wide as the page. */
export function scenery(name, { sky, seed = 7, w, h = 170 } = {}) {
  const { behind, front, ...land } = PLACES[name];
  const el = horizon({ sky, seed, h, ...(w && { w }), ...land, behind: behind?.(), front: front?.() });
  el.classList.add('scenery');
  el.dataset.place = name;
  return el;
}
/** The same place through a small window. */
export function glimpse(name, { sky, seed }) {
  const { look = [0, -112, 176], deep = 34 } = PLACES[name], w = 420, h = 170, [x, y, wide] = look, el = scenery(name, { sky, seed, w, h });
  el.setAttribute('viewBox', `${w / 2 + x - wide / 2} ${Math.min(h - deep + y, h - wide * 0.8)} ${wide} ${wide * 0.8}`);
  el.classList.add('glimpse');
  return el;
}
